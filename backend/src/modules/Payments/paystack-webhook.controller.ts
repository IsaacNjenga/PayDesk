import { type Request, type Response } from "express";
import { BadRequestError } from "../../common/errors/BadRequestError";
import { NotFoundError } from "../../common/errors/NotFoundError";
import { catchAsync } from "../../common/utils/catchAsync";
import { env } from "../../config/env";
import { PaystackService } from "./paystack.service";
import { isValidPaystackSignature } from "./paystack-signature";

type PaystackEvent = {
  event?: unknown;
  data?: {
    reference?: unknown;
  };
};

export const handlePaystackWebhook = catchAsync(
  async (req: Request, res: Response) => {
    if (!Buffer.isBuffer(req.body)) {
      throw new BadRequestError("Webhook request body must be raw JSON");
    }

    const validSignature = isValidPaystackSignature(
      req.body,
      req.header("x-paystack-signature"),
      req.header("paystack-signature"),
      env.PAYSTACK_SECRET_KEY,
      env.PAYSTACK_WEBHOOK_SECRET,
    );
    if (!validSignature) {
      res.sendStatus(401);
      return;
    }

    let event: PaystackEvent;
    try {
      event = JSON.parse(req.body.toString("utf8")) as PaystackEvent;
    } catch {
      throw new BadRequestError("Webhook body contains invalid JSON");
    }

    if (event.event !== "charge.success" && event.event !== "charge.failed") {
      res.sendStatus(200);
      return;
    }
    if (
      typeof event.data?.reference !== "string" ||
      !event.data.reference.trim()
    ) {
      throw new BadRequestError("Webhook transaction reference is missing");
    }

    let transaction;
    try {
      transaction = await PaystackService.verifyAndProcess(
        event.data.reference,
      );
    } catch (error) {
      if (error instanceof NotFoundError) {
        res.sendStatus(200);
        return;
      }
      throw error;
    }

    if (transaction.status === "Pending") {
      res.sendStatus(503);
      return;
    }
    if (transaction.status === "Successful") {
      await PaystackService.sendMerchantNotification(transaction.reference);
    }
    res.sendStatus(200);
  },
);
