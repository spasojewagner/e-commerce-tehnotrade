import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { COOKIE_NAME, jwtSecret } from "../config/auth";

export interface AuthRequest extends Request {
  user?: { id: string; role: string };
}

/** Who is asking, from the Authorization header or the httpOnly cookie. Nobody when the token is missing, expired or forged. */
function readUser(req: AuthRequest): AuthRequest['user'] {
  const header = req.headers.authorization;
  const token = header?.startsWith('Bearer ') ? header.substring(7) : req.cookies?.[COOKIE_NAME];
  if (!token) return undefined;
  try {
    const { id, role } = jwt.verify(token, jwtSecret()) as { id: string; role: string };
    return { id, role };
  } catch {
    return undefined;
  }
}

/** For routes that need an account. */
export const protectRoute = (req: AuthRequest, res: Response, next: NextFunction): void => {
  req.user = readUser(req);
  if (req.user) next();
  else res.status(401).json({ error: 'Prijavi se da bi nastavio.' });
};

/** For routes that also answer guests. */
export const recognizeUser = (req: AuthRequest, _res: Response, next: NextFunction): void => {
  req.user = readUser(req);
  next();
};
