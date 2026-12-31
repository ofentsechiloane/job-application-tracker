import type { User } from "@prisma/client";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { env } from "../../config/env.js";
import { prisma } from "../../lib/prisma.js";
import { HttpError } from "../../middleware/errorHandler.js";
import type { LoginInput, RegisterInput } from "./auth.schemas.js";

export function issueTokens(user: User) {
  return {
    accessToken: jwt.sign({ sub: user.id, role: user.role }, env.JWT_ACCESS_SECRET, { expiresIn: "15m" }),
    refreshToken: jwt.sign({ sub: user.id }, env.JWT_REFRESH_SECRET, { expiresIn: "7d" }),
  };
}

export async function register({ email, password }: RegisterInput) {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw new HttpError(409, "Email already registered");

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await prisma.user.create({ data: { email, passwordHash } });
  return issueTokens(user);
}

export async function login({ email, password }: LoginInput) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new HttpError(401, "Invalid email or password");
  }
  return issueTokens(user);
}

export async function refresh(refreshToken: string) {
  let userId: string;
  try {
    const payload = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET) as jwt.JwtPayload;
    userId = payload.sub!;
  } catch {
    throw new HttpError(401, "Invalid refresh token");
  }

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new HttpError(401, "Invalid refresh token");
  return issueTokens(user);
}
