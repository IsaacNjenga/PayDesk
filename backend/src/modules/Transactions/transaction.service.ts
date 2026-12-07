import { Types } from "mongoose";
import { BadRequestError } from "../../common/errors/BadRequestError";
import { NotFoundError } from "../../common/errors/NotFoundError";
import {
  PaymentLinkModel,
  type PaymentCurrency,
} from "../Payments/payment.model";
import {
  TransactionModel,
  type TransactionRecord,
  type TransactionStatus,
} from "./transaction.model";

export interface CreatePendingTransactionInput {
  merchantId: string;
  paymentLinkId: string;
  description: string;
  reference: string;
  expectedAmount: number;
  currency: PaymentCurrency;
}

export interface VerifiedTransactionResult {
  transaction: TransactionRecord;
  newlyProcessed: boolean;
}

export interface VerifiedPaymentData {
  actualAmount: number;
  actualCurrency: string;
  paymentMethod: string | null;
  fee: number | null;
  receiptNumber: string | null;
  dateOfPayment: Date | null;
}

const assertMerchantId = (merchantId: string) => {
  if (!Types.ObjectId.isValid(merchantId)) {
    throw new BadRequestError("Valid merchant ID is required");
  }
};

const requiredRecord = async (
  query: Promise<TransactionRecord | null>,
): Promise<TransactionRecord> => {
  const record = await query;
  if (!record) throw new NotFoundError("Transaction not found");
  return record;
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

    return requiredRecord(
      TransactionModel.findOne({
        _id: transactionId,
        merchant: merchantId,
      }).lean<TransactionRecord>(),
    );
  }

  static async getByReference(reference: string): Promise<TransactionRecord> {
    return requiredRecord(
      TransactionModel.findOne({ reference }).lean<TransactionRecord>(),
    );
  }

  static async markInitializationFailed(reference: string): Promise<void> {
    await TransactionModel.updateOne(
      { reference, status: "Pending" },
      { $set: { status: "Failed" } },
    );
  }

  static async createPending(
    input: CreatePendingTransactionInput,
  ): Promise<TransactionRecord> {
    assertMerchantId(input.merchantId);
    if (!Types.ObjectId.isValid(input.paymentLinkId)) {
      throw new BadRequestError("Valid payment link ID is required");
    }
    if (
      !input.description.trim() ||
      !input.reference.trim() ||
      !Number.isFinite(input.expectedAmount) ||
      input.expectedAmount < 1 ||
      !Number.isSafeInteger(input.expectedAmount * 100)
    ) {
      throw new BadRequestError("Valid transaction details are required");
    }

    const paymentLink = await PaymentLinkModel.findOne({
      _id: input.paymentLinkId,
      merchant: input.merchantId,
      status: "Active",
    }).select("_id");
    if (!paymentLink) throw new NotFoundError("Active payment link not found");

    const transaction = await TransactionModel.create({
      merchant: input.merchantId,
      paymentLink: input.paymentLinkId,
      description: input.description.trim(),
      reference: input.reference.trim(),
      expectedAmount: input.expectedAmount,
      currency: input.currency,
      status: "Pending",
    });
    return transaction.toObject() as TransactionRecord;
  }

  static async markFailed(
    reference: string,
    data: VerifiedPaymentData,
  ): Promise<VerifiedTransactionResult> {
    const updated = await TransactionModel.findOneAndUpdate(
      { reference, status: "Pending" },
      {
        $set: {
          actualAmount: data.actualAmount,
          actualCurrency: data.actualCurrency,
          paymentMethod: data.paymentMethod,
          fee: data.fee,
          receiptNumber: data.receiptNumber,
          dateOfPayment: data.dateOfPayment,
          status: "Failed" satisfies TransactionStatus,
        },
      },
      { new: true },
    ).lean<TransactionRecord>();

    if (updated) return { transaction: updated, newlyProcessed: true };
    return {
      transaction: await this.getByReference(reference),
      newlyProcessed: false,
    };
  }

  static async markReview(
    reference: string,
    data: VerifiedPaymentData,
  ): Promise<VerifiedTransactionResult> {
    const updated = await TransactionModel.findOneAndUpdate(
      { reference, status: "Pending" },
      {
        $set: {
          actualAmount: data.actualAmount,
          actualCurrency: data.actualCurrency,
          paymentMethod: data.paymentMethod,
          fee: data.fee,
          receiptNumber: data.receiptNumber,
          dateOfPayment: data.dateOfPayment,
          status: "Review" satisfies TransactionStatus,
        },
      },
      { new: true },
    ).lean<TransactionRecord>();

    if (updated) return { transaction: updated, newlyProcessed: true };
    return {
      transaction: await this.getByReference(reference),
      newlyProcessed: false,
    };
  }

  static async markSuccessful(
    reference: string,
    data: VerifiedPaymentData,
  ): Promise<VerifiedTransactionResult> {
    const updated = await TransactionModel.findOneAndUpdate(
      { reference, status: "Pending" },
      {
        $set: {
          actualAmount: data.actualAmount,
          actualCurrency: data.actualCurrency,
          paymentMethod: data.paymentMethod,
          fee: data.fee,
          receiptNumber: data.receiptNumber,
          dateOfPayment: data.dateOfPayment ?? new Date(),
          status: "Successful" satisfies TransactionStatus,
        },
      },
      { new: true },
    ).lean<TransactionRecord>();

    if (updated) {
      await PaymentLinkModel.updateOne(
        { _id: updated.paymentLink, merchant: updated.merchant },
        { $set: { status: "Paid" } },
      );
      return { transaction: updated, newlyProcessed: true };
    }
    return {
      transaction: await this.getByReference(reference),
      newlyProcessed: false,
    };
  }

  static async claimMerchantNotification(
    reference: string,
  ): Promise<TransactionRecord | null> {
    const staleClaimBefore = new Date(Date.now() - 2 * 60 * 1000);
    return TransactionModel.findOneAndUpdate(
      {
        reference,
        status: "Successful",
        $or: [
          { merchantNotificationStatus: "Pending" },
          {
            merchantNotificationStatus: "Sending",
            merchantNotificationAttemptedAt: { $lt: staleClaimBefore },
          },
        ],
      },
      {
        $set: {
          merchantNotificationStatus: "Sending",
          merchantNotificationAttemptedAt: new Date(),
        },
      },
      { new: true },
    ).lean<TransactionRecord>();
  }

  static async completeMerchantNotification(
    reference: string,
    sent: boolean,
  ): Promise<void> {
    await TransactionModel.updateOne(
      { reference, merchantNotificationStatus: "Sending" },
      {
        $set: {
          merchantNotificationStatus: sent ? "Sent" : "Pending",
          merchantNotifiedAt: sent ? new Date() : null,
        },
      },
    );
  }
}
