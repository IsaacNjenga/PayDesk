"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthRouter = AuthRouter;
const admin_middleware_1 = require("../../middleware/admin.middleware");
const auth_middleware_1 = require("../../middleware/auth.middleware");
const express_1 = require("express");
const auth_controller_1 = require("./auth.controller");
function AuthRouter() {
    const router = (0, express_1.Router)();
    router.post("/activate-account", auth_middleware_1.protectRoute, admin_middleware_1.adminRoute, auth_controller_1.activateAccountController);
    router.get("/me", auth_middleware_1.protectRoute, auth_controller_1.currentUserController);
    router.post("/refresh-token", auth_controller_1.refreshTokenController);
    router.post("/sign-out", auth_middleware_1.protectRoute, auth_controller_1.logoutController);
    router.post("/sign-in", auth_controller_1.userLoginController);
    router.post("/sign-up", auth_controller_1.userRegisterController);
    router.post("/change-password", auth_middleware_1.protectRoute, auth_controller_1.changePasswordController);
    router.post("/password-reset/request-otp", auth_controller_1.requestPasswordResetOtpController);
    router.post("/password-reset/verify-otp", auth_controller_1.verifyPasswordResetOtpController);
    router.post("/password-reset/reset", auth_controller_1.resetPasswordController);
    return router;
}
//# sourceMappingURL=auth.routes.js.map