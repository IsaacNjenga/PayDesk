import { type Response } from "express";
import { BadRequestError } from "../../common/errors/BadRequestError";
import { UnauthorizedError } from "../../common/errors/UnauthorizedError";
import { catchAsync } from "../../common/utils/catchAsync";
import { type AuthenticatedRequest } from "../../middleware/auth.middleware";
import { PaymentService } from "./payment.service";

const requireMerchantId = (req: AuthenticatedRequest) => {
  if (!req.user) throw new UnauthorizedError();
  return req.user._id.toString();
};

const getRouteId = (id: string | string[] | undefined) => {
  if (!id) throw new BadRequestError("Resource ID is required");
  return Array.isArray(id) ? id[0] : id;
};

export const listPaymentLinks = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const data = await PaymentService.list(requireMerchantId(req));
    res.status(200).json({ success: true, data });
  },
);

export const getPaymentLink = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const data = await PaymentService.get(
      requireMerchantId(req),
      getRouteId(req.params.id),
    );
    res.status(200).json({ success: true, data });
  },
);

export const createPaymentLink = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const data = await PaymentService.create(requireMerchantId(req), req.body);
    res.status(201).json({
      success: true,
      data,
      message: "Payment link created successfully",
    });
  },
);

export const updatePaymentLink = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const data = await PaymentService.update(
      requireMerchantId(req),
      getRouteId(req.params.id),
      req.body,
    );
    res.status(200).json({
      success: true,
      data,
      message: "Payment link updated successfully",
    });
  },
);
