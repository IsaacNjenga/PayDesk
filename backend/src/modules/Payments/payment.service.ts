import { randomBytes } from "node:crypto";
import { Types } from "mongoose";
import { BadRequestError } from "../../common/errors/BadRequestError";
import { NotFoundError } from "../../common/errors/NotFoundError";
import { env } from "../../config/env";
import { UserModel } from "../Users/user.model";
import { transporter } from "../../utils/mailer";
import {
  PaymentLinkModel,
  type PaymentCurrency,
  type PaymentLinkRecord,
} from "./payment.model";

export interface CreatePaymentLinkInput {
  title: string;
  expectedAmount: number;
  currency: PaymentCurrency;
}

export type UpdatePaymentLinkInput = Partial<CreatePaymentLinkInput>;

export interface PublicCheckoutDetails {
  code: string;
  title: string;
  expectedAmount: number;
  currency: PaymentCurrency;
  status: PaymentLinkRecord["status"];
  merchantName: string;
}

const assertMerchantId = (merchantId: string) => {
  if (!Types.ObjectId.isValid(merchantId)) {
    throw new BadRequestError("Valid merchant ID is required");
  }
};

const validatePaymentLinkInput = (
  input: CreatePaymentLinkInput | UpdatePaymentLinkInput,
  requireAll: boolean,
) => {
  if (!input || typeof input !== "object" || Object.keys(input).length === 0) {
    throw new BadRequestError("Payment link details are required");
  }

  const allowedFields = new Set(["title", "expectedAmount", "currency"]);
  const invalidFields = Object.keys(input).filter(
    (field) => !allowedFields.has(field),
  );
  if (invalidFields.length) {
    throw new BadRequestError(
      `Unsupported payment link fields: ${invalidFields.join(", ")}`,
    );
  }

  if (requireAll || input.title !== undefined) {
    if (typeof input.title !== "string" || !input.title.trim()) {
      throw new BadRequestError("Payment description is required");
    }
  }
  if (requireAll || input.expectedAmount !== undefined) {
    if (
      typeof input.expectedAmount !== "number" ||
      !Number.isFinite(input.expectedAmount) ||
      input.expectedAmount < 1 ||
      !Number.isSafeInteger(input.expectedAmount * 100)
    ) {
      throw new BadRequestError("Enter a valid payment amount");
    }
  }
  if (
    (requireAll || input.currency !== undefined) &&
    input.currency !== "KES"
  ) {
    throw new BadRequestError("Only KES payments are currently supported");
  }
};

const frontendBaseUrl = () => {
  const configuredOrigin = env.FRONTEND_URL.split(",")[0]?.trim();
  if (!configuredOrigin) throw new Error("Frontend URL is not configured");
  return new URL(configuredOrigin).origin;
};

const isEmail = (email: unknown): email is string =>
  typeof email === "string" &&
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

export class PaymentService {
  static async list(merchantId: string): Promise<PaymentLinkRecord[]> {
    assertMerchantId(merchantId);
    return PaymentLinkModel.find({ merchant: merchantId })
      .sort({ createdAt: -1 })
      .lean<PaymentLinkRecord[]>();
  }

  static async get(
    merchantId: string,
    paymentLinkId: string,
  ): Promise<PaymentLinkRecord> {
    assertMerchantId(merchantId);
    if (!Types.ObjectId.isValid(paymentLinkId)) {
      throw new BadRequestError("Valid payment link ID is required");
    }

    const paymentLink = await PaymentLinkModel.findOne({
      _id: paymentLinkId,
      merchant: merchantId,
    }).lean<PaymentLinkRecord>();
    if (!paymentLink) throw new NotFoundError("Payment link not found");
    return paymentLink;
  }

  static async getPublicCheckout(code: string): Promise<PublicCheckoutDetails> {
    const paymentLink = await PaymentLinkModel.findOne({ code })
      .populate("merchant", "businessName")
      .lean<PaymentLinkRecord & { merchant: { businessName?: string } }>();
    if (!paymentLink) throw new NotFoundError("Payment link not found");

    return {
      code: paymentLink.code,
      title: paymentLink.title,
      expectedAmount: paymentLink.expectedAmount,
      currency: paymentLink.currency,
      status: paymentLink.status,
      merchantName:
        paymentLink.merchant?.businessName || "PayDesk merchant",
    };
  }

  static async create(
    merchantId: string,
    input: CreatePaymentLinkInput,
  ): Promise<PaymentLinkRecord> {
    assertMerchantId(merchantId);
    validatePaymentLinkInput(input, true);

    const paymentLink = await PaymentLinkModel.create({
      title: input.title.trim(),
      expectedAmount: input.expectedAmount,
      currency: input.currency,
      merchant: merchantId,
      code: randomBytes(18).toString("hex"),
      status: "Active",
    });
    return paymentLink.toObject() as PaymentLinkRecord;
  }

  static async update(
    merchantId: string,
    paymentLinkId: string,
    input: UpdatePaymentLinkInput,
  ): Promise<PaymentLinkRecord> {
    assertMerchantId(merchantId);
    if (!Types.ObjectId.isValid(paymentLinkId)) {
      throw new BadRequestError("Valid payment link ID is required");
    }
    validatePaymentLinkInput(input, false);

    const update: UpdatePaymentLinkInput = { ...input };
    if (update.title !== undefined) update.title = update.title.trim();

    const paymentLink = await PaymentLinkModel.findOneAndUpdate(
      { _id: paymentLinkId, merchant: merchantId, status: "Active" },
      { $set: update },
      { new: true, runValidators: true },
    ).lean<PaymentLinkRecord>();
    if (!paymentLink) throw new NotFoundError("Active payment link not found");
    return paymentLink;
  }

  static async sendPaymentLink(
    merchantId: string,
    paymentLinkId: string,
    recipientEmail: unknown,
  ): Promise<void> {
    assertMerchantId(merchantId);
    if (!Types.ObjectId.isValid(paymentLinkId)) {
      throw new BadRequestError("Valid payment link ID is required");
    }
    if (!isEmail(recipientEmail)) {
      throw new BadRequestError("Enter a valid recipient email address");
    }

    const paymentLink = await PaymentLinkModel.findOne({
      _id: paymentLinkId,
      merchant: merchantId,
      status: "Active",
    }).lean<PaymentLinkRecord>();
    if (!paymentLink) throw new NotFoundError("Active payment link not found");

    const checkoutUrl = new URL(
      `/checkout/${encodeURIComponent(paymentLink.code)}`,
      frontendBaseUrl(),
    ).toString();
    const merchant = await UserModel.findById(merchantId)
      .select("businessName")
      .lean();
    const merchantName = merchant?.businessName || "A PayDesk merchant";
    const formattedAmount = new Intl.NumberFormat("en-KE", {
      style: "currency",
      currency: paymentLink.currency,
    }).format(paymentLink.expectedAmount);

    await transporter.sendMail({
      from: env.EMAIL_USER,
      to: recipientEmail.trim().toLowerCase(),
      subject: `Payment request from ${merchantName}`,
      text: [
        `${merchantName} sent you a payment request.`,
        "",
        `Description: ${paymentLink.title}`,
        `Amount: ${formattedAmount}`,
        "",
        `Review and pay securely with Paystack: ${checkoutUrl}`,
      ].join("\n"),
    });
  }
}
