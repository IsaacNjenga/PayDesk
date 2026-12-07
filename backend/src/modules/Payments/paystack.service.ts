import { randomBytes } from "node:crypto";
import { AppError } from "../../common/errors/AppErrors";
import { BadRequestError } from "../../common/errors/BadRequestError";
import { NotFoundError } from "../../common/errors/NotFoundError";
import { env } from "../../config/env";
import { UserModel } from "../Users/user.model";
import { transporter } from "../../utils/mailer";
import { PaymentLinkModel } from "./payment.model";
import {
  TransactionService,
  type VerifiedPaymentData,
} from "../Transactions/transaction.service";
import type { TransactionRecord } from "../Transactions/transaction.model";

interface PaystackInitializeData {
  authorization_url: string;
  reference: string;
}

interface PaystackVerifyData {
  status: string;
  reference: string;
  amount: number;
  currency: string;
  paid_at: string | null;
  channel: string | null;
  fees: number | null;
  receipt_number: string | null;
}

interface PaystackResponse<T> {
  status: boolean;
  data?: T;
}

const providerRequest = async <T>(
  path: string,
  options: RequestInit,
): Promise<T> => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetch(`https://api.paystack.co${path}`, {
      ...options,
      headers: {
        Authorization: `Bearer ${env.PAYSTACK_SECRET_KEY}`,
        "Content-Type": "application/json",
        ...options.headers,
      },
      signal: controller.signal,
    });

    let payload: PaystackResponse<T>;
    try {
      payload = (await response.json()) as PaystackResponse<T>;
    } catch {
      throw new AppError("Paystack returned an invalid response", 502);
    }
    if (!response.ok || payload.status !== true || !payload.data) {
      throw new AppError("Paystack could not complete the request", 502);
    }
    return payload.data;
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError("Unable to reach Paystack", 502);
  } finally {
    clearTimeout(timeout);
  }
};

const frontendBaseUrl = () => {
  const configuredOrigin = env.FRONTEND_URL.split(",")[0]?.trim();
  if (!configuredOrigin) throw new Error("Frontend URL is not configured");
  return new URL(configuredOrigin).origin;
};

const toVerifiedPaymentData = (
  data: PaystackVerifyData,
): VerifiedPaymentData => ({
  actualAmount: data.amount / 100,
  actualCurrency: data.currency,
  paymentMethod: data.channel ?? null,
  fee:
    typeof data.fees === "number" && Number.isSafeInteger(data.fees)
      ? data.fees / 100
      : null,
  receiptNumber: data.receipt_number ?? null,
  dateOfPayment:
    data.paid_at && !Number.isNaN(Date.parse(data.paid_at))
      ? new Date(data.paid_at)
      : null,
});

const sendMerchantReceipt = async (transaction: TransactionRecord) => {
  const merchant = await UserModel.findById(transaction.merchant)
    .select("email businessName")
    .lean();
  if (!merchant?.email) {
    throw new AppError("Merchant receipt recipient is unavailable", 500);
  }

  const receiptUrl = new URL(
    `/checkout/receipt/${encodeURIComponent(transaction.reference)}`,
    frontendBaseUrl(),
  ).toString();
  const formattedExpected = new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: transaction.currency,
  }).format(transaction.expectedAmount);
  const formattedActual =
    transaction.actualAmount === null
      ? "Unavailable"
      : new Intl.NumberFormat("en-KE", {
          style: "currency",
          currency: transaction.currency,
        }).format(transaction.actualAmount);

  await transporter.sendMail({
    from: env.EMAIL_USER,
    to: merchant.email,
    subject: `Payment received · ${transaction.reference}`,
    text: [
      `Payment received${merchant.businessName ? ` for ${merchant.businessName}` : ""}.`,
      "",
      `Reference: ${transaction.reference}`,
      `Expected amount: ${formattedExpected}`,
      `Actual amount: ${formattedActual}`,
      `Currency: ${transaction.currency}`,
      `Date of payment: ${transaction.dateOfPayment?.toISOString() ?? "Unavailable"}`,
      `Receipt: ${receiptUrl}`,
    ].join("\n"),
  });
};

