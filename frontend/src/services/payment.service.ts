import { api } from "./api";
import type { OrderResponse } from "@/types/order.types";

export interface SnapCheckout {
  snapToken: string;
  clientKey: string;
  isProduction: boolean;
}

export interface SnapCallbacks {
  onSuccess?: () => void;
  onPending?: () => void;
  onError?: () => void;
  onClose?: () => void;
}

let snapScriptPromise: Promise<void> | null = null;

async function loadSnapScript(clientKey: string, isProduction: boolean) {
  if (window.snap) return;
  if (!snapScriptPromise) {
    snapScriptPromise = new Promise<void>((resolve, reject) => {
      const script = document.createElement("script");
      script.src = isProduction
        ? "https://app.midtrans.com/snap/snap.js"
        : "https://app.sandbox.midtrans.com/snap/snap.js";
      script.setAttribute("data-client-key", clientKey);
      script.onload = () => window.snap ? resolve() : reject(new Error("Snap tidak siap."));
      script.onerror = () => reject(new Error("Snap gagal dimuat."));
      document.head.appendChild(script);
    }).catch((error: unknown) => {
      snapScriptPromise = null;
      throw error;
    });
  }
  await snapScriptPromise;
}

export const paymentService = {
  async createSnapCheckout(orderId: string): Promise<SnapCheckout> {
    const response = await api.post(`/payments/orders/${orderId}/snap-token`);
    return response.data.data;
  },

  async syncOrderStatus(orderId: string): Promise<OrderResponse> {
    const response = await api.get(`/payments/orders/${orderId}/status`);
    return response.data.data;
  },

  async cancelQrisOrder(orderId: string): Promise<OrderResponse> {
    const response = await api.post(`/payments/orders/${orderId}/cancel`);
    return response.data.data;
  },

  async openSnap(checkout: SnapCheckout, callbacks: SnapCallbacks = {}) {
    await loadSnapScript(checkout.clientKey, checkout.isProduction);
    if (!window.snap) throw new Error("Snap tidak tersedia.");
    window.snap.pay(checkout.snapToken, { ...callbacks, language: "id" });
  },
};
