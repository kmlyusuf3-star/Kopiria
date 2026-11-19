import { Router } from "express";
import * as orderController from "./order.controller";
import { authMiddleware } from "../../middlewares/auth.middleware";
import { validateBody } from "../../middlewares/validate.middleware";
import { createOrderSchema, updateOrderStatusSchema } from "./order.schema";

const router = Router();

router.use(authMiddleware);
router.get("/", orderController.list);
router.get("/:id", orderController.detail);
router.post("/", validateBody(createOrderSchema), orderController.create);
router.patch(
  "/:id/status",
  validateBody(updateOrderStatusSchema),
  orderController.updateStatus
);

export default router;