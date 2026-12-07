"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getTransaction = exports.listTransactions = void 0;
const BadRequestError_1 = require("../../common/errors/BadRequestError");
const UnauthorizedError_1 = require("../../common/errors/UnauthorizedError");
const catchAsync_1 = require("../../common/utils/catchAsync");
const transaction_service_1 = require("./transaction.service");
const requireMerchantId = (req) => {
    if (!req.user)
        throw new UnauthorizedError_1.UnauthorizedError();
    return req.user._id.toString();
};
const transactionDto = (transaction) => ({
    id: transaction._id.toString(),
    paymentLinkId: transaction.paymentLink.toString(),
    description: transaction.description,
    reference: transaction.reference,
    expectedAmount: transaction.expectedAmount,
    actualAmount: transaction.actualAmount,
    currency: transaction.currency,
    actualCurrency: transaction.actualCurrency,
    status: transaction.status,
    paymentMethod: transaction.paymentMethod,
    fee: transaction.fee,
    receiptNumber: transaction.receiptNumber,
    dateOfPayment: transaction.dateOfPayment,
    createdAt: transaction.createdAt,
});
exports.listTransactions = (0, catchAsync_1.catchAsync)(async (req, res) => {
    const data = (await transaction_service_1.TransactionService.list(requireMerchantId(req))).map(transactionDto);
    res.status(200).json({ success: true, data });
});
exports.getTransaction = (0, catchAsync_1.catchAsync)(async (req, res) => {
    const rawId = req.params.id;
    const transactionId = Array.isArray(rawId) ? rawId[0] : rawId;
    if (!transactionId) {
        throw new BadRequestError_1.BadRequestError("Transaction ID is required");
    }
    const transaction = await transaction_service_1.TransactionService.get(requireMerchantId(req), transactionId);
    res.status(200).json({ success: true, data: transactionDto(transaction) });
});
//# sourceMappingURL=transaction.controller.js.map