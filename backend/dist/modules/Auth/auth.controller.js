"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.resetPasswordController = exports.verifyPasswordResetOtpController = exports.requestPasswordResetOtpController = exports.changePasswordController = exports.activateAccountController = exports.currentUserController = exports.logoutController = exports.refreshTokenController = exports.userLoginController = exports.userRegisterController = void 0;
const BadRequestError_1 = require("../../common/errors/BadRequestError");
const ConflictError_1 = require("../../common/errors/ConflictError");
const UnauthorizedError_1 = require("../../common/errors/UnauthorizedError");
const catchAsync_1 = require("../../common/utils/catchAsync");
const generateToken_1 = require("../../utils/generateToken");
const logs_service_1 = require("../Logs/logs.service");
const user_model_1 = require("../Users/user.model");
const auth_service_1 = require("./auth.service");
const serializeUser = (user) => ({
    id: user._id.toString(),
    email: user.email,
    firstname: user.firstname,
    lastname: user.lastname,
    businessName: user.businessName,
    avatar: user.avatar ?? null,
    role: user.role,
});
const isDuplicateKeyError = (error) => typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000;
exports.userRegisterController = (0, catchAsync_1.catchAsync)(async (req, res) => {
    const userData = await (0, auth_service_1.createAccount)(req.body);
    const user = new user_model_1.UserModel({
        ...userData,
        role: "MERCHANT",
        isActivated: true,
    });
    const tokens = (0, generateToken_1.generateTokens)(user._id.toString());
    user.refreshToken = (0, auth_service_1.hashRefreshToken)(tokens.refreshToken);
    try {
        await user.save();
    }
    catch (error) {
        if (isDuplicateKeyError(error)) {
            throw new ConflictError_1.ConflictError("An account with this email already exists");
        }
        throw error;
    }
    await (0, logs_service_1.createLog)({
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
});
exports.userLoginController = (0, catchAsync_1.catchAsync)(async (req, res) => {
    const session = await (0, auth_service_1.login)(req.body);
    await (0, logs_service_1.createLog)({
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
});
exports.refreshTokenController = (0, catchAsync_1.catchAsync)(async (req, res) => {
    const session = await (0, auth_service_1.refreshSession)(req.body);
    res.status(200).json({
        success: true,
        message: "Session refreshed",
        ...session,
        token: session.accessToken,
    });
});
exports.logoutController = (0, catchAsync_1.catchAsync)(async (req, res) => {
    const userId = req.user?._id.toString();
    if (!userId) {
        throw new UnauthorizedError_1.UnauthorizedError();
    }
    await (0, auth_service_1.logout)(userId);
    await (0, logs_service_1.createLog)({
        type: "user",
        refId: userId,
        action: "logged_out",
        title: "Merchant logout",
        description: `Merchant ${req.user?.email ?? userId} logged out`,
        refModel: "user",
        actor: userId,
    });
    res.status(200).json({ success: true, message: "Logout successful" });
});
exports.currentUserController = (0, catchAsync_1.catchAsync)(async (req, res) => {
    if (!req.user) {
        throw new UnauthorizedError_1.UnauthorizedError();
    }
    res.status(200).json({
        success: true,
        user: serializeUser(req.user),
    });
});
exports.activateAccountController = (0, catchAsync_1.catchAsync)(async (req, res) => {
    const email = req.body?.email;
    if (typeof email !== "string" || !email.trim()) {
        throw new BadRequestError_1.BadRequestError("Email is required");
    }
    await (0, auth_service_1.activateAccountService)(email);
    const targetUser = await user_model_1.UserModel.findOne({ email: email.toLowerCase().trim() });
    if (targetUser) {
        await (0, logs_service_1.createLog)({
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
});
exports.changePasswordController = (0, catchAsync_1.catchAsync)(async (req, res) => {
    const userId = req.user?._id.toString();
    if (!userId) {
        throw new UnauthorizedError_1.UnauthorizedError();
    }
    await (0, auth_service_1.changePassword)({
        ...req.body,
        userId,
    });
    await (0, logs_service_1.createLog)({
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
});
exports.requestPasswordResetOtpController = (0, catchAsync_1.catchAsync)(async (req, res) => {
    await (0, auth_service_1.requestPasswordResetOtp)(req.body);
    const email = typeof req.body?.email === "string" ? req.body.email.toLowerCase().trim() : "";
    const targetUser = await user_model_1.UserModel.findOne({ email });
    if (targetUser) {
        await (0, logs_service_1.createLog)({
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
});
exports.verifyPasswordResetOtpController = (0, catchAsync_1.catchAsync)(async (req, res) => {
    await (0, auth_service_1.verifyPasswordResetOtp)(req.body);
    res.status(200).json({
        success: true,
        message: "OTP verified successfully",
    });
});
exports.resetPasswordController = (0, catchAsync_1.catchAsync)(async (req, res) => {
    await (0, auth_service_1.resetPassword)(req.body);
    res.status(200).json({
        success: true,
        message: "Password reset successfully",
    });
});
//# sourceMappingURL=auth.controller.js.map