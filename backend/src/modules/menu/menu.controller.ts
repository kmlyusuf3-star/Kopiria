import { NextFunction, Request, Response } from "express";
import { sendSuccess } from "../../utils/apiResponse";
import * as menuService from "./menu.service";

export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    const search = req.query.search ? String(req.query.search) : undefined;
    const categoryId = req.query.categoryId ? String(req.query.categoryId) : undefined;
    const availableOnly = req.query.availableOnly === "true";

    const menus = await menuService.getMenus({
      search,
      categoryId,
      availableOnly,
    });
    return sendSuccess(res, "Daftar menu berhasil diambil", menus);
  } catch (error) {
    next(error);
  }
}

export async function detail(req: Request, res: Response, next: NextFunction) {
  try {
    const menu = await menuService.getMenuById(String(req.params.id));
    return sendSuccess(res, "Detail menu berhasil diambil", menu);
  } catch (error) {
    next(error);
  }
}

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    const menu = await menuService.createMenu(req.body);
    return sendSuccess(res, "Menu baru berhasil ditambahkan", menu, 201);
  } catch (error) {
    next(error);
  }
}

export async function update(req: Request, res: Response, next: NextFunction) {
  try {
    const menu = await menuService.updateMenu(String(req.params.id), req.body);
    return sendSuccess(res, "Perubahan menu berhasil disimpan", menu);
  } catch (error) {
    next(error);
  }
}

export async function toggleAvailability(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const menu = await menuService.toggleMenuAvailability(
      String(req.params.id),
      Boolean(req.body.isAvailable)
    );
    return sendSuccess(res, "Status ketersediaan menu diperbarui", menu);
  } catch (error) {
    next(error);
  }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
  try {
    await menuService.deleteMenu(String(req.params.id));
    return sendSuccess(res, "Menu berhasil dihapus");
  } catch (error) {
    next(error);
  }
}