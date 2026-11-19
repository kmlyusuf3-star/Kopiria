import { api } from "./api";
import { DashboardSummary } from "@/types/app.types";

export const dashboardService = {
  async getSummary(date: string): Promise<DashboardSummary> {
    const response = await api.get("/dashboard/summary", { params: { date } });
    return response.data.data;
  },
};
