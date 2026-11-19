import { NextFunction, Request, Response } from "express";
import { sendSuccess } from "../../utils/apiResponse";
import * as userService from "./user.service";

export async function listUsers(_req: Request, res: Response, next: NextFunction) {
  try {
    const users = await userService.getAllUsers();
    return sendSuccess(res, "Daftar pengguna berhasil diambil", users);
  } catch (error) {
    next(error);
  }
}

export async function toggleStatus(req: Request, res: Response, next: NextFunction) {
  try {
    const user = await userService.updateUserStatus(
      String(req.params.id),
      Boolean(req.body.isActive)
    );
    return sendSuccess(res, "Status pengguna diperbarui", user);
  } catch (error) {
    next(error);
  }
}