import mongoose, { type Types } from "mongoose";

export type PaymentLinkStatus = "Active" | "Paid" | "Expired";
export type PaymentCurrency = "KES";

export interface PaymentLinkRecord {
  _id: Types.ObjectId;
  merchant: Types.ObjectId;
  title: string;
  expectedAmount: number;
  currency: PaymentCurrency;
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
    expectedAmount: { type: Number, required: true, min: 1 },
    currency: { type: String, enum: ["KES"], required: true, default: "KES" },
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
