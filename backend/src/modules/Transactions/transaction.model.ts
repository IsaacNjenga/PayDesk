import mongoose, { type Types } from "mongoose";
import type { PaymentCurrency } from "../Payments/payment.model";

export type TransactionStatus =
  | "Pending"
  | "Successful"
  | "Failed"
  | "Review"
  | "Refunded";
export type MerchantNotificationStatus = "Pending" | "Sending" | "Sent";

export interface TransactionRecord {
  _id: Types.ObjectId;
  merchant: Types.ObjectId;
  paymentLink: Types.ObjectId;
  description: string;
  reference: string;
  expectedAmount: number;
  actualAmount: number | null;
  currency: PaymentCurrency;
  actualCurrency: string | null;
  status: TransactionStatus;
  paymentMethod: string | null;
  fee: number | null;
  receiptNumber: string | null;
  dateOfPayment: Date | null;
  merchantNotificationStatus: MerchantNotificationStatus;
  merchantNotificationAttemptedAt: Date | null;
  merchantNotifiedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const TransactionSchema = new mongoose.Schema<TransactionRecord>(
  {
    merchant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    paymentLink: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "PaymentLink",
      required: true,
    },
    description: { type: String, trim: true, required: true },
    reference: { type: String, trim: true, required: true },
    expectedAmount: { type: Number, required: true, min: 1 },
    actualAmount: { type: Number, min: 0, default: null },
    currency: { type: String, enum: ["KES"], required: true },
    actualCurrency: { type: String, default: null },
    status: {
      type: String,
      enum: ["Pending", "Successful", "Failed", "Review", "Refunded"],
      default: "Pending",
      required: true,
    },
    paymentMethod: { type: String, trim: true, default: null },
    fee: { type: Number, min: 0, default: null },
    receiptNumber: { type: String, trim: true, default: null },
    dateOfPayment: { type: Date, default: null },
    merchantNotificationStatus: {
      type: String,
      enum: ["Pending", "Sending", "Sent"],
      default: "Pending",
      required: true,
    },
    merchantNotificationAttemptedAt: { type: Date, default: null },
    merchantNotifiedAt: { type: Date, default: null },
  },
  { collection: "transactions", timestamps: true },
);

TransactionSchema.index({ reference: 1 }, { unique: true });
TransactionSchema.index({ merchant: 1, createdAt: -1 });

export const TransactionModel = mongoose.model<TransactionRecord>(
  "Transaction",
  TransactionSchema,
);
