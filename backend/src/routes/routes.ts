import { Router } from "express";
import { AuthRouter } from "../modules/Auth/auth.routes";
import { UserRouter } from "../modules/Users/user.routes";

export function createRoutes(): Router {
  const router = Router();
  router.use("/auth", AuthRouter());
  router.use("/users", UserRouter());
  return router;
}