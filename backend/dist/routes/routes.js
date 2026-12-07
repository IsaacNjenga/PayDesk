"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createRoutes = createRoutes;
const express_1 = require("express");
const auth_routes_1 = require("../modules/Auth/auth.routes");
const Payments_1 = require("../modules/Payments");
const Transactions_1 = require("../modules/Transactions");
const user_routes_1 = require("../modules/Users/user.routes");
function createRoutes() {
    const router = (0, express_1.Router)();
    router.use("/auth", (0, auth_routes_1.AuthRouter)());
    router.use("/payments", (0, Payments_1.PaymentRouter)());
    router.use("/transactions", (0, Transactions_1.TransactionRouter)());
    router.use("/users", (0, user_routes_1.UserRouter)());
    return router;
}
//# sourceMappingURL=routes.js.map