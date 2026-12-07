import { Router } from "express";
import { protectRoute } from "../../middleware/auth.middleware";
import { getTransaction, listTransactions } from "./transaction.controller";

export function TransactionRouter(): Router {
  const router = Router();
  router.use(protectRoute);
  router.get("/", listTransactions);
  router.get("/:id", getTransaction);
  return router;
}
