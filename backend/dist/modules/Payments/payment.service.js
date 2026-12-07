"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PaymentService = void 0;
const node_crypto_1 = require("node:crypto");
const mongoose_1 = require("mongoose");
const BadRequestError_1 = require("../../common/errors/BadRequestError");
const NotFoundError_1 = require("../../common/errors/NotFoundError");
const env_1 = require("../../config/env");
const user_model_1 = require("../Users/user.model");
const mailer_1 = require("../../utils/mailer");
const payment_model_1 = require("./payment.model");
const assertMerchantId = (merchantId) => {
    if (!mongoose_1.Types.ObjectId.isValid(merchantId)) {
        throw new BadRequestError_1.BadRequestError("Valid merchant ID is required");
    }
};
const validatePaymentLinkInput = (input, requireAll) => {
    if (!input || typeof input !== "object" || Object.keys(input).length === 0) {
        throw new BadRequestError_1.BadRequestError("Payment link details are required");
    }
    const allowedFields = new Set(["title", "expectedAmount", "currency"]);
    const invalidFields = Object.keys(input).filter((field) => !allowedFields.has(field));
    if (invalidFields.length) {
        throw new BadRequestError_1.BadRequestError(`Unsupported payment link fields: ${invalidFields.join(", ")}`);
    }
    if (requireAll || input.title !== undefined) {
        if (typeof input.title !== "string" || !input.title.trim()) {
            throw new BadRequestError_1.BadRequestError("Payment description is required");
        }
    }
    if (requireAll || input.expectedAmount !== undefined) {
        if (typeof input.expectedAmount !== "number" ||
            !Number.isFinite(input.expectedAmount) ||
            input.expectedAmount < 1 ||
            !Number.isSafeInteger(input.expectedAmount * 100)) {
            throw new BadRequestError_1.BadRequestError("Enter a valid payment amount");
        }
    }
    if ((requireAll || input.currency !== undefined) &&
        input.currency !== "KES") {
        throw new BadRequestError_1.BadRequestError("Only KES payments are currently supported");
    }
};
const frontendBaseUrl = () => {
    const configuredOrigin = env_1.env.FRONTEND_URL.split(",")[0]?.trim();
    if (!configuredOrigin)
        throw new Error("Frontend URL is not configured");
    return new URL(configuredOrigin).origin;
};
const isEmail = (email) => typeof email === "string" &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
class PaymentService {
    static async list(merchantId) {
        assertMerchantId(merchantId);
        return payment_model_1.PaymentLinkModel.find({ merchant: merchantId })
            .sort({ createdAt: -1 })
            .lean();
    }
    static async get(merchantId, paymentLinkId) {
        assertMerchantId(merchantId);
        if (!mongoose_1.Types.ObjectId.isValid(paymentLinkId)) {
            throw new BadRequestError_1.BadRequestError("Valid payment link ID is required");
        }
        const paymentLink = await payment_model_1.PaymentLinkModel.findOne({
            _id: paymentLinkId,
            merchant: merchantId,
        }).lean();
        if (!paymentLink)
            throw new NotFoundError_1.NotFoundError("Payment link not found");
        return paymentLink;
    }
    static async getPublicCheckout(code) {
        const paymentLink = await payment_model_1.PaymentLinkModel.findOne({ code })
            .populate("merchant", "businessName")
            .lean();
        if (!paymentLink)
            throw new NotFoundError_1.NotFoundError("Payment link not found");
        return {
            code: paymentLink.code,
            title: paymentLink.title,
            expectedAmount: paymentLink.expectedAmount,
            currency: paymentLink.currency,
            status: paymentLink.status,
            merchantName: paymentLink.merchant?.businessName || "PayDesk merchant",
        };
    }
    static async create(merchantId, input) {
        assertMerchantId(merchantId);
        validatePaymentLinkInput(input, true);
        const paymentLink = await payment_model_1.PaymentLinkModel.create({
            title: input.title.trim(),
            expectedAmount: input.expectedAmount,
            currency: input.currency,
            merchant: merchantId,
            code: (0, node_crypto_1.randomBytes)(18).toString("hex"),
            status: "Active",
        });
        return paymentLink.toObject();
    }
    static async update(merchantId, paymentLinkId, input) {
        assertMerchantId(merchantId);
        if (!mongoose_1.Types.ObjectId.isValid(paymentLinkId)) {
            throw new BadRequestError_1.BadRequestError("Valid payment link ID is required");
        }
        validatePaymentLinkInput(input, false);
        const update = { ...input };
        if (update.title !== undefined)
            update.title = update.title.trim();
        const paymentLink = await payment_model_1.PaymentLinkModel.findOneAndUpdate({ _id: paymentLinkId, merchant: merchantId, status: "Active" }, { $set: update }, { new: true, runValidators: true }).lean();
        if (!paymentLink)
            throw new NotFoundError_1.NotFoundError("Active payment link not found");
        return paymentLink;
    }
    static async sendPaymentLink(merchantId, paymentLinkId, recipientEmail) {
        assertMerchantId(merchantId);
        if (!mongoose_1.Types.ObjectId.isValid(paymentLinkId)) {
            throw new BadRequestError_1.BadRequestError("Valid payment link ID is required");
        }
        if (!isEmail(recipientEmail)) {
            throw new BadRequestError_1.BadRequestError("Enter a valid recipient email address");
        }
        const paymentLink = await payment_model_1.PaymentLinkModel.findOne({
            _id: paymentLinkId,
            merchant: merchantId,
            status: "Active",
        }).lean();
        if (!paymentLink)
            throw new NotFoundError_1.NotFoundError("Active payment link not found");
        const checkoutUrl = new URL(`/checkout/${encodeURIComponent(paymentLink.code)}`, frontendBaseUrl()).toString();
        const merchant = await user_model_1.UserModel.findById(merchantId)
            .select("businessName")
            .lean();
        const merchantName = merchant?.businessName || "A PayDesk merchant";
        const formattedAmount = new Intl.NumberFormat("en-KE", {
            style: "currency",
            currency: paymentLink.currency,
        }).format(paymentLink.expectedAmount);
        await mailer_1.transporter.sendMail({
            from: env_1.env.EMAIL_USER,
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
exports.PaymentService = PaymentService;
//# sourceMappingURL=payment.service.js.map