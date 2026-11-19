import { useContext } from "react";
import { OrderContext } from "@/contexts/OrderContext";

export function useOrder() {
  const context = useContext(OrderContext);
  if (!context) {
    throw new Error("useOrder harus digunakan di dalam OrderProvider");
  }
  return context;
}