"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TransactionModel = void 0;
const mongoose_1 = __importDefault(require("mongoose"));
const TransactionSchema = new mongoose_1.default.Schema({
    merchant: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
    paymentLink: {
        type: mongoose_1.default.Schema.Types.ObjectId,
        ref: "PaymentLink",
        required: true,
    },
    description: { type: String, trim: true, required: true },
    reference: { type: String, trim: true, required: true },
    expectedAmount: { type: Number, required: true, min: 1 },
    actualAmount: { type: Number, min: 0, default: null },
    currency: { type: String, enum: ["KES"], required: true },
    actualCurrency: { type: String, default: null },
    status: {
        type: String,
        enum: ["Pending", "Successful", "Failed", "Review", "Refunded"],
        default: "Pending",
        required: true,
    },
    paymentMethod: { type: String, trim: true, default: null },
    fee: { type: Number, min: 0, default: null },
    receiptNumber: { type: String, trim: true, default: null },
    dateOfPayment: { type: Date, default: null },
    merchantNotificationStatus: {
        type: String,
        enum: ["Pending", "Sending", "Sent"],
        default: "Pending",
        required: true,
    },
    merchantNotificationAttemptedAt: { type: Date, default: null },
    merchantNotifiedAt: { type: Date, default: null },
}, { collection: "transactions", timestamps: true });
TransactionSchema.index({ reference: 1 }, { unique: true });
TransactionSchema.index({ merchant: 1, createdAt: -1 });
exports.TransactionModel = mongoose_1.default.model("Transaction", TransactionSchema);
//# sourceMappingURL=transaction.model.js.map