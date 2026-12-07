"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const cors_1 = __importDefault(require("cors"));
const express_1 = __importDefault(require("express"));
const AppErrors_1 = require("./common/errors/AppErrors");
const error_middleware_1 = require("./middleware/error.middleware");
const auth_middleware_1 = require("./middleware/auth.middleware");
const routes_1 = require("./routes/routes");
const env_1 = require("./config/env");
const Payments_1 = require("./modules/Payments");
const app = (0, express_1.default)();
const allowedOrigins = env_1.env.FRONTEND_URL.split(",").map((origin) => new URL(origin.trim()).origin);
if (env_1.env.NODE_ENV !== "production") {
    allowedOrigins.push("http://localhost:5173", "http://127.0.0.1:5173");
}
app.use((0, cors_1.default)({ origin: allowedOrigins, credentials: true }));
app.use("/api/webhooks", express_1.default.raw({ type: "application/json", limit: "1mb" }), (0, Payments_1.PaystackWebhookRouter)());
app.use(express_1.default.json({ limit: "1mb" }));
app.use(express_1.default.urlencoded({ extended: true }));
app.use(auth_middleware_1.restrictAuditWrites);
app.get("/health", (_req, res) => {
    res.status(200).json({ success: true, status: "ok" });
});
app.use("/api", (0, routes_1.createRoutes)());
app.use((_req, _res, next) => {
    next(new AppErrors_1.AppError("Endpoint not found", 404));
});
app.use(error_middleware_1.globalErrorHandler);
exports.default = app;
//# sourceMappingURL=app.js.map