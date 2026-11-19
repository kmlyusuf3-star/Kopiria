import { Router } from "express";
import * as menuController from "./menu.controller";
import { authMiddleware } from "../../middlewares/auth.middleware";
import { validateBody } from "../../middlewares/validate.middleware";
import { createMenuSchema, updateMenuSchema } from "./menu.schema";

const router = Router();

router.use(authMiddleware);
router.get("/", menuController.list);
router.get("/:id", menuController.detail);
router.post("/", validateBody(createMenuSchema), menuController.create);
router.put("/:id", validateBody(updateMenuSchema), menuController.update);
router.patch("/:id/availability", menuController.toggleAvailability);
router.delete("/:id", menuController.remove);

export default router;