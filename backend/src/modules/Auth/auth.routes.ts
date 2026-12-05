import { adminRoute } from "../../middleware/admin.middleware";
import { protectRoute } from "../../middleware/auth.middleware";
import { Router } from "express";
import {
  currentUserController,
  logoutController,
  requestPasswordResetOtpController,
  refreshTokenController,
  resetPasswordController,
  userLoginController,
  verifyPasswordResetOtpController,
  changePasswordController,
  activateAccountController,
  userRegisterController,
} from "./auth.controller";

export function AuthRouter(): Router {
  const router = Router();

  router.post(
    "/activate-account",
    protectRoute,
    adminRoute,
    activateAccountController,
  );
  router.get("/me", protectRoute, currentUserController);
  router.post("/refresh-token", refreshTokenController);
  router.post("/sign-out", protectRoute, logoutController);
  router.post("/sign-in", userLoginController);
  router.post("/sign-up", userRegisterController);
  router.post("/change-password", protectRoute, changePasswordController);
  router.post("/password-reset/request-otp", requestPasswordResetOtpController);
  router.post("/password-reset/verify-otp", verifyPasswordResetOtpController);
  router.post("/password-reset/reset", resetPasswordController);

  return router;
}
