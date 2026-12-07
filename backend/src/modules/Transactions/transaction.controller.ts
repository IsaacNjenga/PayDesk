import { type Response } from "express";
import { BadRequestError } from "../../common/errors/BadRequestError";
import { UnauthorizedError } from "../../common/errors/UnauthorizedError";
import { catchAsync } from "../../common/utils/catchAsync";
import { type AuthenticatedRequest } from "../../middleware/auth.middleware";
import { TransactionService } from "./transaction.service";

const requireMerchantId = (req: AuthenticatedRequest) => {
  if (!req.user) throw new UnauthorizedError();
  return req.user._id.toString();
};

const getRouteId = (id: string | string[] | undefined) => {
  if (!id) throw new BadRequestError("Transaction ID is required");
  return Array.isArray(id) ? id[0] : id;
};

export const listTransactions = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const data = await TransactionService.list(requireMerchantId(req));
    res.status(200).json({ success: true, data });
  },
);

export const getTransaction = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const data = await TransactionService.get(
      requireMerchantId(req),
      getRouteId(req.params.id),
    );
    res.status(200).json({ success: true, data });
  },
);