export class PaystackService {
  static async getReceipt(reference: string): Promise<TransactionRecord> {
    return TransactionService.getByReference(reference);
  }

  static async initializeCheckout(
    code: string,
    customerEmail: unknown,
  ): Promise<{ authorizationUrl: string; reference: string }> {
    if (
      typeof customerEmail !== "string" ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim())
    ) {
      throw new BadRequestError("Enter a valid email address for Paystack");
    }

    const paymentLink = await PaymentLinkModel.findOne({
      code,
      status: "Active",
    }).lean();
    if (!paymentLink) throw new NotFoundError("Active payment link not found");

    const reference = `PDK-${Date.now()}-${randomBytes(12).toString("hex")}`;
    await TransactionService.createPending({
      merchantId: paymentLink.merchant.toString(),
      paymentLinkId: paymentLink._id.toString(),
      description: paymentLink.title,
      reference,
      expectedAmount: paymentLink.expectedAmount,
      currency: paymentLink.currency,
    });

    const callbackUrl = new URL("/checkout/result", frontendBaseUrl());
    callbackUrl.searchParams.set("reference", reference);

    try {
      const data = await providerRequest<PaystackInitializeData>(
        "/transaction/initialize",
        {
          method: "POST",
          body: JSON.stringify({
            email: customerEmail.trim().toLowerCase(),
            amount: String(Math.round(paymentLink.expectedAmount * 100)),
            currency: paymentLink.currency,
            reference,
            callback_url: callbackUrl.toString(),
          }),
        },
      );
      if (
        data.reference !== reference ||
        typeof data.authorization_url !== "string"
      ) {
        throw new AppError("Paystack returned incomplete checkout details", 502);
      }
      const authorizationUrl = new URL(data.authorization_url);
      if (
        authorizationUrl.protocol !== "https:" ||
        authorizationUrl.hostname !== "checkout.paystack.com"
      ) {
        throw new AppError("Paystack returned an invalid checkout URL", 502);
      }
      return { authorizationUrl: authorizationUrl.toString(), reference };
    } catch (error) {
      await TransactionService.markInitializationFailed(reference);
      throw error;
    }
  }

  static async verifyAndProcess(reference: string): Promise<TransactionRecord> {
    if (!reference || reference.length > 100) {
      throw new BadRequestError("A valid transaction reference is required");
    }

    const existing = await TransactionService.getByReference(reference);
    if (existing.status !== "Pending") return existing;

    const verified = await providerRequest<PaystackVerifyData>(
      `/transaction/verify/${encodeURIComponent(reference)}`,
      { method: "GET" },
    );
    if (
      verified.reference !== reference ||
      !Number.isSafeInteger(verified.amount) ||
      verified.amount < 0 ||
      typeof verified.currency !== "string"
    ) {
      throw new AppError("Paystack verification data is invalid", 502);
    }

    const verifiedData = toVerifiedPaymentData(verified);
    if (verified.status !== "success") {
      if (["failed", "abandoned"].includes(verified.status)) {
        const result = await TransactionService.markFailed(
          reference,
          verifiedData,
        );
        return result.transaction;
      }
      return existing;
    }

    const expectedAmountInSubunits = Math.round(existing.expectedAmount * 100);
    if (
      verified.amount !== expectedAmountInSubunits ||
      verified.currency !== existing.currency
    ) {
      const result = await TransactionService.markReview(
        reference,
        verifiedData,
      );
      return result.transaction;
    }

    const result = await TransactionService.markSuccessful(
      reference,
      verifiedData,
    );
    return result.transaction;
  }

  static async sendMerchantNotification(reference: string): Promise<void> {
    const transaction =
      await TransactionService.claimMerchantNotification(reference);
    if (!transaction) return;

    try {
      await sendMerchantReceipt(transaction);
    } catch (error) {
      await TransactionService.completeMerchantNotification(reference, false);
      throw error;
    }
    await TransactionService.completeMerchantNotification(reference, true);
  }
}
