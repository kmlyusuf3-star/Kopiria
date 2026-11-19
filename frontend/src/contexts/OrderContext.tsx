import React, { createContext, useEffect, useState } from "react";
import { CartItem, CheckoutPaymentMethod, OrderResponse, OrderType } from "@/types/order.types";
import { MenuItem } from "@/types/menu.types";
import { settingsService } from "@/services/settings.service";
import { useAuth } from "@/hooks/useAuth";
import type { CafeSettings } from "@/types/app.types";

interface OrderContextType {
  isOrderModalOpen: boolean;
  openOrderModal: () => void;
  closeOrderModal: () => void;
  cart: CartItem[];
  addToCart: (menu: MenuItem) => void;
  updateQuantity: (menuId: string, delta: number) => void;
  updateNotes: (menuId: string, notes: string) => void;
  removeFromCart: (menuId: string) => void;
  clearCart: () => void;
  orderType: OrderType;
  setOrderType: (type: OrderType) => void;
  paymentMethod: CheckoutPaymentMethod;
  cafeSettings: CafeSettings | null;
  paymentAvailability: Record<CheckoutPaymentMethod, boolean>;
  setPaymentMethod: (method: CheckoutPaymentMethod) => void;
  cashReceived: number;
  setCashReceived: (amount: number) => void;
  subtotal: number;
  serviceChargeRate: number;
  serviceChargeAmount: number;
  taxRate: number;
  taxAmount: number;
  totalAmount: number;
  changeAmount: number;
  receiptOrder: OrderResponse | null;
  triggerPrintReceipt: (order: OrderResponse, force?: boolean) => void;
  refreshTrigger: number;
  notifyOrderCreated: () => void;
}

export const OrderContext = createContext<OrderContextType | undefined>(undefined);

export function OrderProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [isOrderModalOpen, setIsOrderModalOpen] = useState(false);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [orderType, setOrderType] = useState<OrderType>("DINE_IN");
  const [paymentMethod, setPaymentMethod] = useState<CheckoutPaymentMethod>("CASH");
  const [cafeSettings, setCafeSettings] = useState<CafeSettings | null>(null);
  const [paymentAvailability, setPaymentAvailability] = useState<Record<CheckoutPaymentMethod, boolean>>({ CASH: true, QRIS: true });
  const [taxRate, setTaxRate] = useState(10);
  const [serviceChargeRate, setServiceChargeRate] = useState(0);
  const [cashReceived, setCashReceived] = useState<number>(0);
  const [receiptOrder, setReceiptOrder] = useState<OrderResponse | null>(null);
  const [refreshTrigger, setRefreshTrigger] = useState<number>(0);

  useEffect(() => {
    if (!user) {
      setCafeSettings(null);
      return;
    }
    let active = true;
    const loadSettings = async () => {
      try {
        const settings = await settingsService.getSettings();
        if (!active) return;
        setCafeSettings(settings);
        const availability = { CASH: settings.cashEnabled, QRIS: settings.qrisEnabled };
        setPaymentAvailability(availability);
        setTaxRate(settings.taxEnabled ? settings.taxPercentage : 0);
        setServiceChargeRate(settings.serviceCharge);
        setPaymentMethod((current) => availability[current] ? current : availability.CASH ? "CASH" : "QRIS");
      } catch {
        // Keep the local defaults if the settings endpoint is unavailable.
      }
    };
    const refreshSettings = () => { void loadSettings(); };
    void loadSettings();
    window.addEventListener("kopiria:settings-updated", refreshSettings);
    return () => {
      active = false;
      window.removeEventListener("kopiria:settings-updated", refreshSettings);
    };
  }, [user]);

  const openOrderModal = () => setIsOrderModalOpen(true);
  const closeOrderModal = () => setIsOrderModalOpen(false);

  const addToCart = (menu: MenuItem) => {
    if (!menu.isAvailable) return;
    setCart((prev) => {
      const existing = prev.find((item) => item.menuId === menu.id);
      if (existing) {
        return prev.map((item) =>
          item.menuId === menu.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [
        ...prev,
        {
          menuId: menu.id,
          name: menu.name,
          price: menu.price,
          quantity: 1,
          notes: "",
        },
      ];
    });
  };

  const updateQuantity = (menuId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.menuId === menuId
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const updateNotes = (menuId: string, notes: string) => {
    setCart((prev) =>
      prev.map((item) => (item.menuId === menuId ? { ...item, notes } : item))
    );
  };

  const removeFromCart = (menuId: string) => {
    setCart((prev) => prev.filter((item) => item.menuId !== menuId));
  };

  const clearCart = () => {
    setCart([]);
    setCashReceived(0);
    setOrderType("DINE_IN");
    setPaymentMethod(paymentAvailability.CASH ? "CASH" : "QRIS");
  };

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const serviceChargeAmount = Math.round(subtotal * serviceChargeRate / 100);
  const taxAmount = Math.round((subtotal + serviceChargeAmount) * taxRate / 100);
  const totalAmount = subtotal + serviceChargeAmount + taxAmount;
  const changeAmount = Math.max(0, cashReceived - totalAmount);

  const triggerPrintReceipt = (order: OrderResponse, force = false) => {
    setReceiptOrder(order);
    if (!force && cafeSettings?.autoPrintReceipt === false) return;
    document.body.classList.add("print-receipt");
    if (cafeSettings?.paperWidth === "80mm") document.body.classList.add("print-receipt-wide");
    const cleanup = () => document.body.classList.remove("print-receipt");
    const cleanupWide = () => document.body.classList.remove("print-receipt-wide");
    window.addEventListener("afterprint", cleanup, { once: true });
    window.addEventListener("afterprint", cleanupWide, { once: true });
    setTimeout(() => {
      window.print();
      window.setTimeout(cleanup, 2000);
      window.setTimeout(cleanupWide, 2000);
    }, 250);
  };

  const notifyOrderCreated = () => {
    setRefreshTrigger((prev) => prev + 1);
  };

  return (
    <OrderContext.Provider
      value={{
        isOrderModalOpen,
        openOrderModal,
        closeOrderModal,
        cart,
        addToCart,
        updateQuantity,
        updateNotes,
        removeFromCart,
        clearCart,
        orderType,
        setOrderType,
        paymentMethod,
        cafeSettings,
        paymentAvailability,
        setPaymentMethod,
        cashReceived,
        setCashReceived,
        subtotal,
        serviceChargeRate,
        serviceChargeAmount,
        taxRate,
        taxAmount,
        totalAmount,
        changeAmount,
        receiptOrder,
        triggerPrintReceipt,
        refreshTrigger,
        notifyOrderCreated,
      }}
    >
      {children}
    </OrderContext.Provider>
  );
}
