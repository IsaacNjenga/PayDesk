"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PaymentRouter = PaymentRouter;
const express_1 = require("express");
const auth_middleware_1 = require("../../middleware/auth.middleware");
const payment_controller_1 = require("./payment.controller");
function PaymentRouter() {
    const router = (0, express_1.Router)();
    router.get("/checkout/:code", payment_controller_1.getCheckoutDetails);
    router.post("/checkout/:code/initialize", payment_controller_1.initializeCheckout);
    router.post("/checkout/verify/:reference", payment_controller_1.verifyCheckout);
    router.get("/receipt/:reference", payment_controller_1.getReceipt);
    router.post("/:id/send", auth_middleware_1.protectRoute, payment_controller_1.sendPaymentLink);
    router.use(auth_middleware_1.protectRoute);
    router.get("/", payment_controller_1.listPaymentLinks);
    router.post("/", payment_controller_1.createPaymentLink);
    router.get("/:id", payment_controller_1.getPaymentLink);
    router.patch("/:id", payment_controller_1.updatePaymentLink);
    return router;
}
//# sourceMappingURL=payment.routes.js.map