import { NextFunction, Request, Response } from "express";
import { OrderStatus } from "@prisma/client";
import { sendSuccess } from "../../utils/apiResponse";
import * as orderService from "./order.service";

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    const order = await orderService.createOrder(req.body, req.user!.userId);
    return sendSuccess(res, "Pesanan berhasil dibuat", order, 201);
  } catch (error) {
    next(error);
  }
}

export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    const statusParam = req.query.status as OrderStatus | undefined;
    const orders = await orderService.getOrders(statusParam);
    return sendSuccess(res, "Daftar pesanan berhasil diambil", orders);
  } catch (error) {
    next(error);
  }
}

export async function detail(req: Request, res: Response, next: NextFunction) {
  try {
    const order = await orderService.getOrderById(String(req.params.id));
    return sendSuccess(res, "Detail pesanan berhasil diambil", order);
  } catch (error) {
    next(error);
  }
}

export async function updateStatus(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const order = await orderService.updateOrderStatus(
      String(req.params.id),
      req.body.status
    );
    return sendSuccess(res, "Status pesanan berhasil diperbarui", order);
  } catch (error) {
    next(error);
  }
}