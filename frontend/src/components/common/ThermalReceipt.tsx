import { OrderResponse } from "@/types/order.types";
import { formatRupiah } from "@/lib/formatCurrency";
import { useOrder } from "@/hooks/useOrder";
import type { CafeSettings } from "@/types/app.types";

interface ThermalReceiptProps {
  order: OrderResponse | null;
}

function ReceiptCopy({
  order,
  cafeSettings,
  formattedDate,
}: {
  order: OrderResponse;
  cafeSettings: CafeSettings | null;
  formattedDate: string;
}) {
  return (
    <div className="thermal-receipt-copy">
      <div className="text-center border-b border-dashed border-black pb-2 mb-2">
        <p className="font-bold text-sm tracking-wider uppercase">{cafeSettings?.cafeName || "KOPIRIA"}</p>
        {cafeSettings?.address && <p className="text-[10px]">{cafeSettings.address}</p>}
        {cafeSettings?.phone && <p className="text-[10px]">Telp: {cafeSettings.phone}</p>}
      </div>

      <div className="text-[10px] border-b border-dashed border-black pb-2 mb-2 space-y-0.5">
        <div className="flex justify-between">
          <span>No. Order:</span>
          <span className="font-bold">{order.orderNumber}</span>
        </div>
        <div className="flex justify-between">
          <span>Waktu:</span>
          <span>{formattedDate}</span>
        </div>
        <div className="flex justify-between">
          <span>Kasir:</span>
          <span>{order.cashier?.name || "-"}</span>
        </div>
        <div className="flex justify-between">
          <span>Tipe:</span>
          <span>
            {order.orderType === "DINE_IN"
              ? order.tableNumber ? `Dine In (Meja ${order.tableNumber})` : "Dine In"
              : "Take Away"}
          </span>
        </div>
        <div className="flex justify-between">
          <span>Metode:</span>
          <span>{order.paymentMethod}</span>
        </div>
      </div>

      <div className="border-b border-dashed border-black pb-2 mb-2 space-y-1.5 text-[10px]">
        {order.items.map((item) => (
          <div key={item.id}>
            <div className="flex justify-between font-semibold">
              <span>{item.quantity}x {item.menu.name}</span>
              <span>{formatRupiah(item.subtotal)}</span>
            </div>
            {item.notes && <p className="text-[9px] pl-2 italic">* {item.notes}</p>}
          </div>
        ))}
      </div>

      <div className="text-[10px] space-y-0.5 border-b border-dashed border-black pb-2 mb-2">
        <div className="flex justify-between">
          <span>Subtotal</span>
          <span>{formatRupiah(order.subtotal)}</span>
        </div>
        {order.serviceChargeAmount > 0 && (
          <div className="flex justify-between">
            <span>Biaya layanan</span>
            <span>{formatRupiah(order.serviceChargeAmount)}</span>
          </div>
        )}
        {order.taxRate > 0 && (
          <div className="flex justify-between">
            <span>Pajak ({order.taxRate}%)</span>
            <span>{formatRupiah(order.taxAmount)}</span>
          </div>
        )}
        <div className="flex justify-between font-bold text-xs pt-1">
          <span>TOTAL</span>
          <span>{formatRupiah(order.totalAmount)}</span>
        </div>

        {order.paymentMethod === "CASH" && (
          <>
            <div className="flex justify-between pt-1">
              <span>Tunai</span>
              <span>{formatRupiah(order.cashReceived || order.totalAmount)}</span>
            </div>
            <div className="flex justify-between font-semibold">
              <span>Kembali</span>
              <span>{formatRupiah(order.changeAmount || 0)}</span>
            </div>
          </>
        )}
      </div>

      <div className="text-center text-[10px] pt-1 space-y-0.5">
        <p>{cafeSettings?.receiptFooter ?? "Terima kasih atas kunjungan Anda!"}</p>
      </div>
    </div>
  );
}

export function ThermalReceipt({ order }: ThermalReceiptProps) {
  const { cafeSettings } = useOrder();
  if (!order) return null;

  const formattedDate = new Date(order.createdAt).toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <div id="thermal-receipt-area" className="hidden print:block text-black bg-white">
      <ReceiptCopy order={order} cafeSettings={cafeSettings} formattedDate={formattedDate} />
      <ReceiptCopy order={order} cafeSettings={cafeSettings} formattedDate={formattedDate} />
    </div>
  );
}
