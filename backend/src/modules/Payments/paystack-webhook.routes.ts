import { Router } from "express";
import { handlePaystackWebhook } from "./paystack-webhook.controller";

export function PaystackWebhookRouter(): Router {
  const router = Router();
  router.post("/paystack", handlePaystackWebhook);
  return router;
}
