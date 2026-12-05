"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.resetPassword = exports.verifyPasswordResetOtp = exports.requestPasswordResetOtp = exports.changePassword = exports.activateAccountService = exports.logout = exports.refreshSession = exports.login = exports.createAccount = exports.hashRefreshToken = void 0;
const node_crypto_1 = require("node:crypto");
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const AppErrors_1 = require("../../common/errors/AppErrors");
const BadRequestError_1 = require("../../common/errors/BadRequestError");
const UnauthorizedError_1 = require("../../common/errors/UnauthorizedError");
const env_1 = require("../../config/env");
const activateAccount_1 = require("../../utils/activateAccount");
const generateToken_1 = require("../../utils/generateToken");
const requestOTP_1 = require("../../utils/requestOTP");
const verifyOTP_1 = require("../../utils/verifyOTP");
const otp_model_1 = require("../OTP/otp.model");
const user_model_1 = require("../Users/user.model");
const access_policy_1 = require("../../middleware/access-policy");
const normalizeEmail = (email) => email.trim().toLowerCase();
const hashRefreshToken = (token) => (0, node_crypto_1.createHash)("sha256").update(token).digest("hex");
exports.hashRefreshToken = hashRefreshToken;
const toAuthUser = (user) => ({
    id: user._id.toString(),
    email: user.email,
    firstname: user.firstname,
    lastname: user.lastname,
    businessName: user.businessName,
    avatar: user.avatar ?? null,
    role: user.role,
});
const createSession = async (user) => {
    const tokens = (0, generateToken_1.generateTokens)(user._id.toString());
    user.refreshToken = (0, exports.hashRefreshToken)(tokens.refreshToken);
    await user.save();
    return {
        ...tokens,
        user: toAuthUser(user),
    };
};
const createAccount = async (input) => {
    if (!input || typeof input !== "object") {
        throw new BadRequestError_1.BadRequestError("Account details are required");
    }
    if (typeof input.email !== "string" || !input.email.trim()) {
        throw new BadRequestError_1.BadRequestError("Email is required");
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) {
        throw new BadRequestError_1.BadRequestError("Enter a valid email address");
    }
    if (typeof input.password !== "string" || !input.password) {
        throw new BadRequestError_1.BadRequestError("Password is required");
    }
    if (input.password.length < 8) {
        throw new BadRequestError_1.BadRequestError("Password must be at least 8 characters long");
    }
    const firstname = typeof input.firstname === "string" ? input.firstname.trim() : "";
    const lastname = typeof input.lastname === "string" ? input.lastname.trim() : "";
    const businessName = typeof input.businessName === "string" ? input.businessName.trim() : "";
    if (!firstname || !businessName) {
        throw new BadRequestError_1.BadRequestError("Your name and business name are required");
    }
    const email = normalizeEmail(input.email);
    const existingUser = await user_model_1.UserModel.findOne({ email }).select("_id");
    if (existingUser) {
        throw new AppErrors_1.AppError("An account with this email already exists", 409);
    }
    const password = await bcryptjs_1.default.hash(input.password, 10);
    const avatar = `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(email)}`;
    return { firstname, lastname, businessName, email, password, avatar };
};
exports.createAccount = createAccount;
const login = async (input) => {
    if (!input || typeof input !== "object") {
        throw new BadRequestError_1.BadRequestError("Email and password are required");
    }
    if (typeof input.email !== "string" || !input.email.trim()) {
        throw new BadRequestError_1.BadRequestError("Email is required");
    }
    if (typeof input.password !== "string" || !input.password) {
        throw new BadRequestError_1.BadRequestError("Password is required");
    }
    const user = await user_model_1.UserModel.findOne({
        email: normalizeEmail(input.email),
    }).select("+password +refreshToken");
    if (!user || !(await bcryptjs_1.default.compare(input.password, user.password))) {
        throw new UnauthorizedError_1.UnauthorizedError("Invalid email or password");
    }
    if (!user.isActivated) {
        throw new UnauthorizedError_1.UnauthorizedError("This account is not active");
    }
    return createSession(user);
};
exports.login = login;
const refreshSession = async (input) => {
    const token = input?.refreshToken;
    if (typeof token !== "string" || !token) {
        throw new UnauthorizedError_1.UnauthorizedError("Refresh token is required");
    }
    let payload;
    try {
        const verified = jsonwebtoken_1.default.verify(token, env_1.env.JWT_SECRET);
        if (typeof verified === "string") {
            throw new Error("Invalid refresh token payload");
        }
        payload = verified;
    }
    catch {
        throw new UnauthorizedError_1.UnauthorizedError("Invalid or expired refresh token");
    }
    if (typeof payload.userId !== "string" ||
        payload.tokenType !== "refresh") {
        throw new UnauthorizedError_1.UnauthorizedError("Invalid refresh token");
    }
    const user = await user_model_1.UserModel.findById(payload.userId).select("+refreshToken");
    if (!user ||
        !user.isActivated ||
        !user.refreshToken ||
        user.refreshToken !== (0, exports.hashRefreshToken)(token)) {
        throw new UnauthorizedError_1.UnauthorizedError("Refresh token is no longer valid");
    }
    return createSession(user);
};
exports.refreshSession = refreshSession;
const logout = async (userId) => {
    const user = await user_model_1.UserModel.findById(userId).select("+refreshToken");
    if (!user) {
        throw new UnauthorizedError_1.UnauthorizedError("Account is no longer available");
    }
    user.refreshToken = null;
    await user.save();
};
exports.logout = logout;
const activateAccountService = async (email) => {
    if (!email) {
        throw new BadRequestError_1.BadRequestError("Email is required");
    }
    await (0, activateAccount_1.activateAccount)(normalizeEmail(email));
    return true;
};
exports.activateAccountService = activateAccountService;
const changePassword = async (input) => {
    if (!input || typeof input !== "object") {
        throw new BadRequestError_1.BadRequestError("Password details are required");
    }
    if (!input.oldPassword) {
        throw new BadRequestError_1.BadRequestError("Old password is required");
    }
    if (!input.newPassword) {
        throw new BadRequestError_1.BadRequestError("New password is required");
    }
    if (input.newPassword.length < 8) {
        throw new BadRequestError_1.BadRequestError("New password must be at least 8 characters long");
    }
    if (!input.userId) {
        throw new BadRequestError_1.BadRequestError("User ID is required");
    }
    const user = await user_model_1.UserModel.findById(input.userId).select("+password");
    if (!user) {
        throw new BadRequestError_1.BadRequestError("User not found");
    }
    (0, access_policy_1.assertNotAuditAccount)(user.role);
    if (!(await bcryptjs_1.default.compare(input.oldPassword, user.password))) {
        throw new BadRequestError_1.BadRequestError("Invalid old password");
    }
    if (await bcryptjs_1.default.compare(input.newPassword, user.password)) {
        throw new BadRequestError_1.BadRequestError("New password must differ from the old password");
    }
    user.password = await bcryptjs_1.default.hash(input.newPassword, 10);
    user.refreshToken = null;
    await user.save();
    return true;
};
exports.changePassword = changePassword;
const requestPasswordResetOtp = async (input) => {
    if (!input?.email) {
        throw new BadRequestError_1.BadRequestError("Email is required");
    }
    const email = normalizeEmail(input.email);
    const user = await user_model_1.UserModel.findOne({ email });
    if (!user) {
        throw new BadRequestError_1.BadRequestError("User not found");
    }
    (0, access_policy_1.assertNotAuditAccount)(user.role);
    await (0, requestOTP_1.otpRequest)(email);
    return true;
};
exports.requestPasswordResetOtp = requestPasswordResetOtp;
const verifyPasswordResetOtp = async (input) => {
    if (!input || typeof input !== "object") {
        throw new BadRequestError_1.BadRequestError("Email and OTP are required");
    }
    await (0, verifyOTP_1.verifyOtpCode)(input.email, input.otp);
    return true;
};
exports.verifyPasswordResetOtp = verifyPasswordResetOtp;
const resetPassword = async (input) => {
    if (!input || typeof input !== "object") {
        throw new BadRequestError_1.BadRequestError("Password reset details are required");
    }
    if (typeof input.email !== "string" || !input.email.trim()) {
        throw new BadRequestError_1.BadRequestError("Email is required");
    }
    if (typeof input.otp !== "string" || !input.otp.trim()) {
        throw new BadRequestError_1.BadRequestError("OTP is required");
    }
    if (!input?.newPassword || input.newPassword.length < 8) {
        throw new BadRequestError_1.BadRequestError("Password must be at least 8 characters long");
    }
    const email = normalizeEmail(input.email);
    await (0, verifyOTP_1.verifyOtpCode)(email, input.otp);
    const verifiedOtp = await otp_model_1.OtpModel.findOne({
        email,
        verified: true,
    });
    if (!verifiedOtp) {
        throw new BadRequestError_1.BadRequestError("Verify a valid OTP before resetting the password");
    }
    const user = await user_model_1.UserModel.findOne({ email }).select("+refreshToken");
    if (!user) {
        throw new BadRequestError_1.BadRequestError("User not found");
    }
    (0, access_policy_1.assertNotAuditAccount)(user.role);
    user.password = await bcryptjs_1.default.hash(input.newPassword, 10);
    user.refreshToken = null;
    await user.save();
    await otp_model_1.OtpModel.deleteOne({ _id: verifiedOtp._id });
    return true;
};
exports.resetPassword = resetPassword;
//# sourceMappingURL=auth.service.js.map