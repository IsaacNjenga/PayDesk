import { Response } from "express";
import { BadRequestError } from "../../common/errors/BadRequestError";
import { catchAsync } from "../../common/utils/catchAsync";
import { UnauthorizedError } from "../../common/errors/UnauthorizedError";
import {
  AuthenticatedRequest,
  AuthenticatedUser,
} from "../../middleware/auth.middleware";
import { createLog } from "../Logs/logs.service";
import { UserService } from "./user.service";
import { UpdateUserDTO } from "./user.types";

const getUserIdParam = (id: string | string[] | undefined): string => {
  if (!id) {
    throw new BadRequestError("User ID is required");
  }

  return Array.isArray(id) ? id[0] : id;
};

const requireAuthenticatedUser = (
  req: AuthenticatedRequest,
): AuthenticatedUser => {
  if (!req.user) throw new UnauthorizedError();
  return req.user;
};

export const fetchUser = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const requester = requireAuthenticatedUser(req);
    const users = await UserService.fetchUsers();

    await createLog({
      type: "user",
      refId: requester._id.toString(),
      action: "fetched",
      title: "Users retrieved",
      description: "User list was fetched",
      refModel: "user",
      actor: requester._id.toString(),
    });

    res.status(200).json({
      success: true,
      data: users,
      message: "Users retrieved successfully",
    });
  },
);

export const fetchUserById = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const requester = requireAuthenticatedUser(req);
    const id = getUserIdParam(req.params.id);

    const user = await UserService.fetchUserById(
      id,
      requester._id.toString(),
      requester.role,
    );

    await createLog({
      type: "user",
      refId: id,
      action: "received",
      title: "User profile retrieved",
      description: `Fetched profile for user ${id}`,
      refModel: "user",
      actor: requester._id.toString(),
    });

    res.status(200).json({
      success: true,
      data: user,
      message: "User retrieved successfully",
    });
  },
);

export const updateUser = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const requester = requireAuthenticatedUser(req);
    const id = getUserIdParam(req.params.id);

    const user = await UserService.updateUser(
      id,
      req.body as UpdateUserDTO,
      requester._id.toString(),
      requester.role,
    );

    await createLog({
      type: "user",
      refId: id,
      action: "updated",
      title: "User updated",
      description: `Updated profile for user ${id}`,
      refModel: "user",
      actor: requester._id.toString(),
    });

    res.status(200).json({
      success: true,
      data: user,
      message: "User updated successfully",
    });
  },
);

export const patchUser = updateUser;

export const deleteUser = catchAsync(
  async (req: AuthenticatedRequest, res: Response) => {
    const requester = requireAuthenticatedUser(req);
    const id = getUserIdParam(req.params.id);

    const user = await UserService.deleteUser(
      id,
      requester._id.toString(),
      requester.role,
    );

    await createLog({
      type: "user",
      refId: id,
      action: "deleted",
      title: "User deleted",
      description: `Deleted user ${id}`,
      refModel: "user",
      actor: requester._id.toString(),
    });

    res.status(200).json({
      success: true,
      data: user,
      message: "User deleted successfully",
    });
  },
);
