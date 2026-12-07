"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TransactionRouter = TransactionRouter;
const express_1 = require("express");
const auth_middleware_1 = require("../../middleware/auth.middleware");
const transaction_controller_1 = require("./transaction.controller");
function TransactionRouter() {
    const router = (0, express_1.Router)();
    router.use(auth_middleware_1.protectRoute);
    router.get("/", transaction_controller_1.listTransactions);
    router.get("/:id", transaction_controller_1.getTransaction);
    return router;
}
//# sourceMappingURL=transaction.routes.js.map