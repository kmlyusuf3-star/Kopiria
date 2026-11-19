import { NextFunction, Request, Response } from "express";
import { z } from "zod";
import { sendSuccess } from "../../utils/apiResponse";
import * as categoryService from "./category.service";

const categorySchema = z.object({
  name: z.string().min(2, "Nama kategori minimal 2 karakter"),
});

export async function list(_req: Request, res: Response, next: NextFunction) {
  try {
    const data = await categoryService.getAllCategories();
    return sendSuccess(res, "Daftar kategori berhasil diambil", data);
  } catch (error) {
    next(error);
  }
}

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = categorySchema.parse(req.body);
    const data = await categoryService.createCategory(parsed.name);
    return sendSuccess(res, "Kategori berhasil ditambahkan", data, 201);
  } catch (error) {
    next(error);
  }
}

export async function update(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = categorySchema.parse(req.body);
    const data = await categoryService.updateCategory(
      String(req.params.id),
      parsed.name
    );
    return sendSuccess(res, "Kategori berhasil diperbarui", data);
  } catch (error) {
    next(error);
  }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
  try {
    await categoryService.deleteCategory(String(req.params.id));
    return sendSuccess(res, "Kategori berhasil dihapus");
  } catch (error) {
    next(error);
  }
}