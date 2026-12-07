"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getReceipt = exports.verifyCheckout = exports.initializeCheckout = exports.getCheckoutDetails = exports.sendPaymentLink = exports.updatePaymentLink = exports.createPaymentLink = exports.getPaymentLink = exports.listPaymentLinks = exports.transactionDto = void 0;
const BadRequestError_1 = require("../../common/errors/BadRequestError");
const NotFoundError_1 = require("../../common/errors/NotFoundError");
const UnauthorizedError_1 = require("../../common/errors/UnauthorizedError");
const catchAsync_1 = require("../../common/utils/catchAsync");
const payment_service_1 = require("./payment.service");
const paystack_service_1 = require("./paystack.service");
const requireMerchantId = (req) => {
    if (!req.user)
        throw new UnauthorizedError_1.UnauthorizedError();
    return req.user._id.toString();
};
const getRouteId = (id) => {
    if (!id)
        throw new BadRequestError_1.BadRequestError("Resource ID is required");
    return Array.isArray(id) ? id[0] : id;
};
const paymentLinkDto = (link) => ({
    id: link._id.toString(),
    code: link.code,
    title: link.title,
    expectedAmount: link.expectedAmount,
    currency: link.currency,
    status: link.status,
    createdAt: link.createdAt,
    updatedAt: link.updatedAt,
});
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
exports.transactionDto = transactionDto;
exports.listPaymentLinks = (0, catchAsync_1.catchAsync)(async (req, res) => {
    const data = (await payment_service_1.PaymentService.list(requireMerchantId(req))).map(paymentLinkDto);
    res.status(200).json({ success: true, data });
});
exports.getPaymentLink = (0, catchAsync_1.catchAsync)(async (req, res) => {
    const data = paymentLinkDto(await payment_service_1.PaymentService.get(requireMerchantId(req), getRouteId(req.params.id)));
    res.status(200).json({ success: true, data });
});
exports.createPaymentLink = (0, catchAsync_1.catchAsync)(async (req, res) => {
    const data = paymentLinkDto(await payment_service_1.PaymentService.create(requireMerchantId(req), req.body));
    res.status(201).json({
        success: true,
        data,
        message: "Payment link created successfully",
    });
});
exports.updatePaymentLink = (0, catchAsync_1.catchAsync)(async (req, res) => {
    const data = paymentLinkDto(await payment_service_1.PaymentService.update(requireMerchantId(req), getRouteId(req.params.id), req.body));
    res.status(200).json({
        success: true,
        data,
        message: "Payment link updated successfully",
    });
});
exports.sendPaymentLink = (0, catchAsync_1.catchAsync)(async (req, res) => {
    await payment_service_1.PaymentService.sendPaymentLink(requireMerchantId(req), getRouteId(req.params.id), req.body?.email);
    res.status(200).json({ success: true, message: "Payment link email sent" });
});
exports.getCheckoutDetails = (0, catchAsync_1.catchAsync)(async (req, res) => {
    const data = await payment_service_1.PaymentService.getPublicCheckout(getRouteId(req.params.code));
    res.status(200).json({ success: true, data });
});
exports.initializeCheckout = (0, catchAsync_1.catchAsync)(async (req, res) => {
    const data = await paystack_service_1.PaystackService.initializeCheckout(getRouteId(req.params.code), req.body?.email);
    res.status(200).json({ success: true, data });
});
exports.verifyCheckout = (0, catchAsync_1.catchAsync)(async (req, res) => {
    const transaction = await paystack_service_1.PaystackService.verifyAndProcess(getRouteId(req.params.reference));
    if (transaction.status === "Successful") {
        try {
            await paystack_service_1.PaystackService.sendMerchantNotification(transaction.reference);
        }
        catch (error) {
            console.error("Merchant payment notification is pending retry", error);
        }
    }
    res.status(200).json({ success: true, data: (0, exports.transactionDto)(transaction) });
});
exports.getReceipt = (0, catchAsync_1.catchAsync)(async (req, res) => {
    const reference = getRouteId(req.params.reference);
    const transaction = await paystack_service_1.PaystackService.getReceipt(reference);
    if (transaction.status !== "Successful") {
        throw new NotFoundError_1.NotFoundError("Verified payment receipt not found");
    }
    res.status(200).json({
        success: true,
        data: (0, exports.transactionDto)(transaction),
    });
});
//# sourceMappingURL=payment.controller.js.map