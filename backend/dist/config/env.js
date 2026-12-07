"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.env = void 0;
const zod_1 = require("zod");
const dotenv_1 = __importDefault(require("dotenv"));
// Load the .env file into process.env
dotenv_1.default.config();
const envSchema = zod_1.z.object({
    URI: zod_1.z.string().min(1),
    PORT: zod_1.z.string().default("3001"),
    NODE_ENV: zod_1.z
        .enum(["development", "test", "production"])
        .default("development"),
    JWT_SECRET: zod_1.z.string().min(1),
    EMAIL_HOST: zod_1.z.string().min(1),
    EMAIL_PORT: zod_1.z.string().default("465"),
    EMAIL_USER: zod_1.z.string().min(1),
    EMAIL_PASS: zod_1.z.string().min(1),
    REDIS_URL: zod_1.z.string().min(1),
    FRONTEND_URL: zod_1.z.string().min(1),
    PAYSTACK_SECRET_KEY: zod_1.z.string().min(1),
    PAYSTACK_PUBLIC_KEY: zod_1.z.string().min(1),
    PAYSTACK_WEBHOOK_SECRET: zod_1.z.string().optional(),
});
exports.env = envSchema.parse(process.env);
//# sourceMappingURL=env.js.map