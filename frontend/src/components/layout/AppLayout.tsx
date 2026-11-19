import { Outlet } from "react-router-dom";
import { Sidebar } from "./Sidebar";
import CreateOrderPage from "@/pages/CreateOrderPage";
import { ThermalReceipt } from "@/components/common/ThermalReceipt";
import { useOrder } from "@/hooks/useOrder";

export function AppLayout() {
  const { receiptOrder } = useOrder();

  return (
    <div className="min-h-screen bg-[#FAF4EB] text-[#24160F] flex">
      <Sidebar />
      <main className="flex-1 min-w-0 p-7 overflow-y-auto">
        <Outlet />
      </main>

      {/* Modal Tambah Order Global */}
      <CreateOrderPage />

      {/* Area Struk Thermal 58mm (Muncul otomatis saat print) */}
      <ThermalReceipt order={receiptOrder} />
    </div>
  );
}