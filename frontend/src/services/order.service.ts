import { api } from "./api";
import { CheckoutPaymentMethod, OrderResponse, OrderStatus, OrderType } from "@/types/order.types";

export interface CreateOrderPayload {
  orderType: OrderType;
  customerName?: string | null;
  paymentMethod: CheckoutPaymentMethod;
  cashReceived?: number | null;
  items: {
    menuId: string;
    quantity: number;
    notes?: string;
  }[];
}

export const orderService = {
  async getOrders(status?: OrderStatus): Promise<OrderResponse[]> {
    const res = await api.get("/orders", {
      params: status ? { status } : undefined,
    });
    return res.data.data;
  },

  async getOrderById(id: string): Promise<OrderResponse> {
    const res = await api.get(`/orders/${id}`);
    return res.data.data;
  },

  async createOrder(payload: CreateOrderPayload): Promise<OrderResponse> {
    const res = await api.post("/orders", payload);
    return res.data.data;
  },

  async updateOrderStatus(id: string, status: OrderStatus): Promise<OrderResponse> {
    const res = await api.patch(`/orders/${id}/status`, { status });
    return res.data.data;
  },
};
