import type { NextFunction, Request, Response } from "express";
import { verifyAccessToken } from "./auth.js";
import { prisma } from "./prisma.js";

export type AuthenticatedRequest = Request & {
  auth?: {
    userId: number;
    roleName: string;
  };
};

export async function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const header = req.header("authorization") ?? "";
  const match = header.match(/^Bearer\s+(.+)$/i);
  if (!match) return res.status(401).json({ error: "UNAUTHORIZED" });

  try {
    const payload = verifyAccessToken(match[1]);
    const userId = Number(payload.sub);
    if (!Number.isFinite(userId)) return res.status(401).json({ error: "UNAUTHORIZED" });
    const user = await prisma.user.findUnique({ where: { id: userId }, include: { role: true } });
    if (!user || user.status !== "ACTIVE") return res.status(401).json({ error: "UNAUTHORIZED" });
    req.auth = { userId: user.id, roleName: user.role.name };
    return next();
  } catch {
    return res.status(401).json({ error: "UNAUTHORIZED" });
  }
}

export function requireRole(roles: string[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const roleName = req.auth?.roleName;
    if (!roleName) return res.status(401).json({ error: "UNAUTHORIZED" });
    if (!roles.includes(roleName)) return res.status(403).json({ error: "FORBIDDEN" });
    return next();
  };
}

