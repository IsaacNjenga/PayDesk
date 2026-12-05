import { type Request, type Response } from "express";
import { BadRequestError } from "../../common/errors/BadRequestError";
import { ConflictError } from "../../common/errors/ConflictError";
import { UnauthorizedError } from "../../common/errors/UnauthorizedError";
import { catchAsync } from "../../common/utils/catchAsync";
import type { AuthenticatedRequest } from "../../middleware/auth.middleware";
import { generateTokens } from "../../utils/generateToken";
import { createLog } from "../Logs/logs.service";
import { UserModel } from "../Users/user.model";
import type { AuthUserDTO, ChangePasswordDTO, SignupDTO } from "./auth.types";
import {
  activateAccountService,
  changePassword,
  createAccount,
  hashRefreshToken,
  login,
  logout,
  refreshSession,
  requestPasswordResetOtp,
  resetPassword,
  verifyPasswordResetOtp,
} from "./auth.service";

type UserToSerialize = {
  _id: { toString: () => string };
  email: string;
  firstname: string;
  lastname: string;
  businessName: string;
  avatar?: string | null;
  role: string;
};

const serializeUser = (user: UserToSerialize): AuthUserDTO => ({
  id: user._id.toString(),
  email: user.email,
  firstname: user.firstname,
  lastname: user.lastname,
  businessName: user.businessName,
  avatar: user.avatar ?? null,
  role: user.role,
});

const isDuplicateKeyError = (error: unknown): boolean =>
  typeof error === "object" &&
  error !== null &&
  "code" in error &&
  error.code === 11000;

export const userRegisterController = catchAsync(
  async (req: Request, res: Response) => {
    const userData = await createAccount(req.body as SignupDTO);
    const user = new UserModel({
      ...userData,
      role: "MERCHANT",
      isActivated: true,
    });
    const tokens = generateTokens(user._id.toString());
    user.refreshToken = hashRefreshToken(tokens.refreshToken);

    try {
      await user.save();
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        throw new ConflictError("An account with this email already exists");
      }
      throw error;
    }

    await createLog({
      type: "user",
      refId: user._id.toString(),
      action: "created",
      title: "New merchant account created",
      description: `Merchant account created for ${user.email}`,
      refModel: "user",
      actor: user._id.toString(),
    });

    res.status(201).json({
      success: true,
      message: "Account created successfully",
      accessToken: tokens.accessToken,
      token: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      user: serializeUser(user),
    });
  },
);

export const userLoginController = catchAsync(
  async (req: Request, res: Response) => {
    const session = await login(req.body);

    await createLog({
      type: "user",
      refId: session.user.id,
      action: "logged_in",
      title: "Merchant login",
      description: `Merchant ${session.user.email} logged in`,
      refModel: "user",
      actor: session.user.id,
    });

    res.status(200).json({
      success: true,
      message: "Login successful",
      ...session,
      token: session.accessToken,
    });
  },
);

export const refreshTokenController = catchAsync(
  async (req: Request, res: Response) => {
    const session = await refreshSession(req.body);
    res.status(200).json({
      success: true,
      message: "Session refreshed",
      ...session,
      token: session.accessToken,
    });
  },
);

export const logoutController = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user?._id.toString();
    if (!userId) {
      throw new UnauthorizedError();
    }

    await logout(userId);
    await createLog({
      type: "user",
      refId: userId,
      action: "logged_out",
      title: "Merchant logout",
      description: `Merchant ${req.user?.email ?? userId} logged out`,
      refModel: "user",
      actor: userId,
    });

    res.status(200).json({ success: true, message: "Logout successful" });
  },
);

export const currentUserController = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) {
      throw new UnauthorizedError();
    }
    res.status(200).json({
      success: true,
      user: serializeUser(req.user),
    });
  },
);

export const activateAccountController = catchAsync(
  async (req: Request, res: Response) => {
    const email = req.body?.email;
    if (typeof email !== "string" || !email.trim()) {
      throw new BadRequestError("Email is required");
    }
    await activateAccountService(email);

    const targetUser = await UserModel.findOne({ email: email.toLowerCase().trim() });
    if (targetUser) {
      await createLog({
        type: "user",
        refId: targetUser._id.toString(),
        action: "updated",
        title: "Account activation email sent",
        description: `Activation instructions sent to ${targetUser.email}`,
        refModel: "user",
        actor: targetUser._id.toString(),
      });
    }

    res.status(200).json({
      success: true,
      message: "Activation instructions sent",
    });
  },
);

export const changePasswordController = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user?._id.toString();
    if (!userId) {
      throw new UnauthorizedError();
    }

    await changePassword({
      ...req.body,
      userId,
    } as ChangePasswordDTO);

    await createLog({
      type: "user",
      refId: userId,
      action: "updated",
      title: "Password changed",
      description: `Password changed for ${req.user?.email ?? userId}`,
      refModel: "user",
      actor: userId,
    });

    res.status(200).json({
      success: true,
      message: "Password changed successfully",
    });
  },
);

export const requestPasswordResetOtpController = catchAsync(
  async (req: Request, res: Response) => {
    await requestPasswordResetOtp(req.body);

    const email =
      typeof req.body?.email === "string" ? req.body.email.toLowerCase().trim() : "";
    const targetUser = await UserModel.findOne({ email });
    if (targetUser) {
      await createLog({
        type: "user",
        refId: targetUser._id.toString(),
        action: "sent",
        title: "Password reset OTP requested",
        description: `Password reset OTP requested for ${email}`,
        refModel: "user",
        actor: targetUser._id.toString(),
      });
    }

    res.status(200).json({
      success: true,
      message: "OTP sent. It will expire in 2 minutes.",
    });
  },
);

export const verifyPasswordResetOtpController = catchAsync(
  async (req: Request, res: Response) => {
    await verifyPasswordResetOtp(req.body);
    res.status(200).json({
      success: true,
      message: "OTP verified successfully",
    });
  },
);

export const resetPasswordController = catchAsync(
  async (req: Request, res: Response) => {
    await resetPassword(req.body);
    res.status(200).json({
      success: true,
      message: "Password reset successfully",
    });
  },
);
