import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

export type JwtPayload = {
  sub: string;
  role: string;
};

export function hashPassword(password: string) {
  return bcrypt.hash(password, 10);
}

export function verifyPassword(password: string, passwordHash: string) {
  return bcrypt.compare(password, passwordHash);
}

export function signAccessToken(payload: JwtPayload) {
  const secret = process.env.JWT_SECRET ?? "dev-secret-change-me";
  return jwt.sign(payload, secret, { expiresIn: "12h" });
}

export function verifyAccessToken(token: string) {
  const secret = process.env.JWT_SECRET ?? "dev-secret-change-me";
  return jwt.verify(token, secret) as JwtPayload;
}

