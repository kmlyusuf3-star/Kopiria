import { useCallback, useEffect, useState } from "react";
import { ArrowUpRight, Check, CircleDollarSign, ClipboardList, Plus, Trash2, type LucideIcon } from "lucide-react";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { useOrder } from "@/hooks/useOrder";
import { dashboardService } from "@/services/dashboard.service";
import { orderService } from "@/services/order.service";
import { paymentService } from "@/services/payment.service";
import { DashboardSummary } from "@/types/app.types";
import { OrderResponse } from "@/types/order.types";
import { formatRupiah } from "@/lib/formatCurrency";
import { formatLongDate, todayInBangkok } from "@/lib/date";

function MetricCard({
  label,
  value,
  detail,
  icon: Icon,
}: {
  label: string;
  value: string;
  detail: string;
  icon: LucideIcon;
}) {
  return (
    <article className="rounded-2xl border border-[#E5D7C6] bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-[#7C6A5E]">{label}</p>
          <p className="mt-3 text-2xl font-bold text-[#24160F]">{value}</p>
          <p className="mt-1 text-xs text-[#7C6A5E]">{detail}</p>
        </div>
        <span className="rounded-xl bg-[#FAF4EB] p-3 text-[#C85A17]"><Icon className="h-5 w-5" /></span>
      </div>
    </article>
  );
}

