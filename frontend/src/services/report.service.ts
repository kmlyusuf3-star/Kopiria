import { api } from "./api";
import { ReportSummary } from "@/types/app.types";

export const reportService = {
  async getSummary(from: string, to: string): Promise<ReportSummary> {
    const response = await api.get("/reports/summary", { params: { from, to } });
    return response.data.data;
  },
};
