import { Router } from "express";
import { protectRoute } from "../../middleware/auth.middleware";
import {
  createPaymentLink,
  getPaymentLink,
  listPaymentLinks,
  updatePaymentLink,
} from "./payment.controller";

export function PaymentRouter(): Router {
  const router = Router();
  router.use(protectRoute);
  router.get("/", listPaymentLinks);
  router.post("/", createPaymentLink);
  router.get("/:id", getPaymentLink);
  router.patch("/:id", updatePaymentLink);
  return router;
}
