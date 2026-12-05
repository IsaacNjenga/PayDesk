import { assertAuditReadOnly, isReadMethod } from "./access-policy";
import jwt, { type JwtPayload } from "jsonwebtoken";
import { type Request, type Response, type NextFunction } from "express";
import { Types } from "mongoose";
import { env } from "../config/env";
import { UnauthorizedError } from "../common/errors/UnauthorizedError";
import { catchAsync } from "../common/utils/catchAsync";
import { UserModel } from "../modules/Users/user.model";

export interface AuthenticatedUser {
  _id: Types.ObjectId;
  role: string;
  email: string;
  firstname: string;
  lastname: string;
  businessName: string;
  avatar?: string | null;
  isActivated: boolean;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
}

export async function authenticateRequest(
  req: AuthenticatedRequest,
): Promise<void> {
  if (req.user) return;
  const token = req.header("Authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) throw new UnauthorizedError("No access token provided");

  let decoded: JwtPayload;
  try {
    const verified = jwt.verify(token, env.JWT_SECRET);
    if (typeof verified === "string") {
      throw new Error("Invalid token payload");
    }
    decoded = verified;
  } catch {
    throw new UnauthorizedError("Invalid or expired access token");
  }

  if (
    typeof decoded.userId !== "string" ||
    (decoded.tokenType !== undefined && decoded.tokenType !== "access")
  ) {
    throw new UnauthorizedError("Invalid access token");
  }

  const user = await UserModel.findById(decoded.userId).select(
    "-password -refreshToken",
  );
  if (!user || !user.isActivated) {
    throw new UnauthorizedError("Account is unavailable");
  }
  req.user = user;
}
export const protectRoute = catchAsync(
  async (req: AuthenticatedRequest, _res: Response, next: NextFunction) => {
    await authenticateRequest(req);
    if (!req.user) throw new UnauthorizedError();
    assertAuditReadOnly(req.user.role, req.method);
    next();
  },
);
// Cover authenticated writes even on routes that do not use protectRoute.
export const restrictAuditWrites = catchAsync(
  async (req: AuthenticatedRequest, _res: Response, next: NextFunction) => {
    const publicAuthRoutes = new Set([
      "/api/auth/sign-in",
      "/api/auth/sign-up",
      "/api/auth/refresh-token",
    ]);
    if (
      !isReadMethod(req.method) &&
      !publicAuthRoutes.has(req.path) &&
      req.header("Authorization")
    ) {
      await authenticateRequest(req);
      if (!req.user) throw new UnauthorizedError();
      assertAuditReadOnly(req.user.role, req.method);
    }
    next();
  },
);
