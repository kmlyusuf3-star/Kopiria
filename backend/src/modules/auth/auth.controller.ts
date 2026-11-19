import { NextFunction, Request, Response } from "express";
import { sendSuccess } from "../../utils/apiResponse";
import * as authService from "./auth.service";

export async function login(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await authService.loginUser(req.body);
    return sendSuccess(res, "Login berhasil", result);
  } catch (error) {
    next(error);
  }
}

export async function register(req: Request, res: Response, next: NextFunction) {
  try {
    const user = await authService.registerUser(req.body);
    return sendSuccess(res, "Registrasi akun berhasil", user, 201);
  } catch (error) {
    next(error);
  }
}

export async function me(req: Request, res: Response, next: NextFunction) {
  try {
    const user = await authService.getCurrentUser(req.user!.userId);
    return sendSuccess(res, "Data profil aktif", user);
  } catch (error) {
    next(error);
  }
}

export async function changePassword(req: Request, res: Response, next: NextFunction) {
  try {
    await authService.changeOwnPassword(req.user!.userId, req.body);
    return sendSuccess(res, "Password berhasil diperbarui", { changed: true });
  } catch (error) {
    next(error);
  }
}
