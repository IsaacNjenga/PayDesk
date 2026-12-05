"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.restrictAuditWrites = exports.protectRoute = void 0;
exports.authenticateRequest = authenticateRequest;
const access_policy_1 = require("./access-policy");
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const env_1 = require("../config/env");
const UnauthorizedError_1 = require("../common/errors/UnauthorizedError");
const catchAsync_1 = require("../common/utils/catchAsync");
const user_model_1 = require("../modules/Users/user.model");
async function authenticateRequest(req) {
    if (req.user)
        return;
    const token = req.header("Authorization")?.replace(/^Bearer\s+/i, "");
    if (!token)
        throw new UnauthorizedError_1.UnauthorizedError("No access token provided");
    let decoded;
    try {
        const verified = jsonwebtoken_1.default.verify(token, env_1.env.JWT_SECRET);
        if (typeof verified === "string") {
            throw new Error("Invalid token payload");
        }
        decoded = verified;
    }
    catch {
        throw new UnauthorizedError_1.UnauthorizedError("Invalid or expired access token");
    }
    if (typeof decoded.userId !== "string" ||
        (decoded.tokenType !== undefined && decoded.tokenType !== "access")) {
        throw new UnauthorizedError_1.UnauthorizedError("Invalid access token");
    }
    const user = await user_model_1.UserModel.findById(decoded.userId).select("-password -refreshToken");
    if (!user || !user.isActivated) {
        throw new UnauthorizedError_1.UnauthorizedError("Account is unavailable");
    }
    req.user = user;
}
exports.protectRoute = (0, catchAsync_1.catchAsync)(async (req, _res, next) => {
    await authenticateRequest(req);
    if (!req.user)
        throw new UnauthorizedError_1.UnauthorizedError();
    (0, access_policy_1.assertAuditReadOnly)(req.user.role, req.method);
    next();
});
// Cover authenticated writes even on routes that do not use protectRoute.
exports.restrictAuditWrites = (0, catchAsync_1.catchAsync)(async (req, _res, next) => {
    const publicAuthRoutes = new Set([
        "/api/auth/sign-in",
        "/api/auth/sign-up",
        "/api/auth/refresh-token",
    ]);
    if (!(0, access_policy_1.isReadMethod)(req.method) &&
        !publicAuthRoutes.has(req.path) &&
        req.header("Authorization")) {
        await authenticateRequest(req);
        if (!req.user)
            throw new UnauthorizedError_1.UnauthorizedError();
        (0, access_policy_1.assertAuditReadOnly)(req.user.role, req.method);
    }
    next();
});
//# sourceMappingURL=auth.middleware.js.map