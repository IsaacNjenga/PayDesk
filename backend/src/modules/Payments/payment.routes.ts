import { Router } from "express";
import { protectRoute } from "../../middleware/auth.middleware";
import {
  createPaymentLink,
  getCheckoutDetails,
  getPaymentLink,
  getReceipt,
  initializeCheckout,
  listPaymentLinks,
  sendPaymentLink,
  updatePaymentLink,
  verifyCheckout,
} from "./payment.controller";

export function PaymentRouter(): Router {
  const router = Router();

  router.get("/checkout/:code", getCheckoutDetails);
  router.post("/checkout/:code/initialize", initializeCheckout);
  router.post("/checkout/verify/:reference", verifyCheckout);
  router.get("/receipt/:reference", getReceipt);

  router.post("/:id/send", protectRoute, sendPaymentLink);
  router.use(protectRoute);
  router.get("/", listPaymentLinks);
  router.post("/", createPaymentLink);
  router.get("/:id", getPaymentLink);
  router.patch("/:id", updatePaymentLink);
  return router;
}
