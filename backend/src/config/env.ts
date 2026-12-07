import { z } from "zod";
import dotenv from "dotenv";

// Load the .env file into process.env
dotenv.config();

const envSchema = z.object({
  URI: z.string().min(1),
  PORT: z.string().default("3001"),
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  JWT_SECRET: z.string().min(1),
  RESEND_API_KEY: z.string().min(1),
  RESEND_FROM_EMAIL: z
    .string()
    .email()
    .default("support@easydealfurniture.co.ke"),
  REDIS_URL: z.string().min(1),
  FRONTEND_URL: z.string().min(1),
  PAYSTACK_SECRET_KEY: z.string().min(1),
  PAYSTACK_PUBLIC_KEY: z.string().min(1),
  PAYSTACK_WEBHOOK_SECRET: z.string().optional(),
});

export const env = envSchema.parse(process.env);