export default function DashboardPage() {
  const { openOrderModal, refreshTrigger, notifyOrderCreated } = useOrder();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingOrder, setUpdatingOrder] = useState<string | null>(null);
  const [cancelOrder, setCancelOrder] = useState<OrderResponse | null>(null);
  const [cancelStep, setCancelStep] = useState<1 | 2>(1);
  const date = todayInBangkok();

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setSummary(await dashboardService.getSummary(date));
    } catch {
      setError("Dashboard tidak dapat dimuat. Periksa koneksi server lalu coba lagi.");
    } finally {
      setLoading(false);
    }
  }, [date]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard, refreshTrigger]);

  const updateStatus = async (order: OrderResponse, status: "DONE" | "CANCELLED") => {
    setUpdatingOrder(order.id);
    setError("");
    try {
      if (status === "CANCELLED" && order.paymentMethod === "QRIS" && order.paymentStatus === "PENDING") {
        await paymentService.cancelQrisOrder(order.id);
      } else {
        await orderService.updateOrderStatus(order.id, status);
      }
      setCancelOrder(null);
      setCancelStep(1);
      notifyOrderCreated();
      await loadDashboard();
    } catch (requestError) {
      const message = (requestError as { response?: { data?: { message?: string } } })
        .response?.data?.message;
      setError(message || "Status pesanan gagal diperbarui.");
    } finally {
      setUpdatingOrder(null);
    }
  };

  const totalItems = (order: OrderResponse) =>
    order.items.reduce((total, item) => total + item.quantity, 0);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-4xl font-bold text-[#24160F]">Dashboard</h1>
          <p className="mt-1.5 text-sm capitalize text-[#5C341E]">{formatLongDate(date)}</p>
        </div>
        <button
          className="inline-flex h-11 items-center gap-2 rounded-full bg-[#C85A17] px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#B04C10]"
          onClick={openOrderModal}
          type="button"
        >
          <Plus className="h-4 w-4" /> Tambah Order Baru
        </button>
      </header>

      {error && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">{error}</div>}

      <section aria-label="Ringkasan hari ini" className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
        <MetricCard label="Pendapatan Hari Ini" value={loading ? "Memuat..." : formatRupiah(summary?.revenue ?? 0)} detail="Dari pembayaran yang berhasil" icon={CircleDollarSign} />
        <MetricCard label="Total Transaksi" value={loading ? "Memuat..." : `${summary?.totalTransactions ?? 0} transaksi`} detail={`${summary?.completedOrders ?? 0} selesai, ${summary?.inProgressOrders ?? 0} proses`} icon={ClipboardList} />
        <MetricCard label="Uang di Laci (Kas)" value={loading ? "Memuat..." : formatRupiah(summary?.cashDrawerBalance ?? 0)} detail="Saldo kas yang tercatat" icon={ArrowUpRight} />
      </section>

      <section className="grid items-start gap-5 2xl:grid-cols-[minmax(0,1.8fr)_minmax(280px,0.8fr)]">
        <div className="rounded-2xl border border-[#E5D7C6] bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="font-heading text-2xl font-bold text-[#24160F]">Pesanan Aktif</h2>
              <p className="mt-1 text-sm text-[#7C6A5E]">Ubah pesanan menjadi selesai atau batalkan dengan konfirmasi dua langkah.</p>
            </div>
            <span className="rounded-full bg-[#FAF4EB] px-3 py-1 text-xs font-semibold text-[#5C341E]">{summary?.activeOrders.length ?? 0} proses</span>
          </div>

          {loading ? (
            <div className="rounded-xl bg-[#FAF4EB] p-8 text-center text-sm text-[#7C6A5E]">Memuat pesanan aktif...</div>
          ) : !summary?.activeOrders.length ? (
            <div className="rounded-xl border border-dashed border-[#D8C6B3] p-8 text-center">
              <p className="mt-3 font-semibold text-[#24160F]">Tidak ada pesanan yang sedang diproses</p>
              <p className="mt-1 text-sm text-[#7C6A5E]">Pesanan baru akan muncul di sini.</p>
            </div>
          ) : (
            <div className="divide-y divide-[#EFE4D6]">
              {summary.activeOrders.map((order) => (
                <article className="flex flex-wrap items-center justify-between gap-4 py-4 first:pt-1 last:pb-1" key={order.id}>
                  <div className="min-w-47.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-bold text-[#24160F]">Pesanan {order.orderNumber}</h3>
                      <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${order.paymentStatus === "PAID" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                        {order.paymentStatus === "PAID" ? "Lunas" : "Menunggu pembayaran"}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#7C6A5E]">
                      {order.orderType === "DINE_IN" ? order.tableNumber ? `Dine In · Meja ${order.tableNumber}` : "Dine In" : "Take Away"}
                      {order.customerName ? ` · ${order.customerName}` : ""} · {totalItems(order)} item
                    </p>
                    <p className="mt-1 text-xs text-[#7C6A5E]">
                      {new Date(order.createdAt).toLocaleTimeString("id-ID", { timeZone: "Asia/Bangkok", hour: "2-digit", minute: "2-digit" })} · Kasir {order.cashier?.name ?? "-"}
                    </p>
                  </div>
                  <div className="font-bold text-[#24160F]">{formatRupiah(order.totalAmount)}</div>
                  <div className="flex gap-2">
                    <button
                      className="inline-flex h-9 items-center gap-1.5 rounded-full bg-emerald-700 px-3.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
                      disabled={updatingOrder === order.id || order.paymentStatus !== "PAID"}
                      onClick={() => void updateStatus(order, "DONE")}
                      title={order.paymentStatus !== "PAID" ? "Pesanan harus lunas sebelum diselesaikan" : undefined}
                      type="button"
                    >
                      <Check className="h-3.5 w-3.5" /> Selesai
                    </button>
                    <button
                      aria-label={`Batalkan pesanan ${order.orderNumber}`}
                      className="inline-flex h-9 items-center gap-1.5 rounded-full border border-red-200 px-3.5 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
                      disabled={updatingOrder === order.id || (order.paymentStatus === "PAID" && order.paymentMethod !== "CASH")}
                      onClick={() => { setCancelOrder(order); setCancelStep(1); }}
                      title={order.paymentStatus === "PAID" && order.paymentMethod !== "CASH" ? "Refund non-tunai harus diproses terlebih dahulu" : undefined}
                      type="button"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Batalkan
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>

        <aside className="rounded-2xl border border-[#E5D7C6] bg-white p-5 shadow-sm">
          <h2 className="font-heading text-2xl font-bold text-[#24160F]">Menu Terlaris Hari Ini</h2>
          {summary?.topProducts.length ? (
            <ol className="mt-4 divide-y divide-[#EFE4D6]">
              {summary.topProducts.map((product, index) => (
                <li className="flex items-center justify-between gap-3 py-3 first:pt-0" key={product.menuId}>
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#FAF4EB] text-xs font-bold text-[#C85A17]">{index + 1}</span>
                    <span className="truncate text-sm font-medium text-[#24160F]">{product.name}</span>
                  </div>
                  <span className="shrink-0 text-xs font-semibold text-[#5C341E]">{product.quantity} porsi</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="mt-4 rounded-xl bg-[#FAF4EB] p-4 text-sm text-[#7C6A5E]">Belum ada penjualan lunas hari ini.</p>
          )}
        </aside>
      </section>

      <ConfirmDialog
        open={Boolean(cancelOrder)}
        title={cancelStep === 1 ? "Tinjau pembatalan" : "Konfirmasi pembatalan"}
        description={cancelStep === 1
          ? `Pesanan ${cancelOrder?.orderNumber ?? ""} akan dibatalkan. Periksa detailnya sebelum melanjutkan.${cancelOrder?.paymentStatus === "PAID" && cancelOrder.paymentMethod === "CASH" ? " Pembayaran tunai akan dikembalikan dan saldo laci dikurangi." : ""}`
          : `Konfirmasi sekali lagi untuk membatalkan pesanan ${cancelOrder?.orderNumber ?? ""}. Tindakan ini tidak dapat dibatalkan.`}
        confirmLabel={cancelStep === 1 ? "Lanjutkan" : "Ya, Batalkan Pesanan"}
        destructive={cancelStep === 2}
        isLoading={Boolean(updatingOrder && cancelOrder?.id === updatingOrder)}
        onCancel={() => { setCancelOrder(null); setCancelStep(1); }}
        onConfirm={() => cancelStep === 1
          ? setCancelStep(2)
          : cancelOrder ? updateStatus(cancelOrder, "CANCELLED") : undefined}
      >
        {cancelOrder && (
          <div className="mt-4 rounded-xl bg-[#FAF4EB] p-4 text-sm">
            <div className="flex justify-between gap-3"><span className="text-[#7C6A5E]">Tipe</span><span className="font-semibold text-[#24160F]">{cancelOrder.orderType === "DINE_IN" ? cancelOrder.tableNumber ? `Dine In · Meja ${cancelOrder.tableNumber}` : "Dine In" : "Take Away"}</span></div>
            <div className="mt-2 flex justify-between gap-3"><span className="text-[#7C6A5E]">Total</span><span className="font-semibold text-[#24160F]">{formatRupiah(cancelOrder.totalAmount)}</span></div>
          </div>
        )}
      </ConfirmDialog>
    </div>
  );
}
