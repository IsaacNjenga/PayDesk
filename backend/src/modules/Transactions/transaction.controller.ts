import { type Response } from "express";
import { BadRequestError } from "../../common/errors/BadRequestError";
import { UnauthorizedError } from "../../common/errors/UnauthorizedError";
import { catchAsync } from "../../common/utils/catchAsync";
import { type AuthenticatedRequest } from "../../middleware/auth.middleware";
import { TransactionService } from "./transaction.service";
import type { TransactionRecord } from "./transaction.model";

const requireMerchantId = (req: AuthenticatedRequest) => {
  if (!req.user) throw new UnauthorizedError();
  return req.user._id.toString();
};

const transactionDto = (transaction: TransactionRecord) => ({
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

export const listTransactions = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const data = (await TransactionService.list(requireMerchantId(req))).map(
      transactionDto,
    );
    res.status(200).json({ success: true, data });
  },
);

export const getTransaction = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const rawId = req.params.id;
    const transactionId = Array.isArray(rawId) ? rawId[0] : rawId;
    if (!transactionId) {
      throw new BadRequestError("Transaction ID is required");
    }

    const transaction = await TransactionService.get(
      requireMerchantId(req),
      transactionId,
    );
    res.status(200).json({ success: true, data: transactionDto(transaction) });
  },
);
