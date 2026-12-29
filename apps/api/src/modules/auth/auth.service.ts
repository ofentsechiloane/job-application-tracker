import type { User } from "@prisma/client";
import jwt from "jsonwebtoken";
import { env } from "../../config/env.js";

export function issueTokens(user: User) {
  return {
    accessToken: jwt.sign({ sub: user.id, role: user.role }, env.JWT_ACCESS_SECRET, { expiresIn: "15m" }),
    refreshToken: jwt.sign({ sub: user.id }, env.JWT_REFRESH_SECRET, { expiresIn: "7d" }),
  };
}
