"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.handlePaystackWebhook = void 0;
const BadRequestError_1 = require("../../common/errors/BadRequestError");
const NotFoundError_1 = require("../../common/errors/NotFoundError");
const catchAsync_1 = require("../../common/utils/catchAsync");
const env_1 = require("../../config/env");
const paystack_service_1 = require("./paystack.service");
const paystack_signature_1 = require("./paystack-signature");
exports.handlePaystackWebhook = (0, catchAsync_1.catchAsync)(async (req, res) => {
    if (!Buffer.isBuffer(req.body)) {
        throw new BadRequestError_1.BadRequestError("Webhook request body must be raw JSON");
    }
    const validSignature = (0, paystack_signature_1.isValidPaystackSignature)(req.body, req.header("x-paystack-signature"), req.header("paystack-signature"), env_1.env.PAYSTACK_SECRET_KEY, env_1.env.PAYSTACK_WEBHOOK_SECRET);
    if (!validSignature) {
        res.sendStatus(401);
        return;
    }
    let event;
    try {
        event = JSON.parse(req.body.toString("utf8"));
    }
    catch {
        throw new BadRequestError_1.BadRequestError("Webhook body contains invalid JSON");
    }
    if (event.event !== "charge.success" && event.event !== "charge.failed") {
        res.sendStatus(200);
        return;
    }
    if (typeof event.data?.reference !== "string" ||
        !event.data.reference.trim()) {
        throw new BadRequestError_1.BadRequestError("Webhook transaction reference is missing");
    }
    let transaction;
    try {
        transaction = await paystack_service_1.PaystackService.verifyAndProcess(event.data.reference);
    }
    catch (error) {
        if (error instanceof NotFoundError_1.NotFoundError) {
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
        await paystack_service_1.PaystackService.sendMerchantNotification(transaction.reference);
    }
    res.sendStatus(200);
});
//# sourceMappingURL=paystack-webhook.controller.js.map