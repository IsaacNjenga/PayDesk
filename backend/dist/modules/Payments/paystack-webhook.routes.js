"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PaystackWebhookRouter = PaystackWebhookRouter;
const express_1 = require("express");
const paystack_webhook_controller_1 = require("./paystack-webhook.controller");
function PaystackWebhookRouter() {
    const router = (0, express_1.Router)();
    router.post("/paystack", paystack_webhook_controller_1.handlePaystackWebhook);
    return router;
}
//# sourceMappingURL=paystack-webhook.routes.js.map