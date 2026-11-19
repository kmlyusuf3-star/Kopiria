import { api } from "./api";
import type { TransactionList } from "@/types/app.types";
import type { OrderStatus } from "@/types/order.types";

export interface TransactionFilters {
  page: number;
  search: string;
  status: "ALL" | OrderStatus;
  date?: string;
}

export const transactionService = {
  async getTransactions(filters: TransactionFilters): Promise<TransactionList> {
    const response = await api.get("/transactions", { params: filters });
    return response.data.data;
  },
};
