import { createHash } from "node:crypto";
import jwt, { type JwtPayload } from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { AppError } from "../../common/errors/AppErrors";
import { BadRequestError } from "../../common/errors/BadRequestError";
import { UnauthorizedError } from "../../common/errors/UnauthorizedError";
import { env } from "../../config/env";
import { activateAccount } from "../../utils/activateAccount";
import { generateTokens } from "../../utils/generateToken";
import { otpRequest } from "../../utils/requestOTP";
import { verifyOtpCode } from "../../utils/verifyOTP";
import { OtpModel } from "../OTP/otp.model";
import { UserModel } from "../Users/user.model";
import type {
  AuthResponse,
  AuthUserDTO,
  ChangePasswordDTO,
  RefreshTokenDTO,
  RequestPasswordResetDTO,
  ResetPasswordDTO,
  SigninDTO,
  SignupDTO,
  VerifyOtpDTO,
} from "./auth.types";
import { assertNotAuditAccount } from "../../middleware/access-policy";

const normalizeEmail = (email: string) => email.trim().toLowerCase();

export const hashRefreshToken = (token: string) =>
  createHash("sha256").update(token).digest("hex");

const toAuthUser = (user: InstanceType<typeof UserModel>): AuthUserDTO => ({
  id: user._id.toString(),
  email: user.email,
  firstname: user.firstname,
  lastname: user.lastname,
  businessName: user.businessName,
  avatar: user.avatar ?? null,
  role: user.role,
});

const createSession = async (
  user: InstanceType<typeof UserModel>,
): Promise<AuthResponse> => {
  const tokens = generateTokens(user._id.toString());
  user.refreshToken = hashRefreshToken(tokens.refreshToken);
  await user.save();

  return {
    ...tokens,
    user: toAuthUser(user),
  };
};

export const createAccount = async (input: SignupDTO): Promise<SignupDTO> => {
  if (!input || typeof input !== "object") {
    throw new BadRequestError("Account details are required");
  }
  if (typeof input.email !== "string" || !input.email.trim()) {
    throw new BadRequestError("Email is required");
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) {
    throw new BadRequestError("Enter a valid email address");
  }
  if (typeof input.password !== "string" || !input.password) {
    throw new BadRequestError("Password is required");
  }
  if (input.password.length < 8) {
    throw new BadRequestError("Password must be at least 8 characters long");
  }

  const firstname = typeof input.firstname === "string" ? input.firstname.trim() : "";
  const lastname = typeof input.lastname === "string" ? input.lastname.trim() : "";
  const businessName =
    typeof input.businessName === "string" ? input.businessName.trim() : "";
  if (!firstname || !businessName) {
    throw new BadRequestError("Your name and business name are required");
  }

  const email = normalizeEmail(input.email);
  const existingUser = await UserModel.findOne({ email }).select("_id");
  if (existingUser) {
    throw new AppError("An account with this email already exists", 409);
  }

  const password = await bcrypt.hash(input.password, 10);
  const avatar = `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(email)}`;

  return { firstname, lastname, businessName, email, password, avatar };
};

export const login = async (input: SigninDTO): Promise<AuthResponse> => {
  if (!input || typeof input !== "object") {
    throw new BadRequestError("Email and password are required");
  }
  if (typeof input.email !== "string" || !input.email.trim()) {
    throw new BadRequestError("Email is required");
  }
  if (typeof input.password !== "string" || !input.password) {
    throw new BadRequestError("Password is required");
  }

  const user = await UserModel.findOne({
    email: normalizeEmail(input.email),
  }).select("+password +refreshToken");

  if (!user || !(await bcrypt.compare(input.password, user.password))) {
    throw new UnauthorizedError("Invalid email or password");
  }
  if (!user.isActivated) {
    throw new UnauthorizedError("This account is not active");
  }

  return createSession(user);
};

