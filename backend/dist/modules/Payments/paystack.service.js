"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PaystackService = void 0;
const node_crypto_1 = require("node:crypto");
const AppErrors_1 = require("../../common/errors/AppErrors");
const BadRequestError_1 = require("../../common/errors/BadRequestError");
const NotFoundError_1 = require("../../common/errors/NotFoundError");
const env_1 = require("../../config/env");
const user_model_1 = require("../Users/user.model");
const mailer_1 = require("../../utils/mailer");
const payment_model_1 = require("./payment.model");
const transaction_service_1 = require("../Transactions/transaction.service");
const providerRequest = async (path, options) => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
        const response = await fetch(`https://api.paystack.co${path}`, {
            ...options,
            headers: {
                Authorization: `Bearer ${env_1.env.PAYSTACK_SECRET_KEY}`,
                "Content-Type": "application/json",
                ...options.headers,
            },
            signal: controller.signal,
        });
        let payload;
        try {
            payload = (await response.json());
        }
        catch {
            throw new AppErrors_1.AppError("Paystack returned an invalid response", 502);
        }
        if (!response.ok || payload.status !== true || !payload.data) {
            throw new AppErrors_1.AppError("Paystack could not complete the request", 502);
        }
        return payload.data;
    }
    catch (error) {
        if (error instanceof AppErrors_1.AppError)
            throw error;
        throw new AppErrors_1.AppError("Unable to reach Paystack", 502);
    }
    finally {
        clearTimeout(timeout);
    }
};
const frontendBaseUrl = () => {
    const configuredOrigin = env_1.env.FRONTEND_URL.split(",")[0]?.trim();
    if (!configuredOrigin)
        throw new Error("Frontend URL is not configured");
    return new URL(configuredOrigin).origin;
};
const toVerifiedPaymentData = (data) => ({
    actualAmount: data.amount / 100,
    actualCurrency: data.currency,
    paymentMethod: data.channel ?? null,
    fee: typeof data.fees === "number" && Number.isSafeInteger(data.fees)
        ? data.fees / 100
        : null,
    receiptNumber: data.receipt_number ?? null,
    dateOfPayment: data.paid_at && !Number.isNaN(Date.parse(data.paid_at))
        ? new Date(data.paid_at)
        : null,
});
const sendMerchantReceipt = async (transaction) => {
    const merchant = await user_model_1.UserModel.findById(transaction.merchant)
        .select("email businessName")
        .lean();
    if (!merchant?.email) {
        throw new AppErrors_1.AppError("Merchant receipt recipient is unavailable", 500);
    }
    const receiptUrl = new URL(`/checkout/receipt/${encodeURIComponent(transaction.reference)}`, frontendBaseUrl()).toString();
    const formattedExpected = new Intl.NumberFormat("en-KE", {
        style: "currency",
        currency: transaction.currency,
    }).format(transaction.expectedAmount);
    const formattedActual = transaction.actualAmount === null
        ? "Unavailable"
        : new Intl.NumberFormat("en-KE", {
            style: "currency",
            currency: transaction.currency,
        }).format(transaction.actualAmount);
    await mailer_1.transporter.sendMail({
        from: env_1.env.EMAIL_USER,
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
class PaystackService {
    static async getReceipt(reference) {
        return transaction_service_1.TransactionService.getByReference(reference);
    }
    static async initializeCheckout(code, customerEmail) {
        if (typeof customerEmail !== "string" ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim())) {
            throw new BadRequestError_1.BadRequestError("Enter a valid email address for Paystack");
        }
        const paymentLink = await payment_model_1.PaymentLinkModel.findOne({
            code,
            status: "Active",
        }).lean();
        if (!paymentLink)
            throw new NotFoundError_1.NotFoundError("Active payment link not found");
        const reference = `PDK-${Date.now()}-${(0, node_crypto_1.randomBytes)(12).toString("hex")}`;
        await transaction_service_1.TransactionService.createPending({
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
            const data = await providerRequest("/transaction/initialize", {
                method: "POST",
                body: JSON.stringify({
                    email: customerEmail.trim().toLowerCase(),
                    amount: String(Math.round(paymentLink.expectedAmount * 100)),
                    currency: paymentLink.currency,
                    reference,
                    callback_url: callbackUrl.toString(),
                }),
            });
            if (data.reference !== reference ||
                typeof data.authorization_url !== "string") {
                throw new AppErrors_1.AppError("Paystack returned incomplete checkout details", 502);
            }
            const authorizationUrl = new URL(data.authorization_url);
            if (authorizationUrl.protocol !== "https:" ||
                authorizationUrl.hostname !== "checkout.paystack.com") {
                throw new AppErrors_1.AppError("Paystack returned an invalid checkout URL", 502);
            }
            return { authorizationUrl: authorizationUrl.toString(), reference };
        }
        catch (error) {
            await transaction_service_1.TransactionService.markInitializationFailed(reference);
            throw error;
        }
    }
    static async verifyAndProcess(reference) {
        if (!reference || reference.length > 100) {
            throw new BadRequestError_1.BadRequestError("A valid transaction reference is required");
        }
        const existing = await transaction_service_1.TransactionService.getByReference(reference);
        if (existing.status !== "Pending")
            return existing;
        const verified = await providerRequest(`/transaction/verify/${encodeURIComponent(reference)}`, { method: "GET" });
        if (verified.reference !== reference ||
            !Number.isSafeInteger(verified.amount) ||
            verified.amount < 0 ||
            typeof verified.currency !== "string") {
            throw new AppErrors_1.AppError("Paystack verification data is invalid", 502);
        }
        const verifiedData = toVerifiedPaymentData(verified);
        if (verified.status !== "success") {
            if (["failed", "abandoned"].includes(verified.status)) {
                const result = await transaction_service_1.TransactionService.markFailed(reference, verifiedData);
                return result.transaction;
            }
            return existing;
        }
        const expectedAmountInSubunits = Math.round(existing.expectedAmount * 100);
        if (verified.amount !== expectedAmountInSubunits ||
            verified.currency !== existing.currency) {
            const result = await transaction_service_1.TransactionService.markReview(reference, verifiedData);
            return result.transaction;
        }
        const result = await transaction_service_1.TransactionService.markSuccessful(reference, verifiedData);
        return result.transaction;
    }
    static async sendMerchantNotification(reference) {
        const transaction = await transaction_service_1.TransactionService.claimMerchantNotification(reference);
        if (!transaction)
            return;
        try {
            await sendMerchantReceipt(transaction);
        }
        catch (error) {
            await transaction_service_1.TransactionService.completeMerchantNotification(reference, false);
            throw error;
        }
        await transaction_service_1.TransactionService.completeMerchantNotification(reference, true);
    }
}
exports.PaystackService = PaystackService;
//# sourceMappingURL=paystack.service.js.map