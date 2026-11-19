import { Router } from "express";
import * as authController from "./auth.controller";
import { validateBody } from "../../middlewares/validate.middleware";
import { changePasswordSchema, loginSchema, registerSchema } from "./auth.schema";
import { authMiddleware } from "../../middlewares/auth.middleware";
import { authorizeRoles } from "../../middlewares/role.middleware";
import { authRateLimiter } from "../../middlewares/rateLimit.middleware";

const router = Router();

router.post("/login", authRateLimiter, validateBody(loginSchema), authController.login);
router.post(
  "/register",
  authMiddleware,
  authorizeRoles("ADMIN"),
  validateBody(registerSchema),
  authController.register
);
router.get("/me", authMiddleware, authController.me);
router.patch(
  "/password",
  authMiddleware,
  validateBody(changePasswordSchema),
  authController.changePassword
);

export default router;
