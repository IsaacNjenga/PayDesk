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
  EMAIL_HOST: z.string().min(1),
  EMAIL_PORT: z.string().default("465"),
  EMAIL_USER: z.string().min(1),
  EMAIL_PASS: z.string().min(1),
  REDIS_URL: z.string().min(1),
  FRONTEND_URL: z.string().min(1),
  PAYSTACK_SECRET_KEY: z.string().min(1),
  PAYSTACK_PUBLIC_KEY: z.string().min(1),
  PAYSTACK_WEBHOOK_SECRET: z.string().optional(),
});

export const env = envSchema.parse(process.env);
