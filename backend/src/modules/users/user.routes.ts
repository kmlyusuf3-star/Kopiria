import { Router } from "express";
import * as userController from "./user.controller";
import { authMiddleware } from "../../middlewares/auth.middleware";
import { authorizeRoles } from "../../middlewares/role.middleware";

const router = Router();

router.use(authMiddleware);
router.get("/", authorizeRoles("ADMIN"), userController.listUsers);
router.patch("/:id/status", authorizeRoles("ADMIN"), userController.toggleStatus);

export default router;