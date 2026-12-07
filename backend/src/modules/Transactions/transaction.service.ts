import { Types } from "mongoose";
import { BadRequestError } from "../../common/errors/BadRequestError";
import { NotFoundError } from "../../common/errors/NotFoundError";
import { PaymentLinkModel } from "../Payments/payment.model";
import {
  TransactionModel,
  type TransactionRecord,
  type TransactionStatus,
} from "./transaction.model";

export interface RecordTransactionInput {
  merchantId: string;
  paymentLinkId?: string;
  customer: string;
  email: string;
  description: string;
  amount: number;
  status: TransactionStatus;
  method: string;
  reference: string;
  fee?: number;
}

const assertMerchantId = (merchantId: string) => {
  if (!Types.ObjectId.isValid(merchantId)) {
    throw new BadRequestError("Valid merchant ID is required");
  }
};

export class TransactionService {
  static async list(merchantId: string): Promise<TransactionRecord[]> {
    assertMerchantId(merchantId);
    return TransactionModel.find({ merchant: merchantId })
      .sort({ createdAt: -1 })
      .lean<TransactionRecord[]>();
  }

  static async get(
    merchantId: string,
    transactionId: string,
  ): Promise<TransactionRecord> {
    assertMerchantId(merchantId);
    if (!Types.ObjectId.isValid(transactionId)) {
      throw new BadRequestError("Valid transaction ID is required");
    }

    const transaction = await TransactionModel.findOne({
      _id: transactionId,
      merchant: merchantId,
    }).lean<TransactionRecord>();
    if (!transaction) throw new NotFoundError("Transaction not found");
    return transaction;
  }

  static async record(
    input: RecordTransactionInput,
  ): Promise<TransactionRecord> {
    if (!input || typeof input !== "object") {
      throw new BadRequestError("Transaction details are required");
    }
    assertMerchantId(input.merchantId);
    if (
      typeof input.customer !== "string" ||
      !input.customer.trim() ||
      typeof input.email !== "string" ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim()) ||
      typeof input.description !== "string" ||
      !input.description.trim() ||
      typeof input.method !== "string" ||
      !input.method.trim() ||
      typeof input.reference !== "string" ||
      !input.reference.trim() ||
      !Number.isFinite(input.amount) ||
      input.amount < 1 ||
      !["Successful", "Pending", "Failed", "Refunded"].includes(input.status) ||
      (input.fee !== undefined &&
        (!Number.isFinite(input.fee) || input.fee < 0))
    ) {
      throw new BadRequestError("Valid transaction details are required");
    }
    if (
      input.paymentLinkId !== undefined &&
      !Types.ObjectId.isValid(input.paymentLinkId)
    ) {
      throw new BadRequestError("Valid payment link ID is required");
    }
    if (input.paymentLinkId) {
      const paymentLink = await PaymentLinkModel.findOne({
        _id: input.paymentLinkId,
        merchant: input.merchantId,
      }).select("_id");
      if (!paymentLink) throw new NotFoundError("Payment link not found");
    }

    const transaction = await TransactionModel.create({
      merchant: input.merchantId,
      paymentLink: input.paymentLinkId,
      customer: input.customer.trim(),
      email: input.email.trim().toLowerCase(),
      description: input.description.trim(),
      amount: input.amount,
      status: input.status,
      method: input.method.trim(),
      reference: input.reference.trim(),
      fee: input.fee ?? 0,
    });
    if (input.paymentLinkId && input.status === "Successful") {
      await PaymentLinkModel.updateOne(
        { _id: input.paymentLinkId, merchant: input.merchantId },
        { $set: { status: "Paid" } },
      );
    }
    return transaction.toObject() as TransactionRecord;
  }
}
