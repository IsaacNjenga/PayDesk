import { randomBytes } from "node:crypto";
import { Types } from "mongoose";
import { BadRequestError } from "../../common/errors/BadRequestError";
import { NotFoundError } from "../../common/errors/NotFoundError";
import { PaymentLinkModel, type PaymentLinkRecord } from "./payment.model";

export interface CreatePaymentLinkInput {
  title: string;
  customer: string;
  email: string;
  amount: number;
}

export type UpdatePaymentLinkInput = Partial<CreatePaymentLinkInput>;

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

  const allowedFields = new Set(["title", "customer", "email", "amount"]);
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
  if (requireAll || input.customer !== undefined) {
    if (typeof input.customer !== "string" || !input.customer.trim()) {
      throw new BadRequestError("Customer name is required");
    }
  }
  if (requireAll || input.email !== undefined) {
    if (
      typeof input.email !== "string" ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())
    ) {
      throw new BadRequestError("A valid customer email is required");
    }
  }
  if (requireAll || input.amount !== undefined) {
    if (
      typeof input.amount !== "number" ||
      !Number.isFinite(input.amount) ||
      input.amount < 1
    ) {
      throw new BadRequestError("Amount must be greater than zero");
    }
  }
};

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

  static async create(
    merchantId: string,
    input: CreatePaymentLinkInput,
  ): Promise<PaymentLinkRecord> {
    assertMerchantId(merchantId);
    validatePaymentLinkInput(input, true);

    const paymentLink = await PaymentLinkModel.create({
      ...input,
      title: input.title.trim(),
      customer: input.customer.trim(),
      email: input.email.trim().toLowerCase(),
      merchant: merchantId,
      code: randomBytes(12).toString("hex"),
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
    if (update.customer !== undefined) update.customer = update.customer.trim();
    if (update.email !== undefined) {
      update.email = update.email.trim().toLowerCase();
    }

    const paymentLink = await PaymentLinkModel.findOneAndUpdate(
      { _id: paymentLinkId, merchant: merchantId, status: "Active" },
      { $set: update },
      { new: true, runValidators: true },
    ).lean<PaymentLinkRecord>();
    if (!paymentLink) throw new NotFoundError("Active payment link not found");
    return paymentLink;
  }
}
