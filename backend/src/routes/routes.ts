import { Router } from "express";
import { AuthRouter } from "../modules/Auth/auth.routes";
import { PaymentRouter } from "../modules/Payments";
import { TransactionRouter } from "../modules/Transactions";
import { UserRouter } from "../modules/Users/user.routes";

export function createRoutes(): Router {
  const router = Router();
  router.use("/auth", AuthRouter());
  router.use("/payments", PaymentRouter());
  router.use("/transactions", TransactionRouter());
  router.use("/users", UserRouter());
  return router;
}