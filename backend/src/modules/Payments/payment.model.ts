import mongoose, { type Types } from "mongoose";

export type PaymentLinkStatus = "Active" | "Paid" | "Expired";

export interface PaymentLinkRecord {
  _id: Types.ObjectId;
  merchant: Types.ObjectId;
  title: string;
  customer: string;
  email: string;
  amount: number;
  status: PaymentLinkStatus;
  code: string;
  createdAt: Date;
  updatedAt: Date;
}

const PaymentLinkSchema = new mongoose.Schema<PaymentLinkRecord>(
  {
    merchant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: { type: String, trim: true, required: true, maxlength: 160 },
    customer: { type: String, trim: true, required: true, maxlength: 120 },
    email: { type: String, trim: true, lowercase: true, required: true },
    amount: { type: Number, required: true, min: 1 },
    status: {
      type: String,
      enum: ["Active", "Paid", "Expired"],
      default: "Active",
      required: true,
    },
    code: { type: String, required: true, unique: true, index: true },
  },
  { collection: "payment_links", timestamps: true },
);

PaymentLinkSchema.index({ merchant: 1, createdAt: -1 });

export const PaymentLinkModel = mongoose.model<PaymentLinkRecord>(
  "PaymentLink",
  PaymentLinkSchema,
);
