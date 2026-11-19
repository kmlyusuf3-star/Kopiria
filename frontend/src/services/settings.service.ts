import { api } from "./api";
import { CafeSettings, CafeSettingsPatch } from "@/types/app.types";

export const settingsService = {
  async getSettings(): Promise<CafeSettings> {
    const response = await api.get("/settings");
    return response.data.data;
  },

  async updateSettings(patch: CafeSettingsPatch): Promise<CafeSettings> {
    const response = await api.patch("/settings", patch);
    return response.data.data;
  },
};
