"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PaymentLinkModel = void 0;
const mongoose_1 = __importDefault(require("mongoose"));
const PaymentLinkSchema = new mongoose_1.default.Schema({
    merchant: {
        type: mongoose_1.default.Schema.Types.ObjectId,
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
}, { collection: "payment_links", timestamps: true });
PaymentLinkSchema.index({ merchant: 1, createdAt: -1 });
exports.PaymentLinkModel = mongoose_1.default.model("PaymentLink", PaymentLinkSchema);
//# sourceMappingURL=payment.model.js.map