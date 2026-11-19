export type OrderType = "DINE_IN" | "TAKE_AWAY";
export type OrderStatus = "ON_PROCESS" | "DONE" | "CANCELLED";
export type CheckoutPaymentMethod = "CASH" | "QRIS";
export type PaymentMethod = CheckoutPaymentMethod | "DEBIT";
export type PaymentStatus = "PENDING" | "PAID" | "FAILED" | "REFUNDED";

export interface CartItem {
  menuId: string;
  name: string;
  price: number;
  quantity: number;
  notes: string;
}

export interface OrderItemResponse {
  id: string;
  menuId: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  notes?: string | null;
  menu: {
    id: string;
    name: string;
    price: number;
  };
}

export interface OrderResponse {
  id: string;
  orderNumber: string;
  orderType: OrderType;
  tableNumber?: string | null;
  customerName?: string | null;
  status: OrderStatus;
  subtotal: number;
  serviceChargeAmount: number;
  taxRate: number;
  taxAmount: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  cashReceived?: number | null;
  changeAmount?: number | null;
  createdAt: string;
  cashier: {
    id: string;
    name: string;
  };
  items: OrderItemResponse[];
}
