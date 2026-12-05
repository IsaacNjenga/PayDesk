import jwt from "jsonwebtoken";
import { env } from "../config/env";

export const generateTokens = (
  userId: string,
): { accessToken: string; refreshToken: string } => {
  const accessToken = jwt.sign({ userId, tokenType: "access" }, env.JWT_SECRET, {
    expiresIn: "15m",
  });
  const refreshToken = jwt.sign(
    { userId, tokenType: "refresh" },
    env.JWT_SECRET,
    {
      expiresIn: "30d",
    },
  );
  return {
    accessToken,
    refreshToken,
  };
};