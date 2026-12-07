import { type Request, type Response } from "express";
import { BadRequestError } from "../../common/errors/BadRequestError";
import { NotFoundError } from "../../common/errors/NotFoundError";
import { UnauthorizedError } from "../../common/errors/UnauthorizedError";
import { catchAsync } from "../../common/utils/catchAsync";
import { type AuthenticatedRequest } from "../../middleware/auth.middleware";
import { PaymentService } from "./payment.service";
import { PaystackService } from "./paystack.service";
import type { PaymentLinkRecord } from "./payment.model";
import type { TransactionRecord } from "../Transactions/transaction.model";

const requireMerchantId = (req: AuthenticatedRequest) => {
  if (!req.user) throw new UnauthorizedError();
  return req.user._id.toString();
};

const getRouteId = (id: string | string[] | undefined) => {
  if (!id) throw new BadRequestError("Resource ID is required");
  return Array.isArray(id) ? id[0] : id;
};

const paymentLinkDto = (link: PaymentLinkRecord) => ({
  id: link._id.toString(),
  code: link.code,
  title: link.title,
  expectedAmount: link.expectedAmount,
  currency: link.currency,
  status: link.status,
  createdAt: link.createdAt,
  updatedAt: link.updatedAt,
});

export const transactionDto = (transaction: TransactionRecord) => ({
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

export const listPaymentLinks = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const data = (await PaymentService.list(requireMerchantId(req))).map(
      paymentLinkDto,
    );
    res.status(200).json({ success: true, data });
  },
);

export const getPaymentLink = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const data = paymentLinkDto(
      await PaymentService.get(
        requireMerchantId(req),
        getRouteId(req.params.id),
      ),
    );
    res.status(200).json({ success: true, data });
  },
);

export const createPaymentLink = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const data = paymentLinkDto(
      await PaymentService.create(requireMerchantId(req), req.body),
    );
    res.status(201).json({
      success: true,
      data,
      message: "Payment link created successfully",
    });
  },
);

export const updatePaymentLink = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const data = paymentLinkDto(
      await PaymentService.update(
        requireMerchantId(req),
        getRouteId(req.params.id),
        req.body,
      ),
    );
    res.status(200).json({
      success: true,
      data,
      message: "Payment link updated successfully",
    });
  },
);

export const sendPaymentLink = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    await PaymentService.sendPaymentLink(
      requireMerchantId(req),
      getRouteId(req.params.id),
      req.body?.email,
    );
    res.status(200).json({ success: true, message: "Payment link email sent" });
  },
);

export const getCheckoutDetails = catchAsync(
  async (req: Request, res: Response) => {
    const data = await PaymentService.getPublicCheckout(
      getRouteId(req.params.code),
    );
    res.status(200).json({ success: true, data });
  },
);

export const initializeCheckout = catchAsync(
  async (req: Request, res: Response) => {
    const data = await PaystackService.initializeCheckout(
      getRouteId(req.params.code),
      req.body?.email,
    );
    res.status(200).json({ success: true, data });
  },
);

export const verifyCheckout = catchAsync(
  async (req: Request, res: Response) => {
    const transaction = await PaystackService.verifyAndProcess(
      getRouteId(req.params.reference),
    );
    if (transaction.status === "Successful") {
      try {
        await PaystackService.sendMerchantNotification(transaction.reference);
      } catch (error) {
        console.error("Merchant payment notification is pending retry", error);
      }
    }
    res.status(200).json({ success: true, data: transactionDto(transaction) });
  },
);

export const getReceipt = catchAsync(
  async (req: Request, res: Response) => {
    const reference = getRouteId(req.params.reference);
    const transaction = await PaystackService.getReceipt(reference);
    if (transaction.status !== "Successful") {
      throw new NotFoundError("Verified payment receipt not found");
    }
    res.status(200).json({
      success: true,
      data: transactionDto(transaction),
    });
  },
);
