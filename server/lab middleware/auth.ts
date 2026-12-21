import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

interface JwtPayload {
  uid: string;
  role: string;
}

// SECURITY: JWT_SECRET is required
function validateJwtSecret(): boolean {
  if (!process.env.JWT_SECRET) {
    console.error('[auth] JWT_SECRET environment variable is not set');
    return false;
  }
  
  const weakSecrets = ['secret', 'password', '123456', 'admin', 'changeme', 'default'];
  if (weakSecrets.includes(process.env.JWT_SECRET.toLowerCase())) {
    console.error('[auth] JWT_SECRET is too weak. Use a strong random secret.');
    return false;
  }
  
  return true;
}

export default function authMiddleware(requiredRole?: string | string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!validateJwtSecret()) {
      return res.status(500).json({ message: "Server configuration error" });
    }
    
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith("Bearer ")) return res.status(401).json({ message: "Missing token" });
    const token = authHeader.slice(7);
    try {
      const payload = jwt.verify(token, process.env.JWT_SECRET!) as JwtPayload;
      if (requiredRole) {
        if (Array.isArray(requiredRole)) {
          if (!requiredRole.includes(payload.role)) {
            return res.status(403).json({ message: "Forbidden" });
          }
        } else if (payload.role !== requiredRole) {
          return res.status(403).json({ message: "Forbidden" });
        }
      }
      (req as any).user = payload;
      next();
    } catch (err) {
      return res.status(401).json({ message: "Invalid or expired token" });
    }
  };
}
