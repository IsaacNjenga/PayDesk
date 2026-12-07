"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TransactionService = void 0;
const mongoose_1 = require("mongoose");
const BadRequestError_1 = require("../../common/errors/BadRequestError");
const NotFoundError_1 = require("../../common/errors/NotFoundError");
const payment_model_1 = require("../Payments/payment.model");
const transaction_model_1 = require("./transaction.model");
const assertMerchantId = (merchantId) => {
    if (!mongoose_1.Types.ObjectId.isValid(merchantId)) {
        throw new BadRequestError_1.BadRequestError("Valid merchant ID is required");
    }
};
const requiredRecord = async (query) => {
    const record = await query;
    if (!record)
        throw new NotFoundError_1.NotFoundError("Transaction not found");
    return record;
};
class TransactionService {
    static async list(merchantId) {
        assertMerchantId(merchantId);
        return transaction_model_1.TransactionModel.find({ merchant: merchantId })
            .sort({ createdAt: -1 })
            .lean();
    }
    static async get(merchantId, transactionId) {
        assertMerchantId(merchantId);
        if (!mongoose_1.Types.ObjectId.isValid(transactionId)) {
            throw new BadRequestError_1.BadRequestError("Valid transaction ID is required");
        }
        return requiredRecord(transaction_model_1.TransactionModel.findOne({
            _id: transactionId,
            merchant: merchantId,
        }).lean());
    }
    static async getByReference(reference) {
        return requiredRecord(transaction_model_1.TransactionModel.findOne({ reference }).lean());
    }
    static async markInitializationFailed(reference) {
        await transaction_model_1.TransactionModel.updateOne({ reference, status: "Pending" }, { $set: { status: "Failed" } });
    }
    static async createPending(input) {
        assertMerchantId(input.merchantId);
        if (!mongoose_1.Types.ObjectId.isValid(input.paymentLinkId)) {
            throw new BadRequestError_1.BadRequestError("Valid payment link ID is required");
        }
        if (!input.description.trim() ||
            !input.reference.trim() ||
            !Number.isFinite(input.expectedAmount) ||
            input.expectedAmount < 1 ||
            !Number.isSafeInteger(input.expectedAmount * 100)) {
            throw new BadRequestError_1.BadRequestError("Valid transaction details are required");
        }
        const paymentLink = await payment_model_1.PaymentLinkModel.findOne({
            _id: input.paymentLinkId,
            merchant: input.merchantId,
            status: "Active",
        }).select("_id");
        if (!paymentLink)
            throw new NotFoundError_1.NotFoundError("Active payment link not found");
        const transaction = await transaction_model_1.TransactionModel.create({
            merchant: input.merchantId,
            paymentLink: input.paymentLinkId,
            description: input.description.trim(),
            reference: input.reference.trim(),
            expectedAmount: input.expectedAmount,
            currency: input.currency,
            status: "Pending",
        });
        return transaction.toObject();
    }
    static async markFailed(reference, data) {
        const updated = await transaction_model_1.TransactionModel.findOneAndUpdate({ reference, status: "Pending" }, {
            $set: {
                actualAmount: data.actualAmount,
                actualCurrency: data.actualCurrency,
                paymentMethod: data.paymentMethod,
                fee: data.fee,
                receiptNumber: data.receiptNumber,
                dateOfPayment: data.dateOfPayment,
                status: "Failed",
            },
        }, { new: true }).lean();
        if (updated)
            return { transaction: updated, newlyProcessed: true };
        return {
            transaction: await this.getByReference(reference),
            newlyProcessed: false,
        };
    }
    static async markReview(reference, data) {
        const updated = await transaction_model_1.TransactionModel.findOneAndUpdate({ reference, status: "Pending" }, {
            $set: {
                actualAmount: data.actualAmount,
                actualCurrency: data.actualCurrency,
                paymentMethod: data.paymentMethod,
                fee: data.fee,
                receiptNumber: data.receiptNumber,
                dateOfPayment: data.dateOfPayment,
                status: "Review",
            },
        }, { new: true }).lean();
        if (updated)
            return { transaction: updated, newlyProcessed: true };
        return {
            transaction: await this.getByReference(reference),
            newlyProcessed: false,
        };
    }
    static async markSuccessful(reference, data) {
        const updated = await transaction_model_1.TransactionModel.findOneAndUpdate({ reference, status: "Pending" }, {
            $set: {
                actualAmount: data.actualAmount,
                actualCurrency: data.actualCurrency,
                paymentMethod: data.paymentMethod,
                fee: data.fee,
                receiptNumber: data.receiptNumber,
                dateOfPayment: data.dateOfPayment ?? new Date(),
                status: "Successful",
            },
        }, { new: true }).lean();
        if (updated) {
            await payment_model_1.PaymentLinkModel.updateOne({ _id: updated.paymentLink, merchant: updated.merchant }, { $set: { status: "Paid" } });
            return { transaction: updated, newlyProcessed: true };
        }
        return {
            transaction: await this.getByReference(reference),
            newlyProcessed: false,
        };
    }
    static async claimMerchantNotification(reference) {
        const staleClaimBefore = new Date(Date.now() - 2 * 60 * 1000);
        return transaction_model_1.TransactionModel.findOneAndUpdate({
            reference,
            status: "Successful",
            $or: [
                { merchantNotificationStatus: "Pending" },
                {
                    merchantNotificationStatus: "Sending",
                    merchantNotificationAttemptedAt: { $lt: staleClaimBefore },
                },
            ],
        }, {
            $set: {
                merchantNotificationStatus: "Sending",
                merchantNotificationAttemptedAt: new Date(),
            },
        }, { new: true }).lean();
    }
    static async completeMerchantNotification(reference, sent) {
        await transaction_model_1.TransactionModel.updateOne({ reference, merchantNotificationStatus: "Sending" }, {
            $set: {
                merchantNotificationStatus: sent ? "Sent" : "Pending",
                merchantNotifiedAt: sent ? new Date() : null,
            },
        });
    }
}
exports.TransactionService = TransactionService;
//# sourceMappingURL=transaction.service.js.map