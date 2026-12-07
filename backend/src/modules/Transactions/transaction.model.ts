import mongoose, { type Types } from "mongoose";

export type TransactionStatus = "Successful" | "Pending" | "Failed" | "Refunded";

export interface TransactionRecord {
  _id: Types.ObjectId;
  merchant: Types.ObjectId;
  paymentLink?: Types.ObjectId;
  customer: string;
  email: string;
  description: string;
  amount: number;
  status: TransactionStatus;
  method: string;
  reference: string;
  fee: number;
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
      default: null,
    },
    customer: { type: String, trim: true, required: true },
    email: { type: String, trim: true, lowercase: true, required: true },
    description: { type: String, trim: true, required: true },
    amount: { type: Number, required: true, min: 1 },
    status: {
      type: String,
      enum: ["Successful", "Pending", "Failed", "Refunded"],
      required: true,
    },
    method: { type: String, trim: true, required: true },
    reference: { type: String, trim: true, required: true },
    fee: { type: Number, min: 0, default: 0 },
  },
  { collection: "transactions", timestamps: true },
);

TransactionSchema.index({ merchant: 1, createdAt: -1 });
TransactionSchema.index({ merchant: 1, reference: 1 }, { unique: true });

export const TransactionModel = mongoose.model<TransactionRecord>(
  "Transaction",
  TransactionSchema,
);
