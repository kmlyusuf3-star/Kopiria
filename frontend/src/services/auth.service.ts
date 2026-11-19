import { api } from "./api";
import { LoginFormValues } from "@/schemas/auth.schema";
import { LoginResponse, User } from "@/types/auth.types";

export const authService = {
  async login(payload: LoginFormValues): Promise<LoginResponse> {
    const res = await api.post("/auth/login", payload);
    return res.data.data;
  },

  async getMe(): Promise<User> {
    const res = await api.get("/auth/me");
    return res.data.data;
  },

  async changePassword(payload: {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
  }): Promise<void> {
    await api.patch("/auth/password", payload);
  },
};
