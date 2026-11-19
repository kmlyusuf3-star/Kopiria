import type { OrderResponse, PaymentMethod, PaymentStatus } from "./order.types";

export interface CafeSettings {
  id: string;
  cafeName: string;
  phone: string;
  address: string;
  receiptFooter: string;
  currency: string;
  logoUrl: string | null;
  taxEnabled: boolean;
  taxPercentage: number;
  serviceCharge: number;
  paperWidth: "58mm" | "80mm";
  autoPrintReceipt: boolean;
  printerName: string;
  qrisEnabled: boolean;
  cashEnabled: boolean;
  cashDrawerBalance: number;
  updatedAt: string;
}

export type CafeSettingsPatch = Partial<Omit<CafeSettings, "id" | "cashDrawerBalance" | "updatedAt" | "cafeName" | "phone" | "address" | "receiptFooter" | "logoUrl">>;

export interface DashboardSummary {
  date: string;
  revenue: number;
  totalTransactions: number;
  completedOrders: number;
  inProgressOrders: number;
  cashDrawerBalance: number;
  activeOrders: OrderResponse[];
  topProducts: Array<{ menuId: string; name: string; quantity: number; revenue: number }>;
}

export interface ReportSummary {
  from: string;
  to: string;
  totalRevenue: number;
  transactionCount: number;
  averageTransaction: number;
  paymentMethods: Record<PaymentMethod, { count: number; amount: number }>;
  dailySales: Array<{ date: string; revenue: number; transactions: number }>;
  topProducts: Array<{ menuId: string; name: string; quantity: number; revenue: number }>;
}

export interface TransactionRecord {
  id: string;
  transactionCode: string;
  orderId: string;
  paymentMethod: PaymentMethod;
  amountPaid: number;
  cashReceived: number | null;
  changeAmount: number | null;
  status: PaymentStatus;
  paidAt: string | null;
  refundedAt: string | null;
  refundReason: string | null;
  createdAt: string;
  order: OrderResponse;
}

export interface TransactionList {
  items: TransactionRecord[];
  total: number;
  page: number;
  pageSize: number;
}
