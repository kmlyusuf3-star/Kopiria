import { NextFunction, Request, Response } from "express";
import { Role } from "@prisma/client";
import { sendError } from "../utils/apiResponse";

export function authorizeRoles(...allowedRoles: Role[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return sendError(res, "User tidak terautentikasi.", 401);
    }
    if (!allowedRoles.includes(req.user.role)) {
      return sendError(
        res,
        "Anda tidak memiliki izin untuk mengakses fitur ini.",
        403
      );
    }
    next();
  };
}