export const refreshSession = async (
  input: RefreshTokenDTO,
): Promise<AuthResponse> => {
  const token = input?.refreshToken;
  if (typeof token !== "string" || !token) {
    throw new UnauthorizedError("Refresh token is required");
  }

  let payload: JwtPayload;
  try {
    const verified = jwt.verify(token, env.JWT_SECRET);
    if (typeof verified === "string") {
      throw new Error("Invalid refresh token payload");
    }
    payload = verified;
  } catch {
    throw new UnauthorizedError("Invalid or expired refresh token");
  }

  if (
    typeof payload.userId !== "string" ||
    payload.tokenType !== "refresh"
  ) {
    throw new UnauthorizedError("Invalid refresh token");
  }

  const user = await UserModel.findById(payload.userId).select("+refreshToken");
  if (
    !user ||
    !user.isActivated ||
    !user.refreshToken ||
    user.refreshToken !== hashRefreshToken(token)
  ) {
    throw new UnauthorizedError("Refresh token is no longer valid");
  }

  return createSession(user);
};

export const logout = async (userId: string): Promise<void> => {
  const user = await UserModel.findById(userId).select("+refreshToken");
  if (!user) {
    throw new UnauthorizedError("Account is no longer available");
  }

  user.refreshToken = null;
  await user.save();
};

export const activateAccountService = async (email: string): Promise<boolean> => {
  if (!email) {
    throw new BadRequestError("Email is required");
  }
  await activateAccount(normalizeEmail(email));
  return true;
};

export const changePassword = async (
  input: ChangePasswordDTO,
): Promise<boolean> => {
  if (!input || typeof input !== "object") {
    throw new BadRequestError("Password details are required");
  }
  if (!input.oldPassword) {
    throw new BadRequestError("Old password is required");
  }
  if (!input.newPassword) {
    throw new BadRequestError("New password is required");
  }
  if (input.newPassword.length < 8) {
    throw new BadRequestError("New password must be at least 8 characters long");
  }
  if (!input.userId) {
    throw new BadRequestError("User ID is required");
  }

  const user = await UserModel.findById(input.userId).select("+password");
  if (!user) {
    throw new BadRequestError("User not found");
  }

  assertNotAuditAccount(user.role);
  if (!(await bcrypt.compare(input.oldPassword, user.password))) {
    throw new BadRequestError("Invalid old password");
  }
  if (await bcrypt.compare(input.newPassword, user.password)) {
    throw new BadRequestError("New password must differ from the old password");
  }

  user.password = await bcrypt.hash(input.newPassword, 10);
  user.refreshToken = null;
  await user.save();
  return true;
};

export const requestPasswordResetOtp = async (
  input: RequestPasswordResetDTO,
): Promise<boolean> => {
  if (!input?.email) {
    throw new BadRequestError("Email is required");
  }

  const email = normalizeEmail(input.email);
  const user = await UserModel.findOne({ email });
  if (!user) {
    throw new BadRequestError("User not found");
  }

  assertNotAuditAccount(user.role);
  await otpRequest(email);
  return true;
};

export const verifyPasswordResetOtp = async (
  input: Pick<VerifyOtpDTO, "email" | "otp">,
): Promise<boolean> => {
  if (!input || typeof input !== "object") {
    throw new BadRequestError("Email and OTP are required");
  }
  await verifyOtpCode(input.email, input.otp);
  return true;
};

export const resetPassword = async (
  input: ResetPasswordDTO,
): Promise<boolean> => {
  if (!input || typeof input !== "object") {
    throw new BadRequestError("Password reset details are required");
  }
  if (typeof input.email !== "string" || !input.email.trim()) {
    throw new BadRequestError("Email is required");
  }
  if (typeof input.otp !== "string" || !input.otp.trim()) {
    throw new BadRequestError("OTP is required");
  }
  if (!input?.newPassword || input.newPassword.length < 8) {
    throw new BadRequestError("Password must be at least 8 characters long");
  }

  const email = normalizeEmail(input.email);
  await verifyOtpCode(email, input.otp);
  const verifiedOtp = await OtpModel.findOne({
    email,
    verified: true,
  });
  if (!verifiedOtp) {
    throw new BadRequestError("Verify a valid OTP before resetting the password");
  }

  const user = await UserModel.findOne({ email }).select("+refreshToken");
  if (!user) {
    throw new BadRequestError("User not found");
  }

  assertNotAuditAccount(user.role);
  user.password = await bcrypt.hash(input.newPassword, 10);
  user.refreshToken = null;
  await user.save();
  await OtpModel.deleteOne({ _id: verifiedOtp._id });
  return true;
};
