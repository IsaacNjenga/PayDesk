import cors from "cors";
import express from "express";
import { AppError } from "./common/errors/AppErrors";
import { globalErrorHandler } from "./middleware/error.middleware";
import { restrictAuditWrites } from "./middleware/auth.middleware";
import { createRoutes } from "./routes/routes";
import { env } from "./config/env";
import { PaystackWebhookRouter } from "./modules/Payments";

const app = express();
const allowedOrigins = env.FRONTEND_URL.split(",").map(
  (origin) => new URL(origin.trim()).origin,
);

if (env.NODE_ENV !== "production") {
  allowedOrigins.push("http://localhost:5173", "http://127.0.0.1:5173");
}

app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(
  "/api/webhooks",
  express.raw({ type: "application/json", limit: "1mb" }),
  PaystackWebhookRouter(),
);
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(restrictAuditWrites);

app.get("/health", (_req, res) => {
  res.status(200).json({ success: true, status: "ok" });
});
app.use("/api", createRoutes());

app.use((_req, _res, next) => {
  next(new AppError("Endpoint not found", 404));
});
app.use(globalErrorHandler);

export default app;