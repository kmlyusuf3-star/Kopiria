import { useEffect, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, Clock3, Printer, Search } from "lucide-react";
import { useDebounce } from "@/hooks/useDebounce";
import { useOrder } from "@/hooks/useOrder";
import { formatRupiah } from "@/lib/formatCurrency";
import { transactionService } from "@/services/transaction.service";
import { paymentService } from "@/services/payment.service";
import type { TransactionList, TransactionRecord } from "@/types/app.types";
import type { OrderStatus, PaymentStatus } from "@/types/order.types";

const statusFilters: Array<{ value: "ALL" | OrderStatus; label: string }> = [
  { value: "ALL", label: "Semua" },
  { value: "DONE", label: "Selesai" },
  { value: "ON_PROCESS", label: "Proses" },
  { value: "CANCELLED", label: "Dibatalkan" },
];

const orderStatusLabels: Record<OrderStatus, string> = {
  DONE: "Selesai",
  ON_PROCESS: "Proses",
  CANCELLED: "Dibatalkan",
};

const paymentStatusLabels: Record<PaymentStatus, string> = {
  PAID: "Lunas",
  PENDING: "Menunggu pembayaran",
  FAILED: "Gagal",
  REFUNDED: "Dikembalikan",
};

const methodLabels = { CASH: "Tunai", QRIS: "QRIS", DEBIT: "Debit (riwayat)" } as const;

function formatDateTime(value: string) {
  return new Date(value).toLocaleString("id-ID", {
    timeZone: "Asia/Bangkok",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function orderStatusColor(status: OrderStatus) {
  if (status === "DONE") return "bg-emerald-100 text-emerald-800";
  if (status === "CANCELLED") return "bg-red-100 text-red-800";
  return "bg-amber-100 text-amber-800";
}

function TransactionCard({
  transaction,
  selected,
  onSelect,
}: {
  transaction: TransactionRecord;
  selected: boolean;
  onSelect: () => void;
}) {
  const order = transaction.order;
  return (
    <button
      aria-pressed={selected}
      className={`w-full rounded-2xl border p-4 text-left transition ${selected ? "border-[#C85A17] bg-white shadow-sm ring-1 ring-[#C85A17]" : "border-[#E5D7C6] bg-white hover:border-[#C85A17]/50"}`}
      onClick={onSelect}
      type="button"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-semibold text-[#24160F]">Pesanan {order.orderNumber}</h2>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-[#7C6A5E]">
            <Clock3 className="h-3.5 w-3.5" /> {formatDateTime(transaction.createdAt)}
          </p>
        </div>
        <span className="font-bold text-[#24160F]">{formatRupiah(transaction.amountPaid)}</span>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-[#5C341E]">
          {order.orderType === "DINE_IN" ? order.tableNumber ? `Dine In · Meja ${order.tableNumber}` : "Dine In" : "Take Away"}
          {` · ${methodLabels[transaction.paymentMethod]}`}
        </span>
        <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${orderStatusColor(order.status)}`}>
          {orderStatusLabels[order.status]}
        </span>
      </div>
    </button>
  );
}

function TransactionDetails({
  transaction,
  onPrint,
  onPay,
  isPaying,
}: {
  transaction: TransactionRecord;
  onPrint: () => void;
  onPay: () => void;
  isPaying: boolean;
}) {
  const order = transaction.order;
  return (
    <aside className="h-fit rounded-2xl border border-[#E5D7C6] bg-white p-5 shadow-sm xl:sticky xl:top-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-[#7C6A5E]">Detail transaksi</p>
          <h2 className="mt-1 font-heading text-2xl font-bold text-[#24160F]">{order.orderNumber}</h2>
        </div>
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${orderStatusColor(order.status)}`}>
          {orderStatusLabels[order.status]}
        </span>
      </div>

      <dl className="mt-4 space-y-2 border-b border-[#EFE4D6] pb-4 text-sm">
        <div className="flex justify-between gap-3"><dt className="text-[#7C6A5E]">Waktu</dt><dd className="text-right text-[#24160F]">{formatDateTime(transaction.createdAt)}</dd></div>
        <div className="flex justify-between gap-3"><dt className="text-[#7C6A5E]">Kasir</dt><dd className="text-right text-[#24160F]">{order.cashier.name}</dd></div>
        <div className="flex justify-between gap-3"><dt className="text-[#7C6A5E]">Tipe</dt><dd className="text-right text-[#24160F]">{order.orderType === "DINE_IN" ? order.tableNumber ? `Dine In · Meja ${order.tableNumber}` : "Dine In" : "Take Away"}</dd></div>
        <div className="flex justify-between gap-3"><dt className="text-[#7C6A5E]">Pembayaran</dt><dd className="text-right text-[#24160F]">{methodLabels[transaction.paymentMethod]} · {paymentStatusLabels[transaction.status]}</dd></div>
        <div className="truncate text-xs text-[#7C6A5E]">Kode: {transaction.transactionCode}</div>
      </dl>

      <div className="max-h-64 space-y-3 overflow-y-auto py-4">
        {order.items.map((item) => (
          <div className="flex justify-between gap-3 text-sm" key={item.id}>
            <div className="min-w-0">
              <p className="font-medium text-[#24160F]">{item.quantity}x {item.menu.name}</p>
              {item.notes && <p className="mt-0.5 text-xs text-[#7C6A5E]">{item.notes}</p>}
            </div>
            <span className="shrink-0 text-[#24160F]">{formatRupiah(item.subtotal)}</span>
          </div>
        ))}
      </div>

      <div className="space-y-2 border-t border-[#EFE4D6] pt-4 text-sm">
        <div className="flex justify-between text-[#5C341E]"><span>Subtotal</span><span>{formatRupiah(order.subtotal)}</span></div>
        {order.serviceChargeAmount > 0 && <div className="flex justify-between text-[#5C341E]"><span>Biaya layanan</span><span>{formatRupiah(order.serviceChargeAmount)}</span></div>}
        {order.taxRate > 0 && <div className="flex justify-between text-[#5C341E]"><span>Pajak ({order.taxRate}%)</span><span>{formatRupiah(order.taxAmount)}</span></div>}
        <div className="flex justify-between border-t border-dashed border-[#D8C6B3] pt-3 text-base font-bold text-[#24160F]"><span>Total</span><span>{formatRupiah(order.totalAmount)}</span></div>
      </div>

      <div className={`mt-5 grid gap-2 ${transaction.status === "PENDING" && transaction.paymentMethod === "QRIS" ? "sm:grid-cols-2" : "grid-cols-1"}`}>
        {transaction.status === "PENDING" && transaction.paymentMethod === "QRIS" && (
          <button className="inline-flex h-10 items-center justify-center rounded-full bg-[#C85A17] px-4 text-sm font-semibold text-white hover:bg-[#B04C10] disabled:opacity-50" disabled={isPaying} onClick={onPay} type="button">
            {isPaying ? "Membuka QRIS..." : "Bayar QRIS"}
          </button>
        )}
        <button className="inline-flex h-10 items-center justify-center gap-2 rounded-full border border-[#D8C6B3] px-4 text-sm font-semibold text-[#5C341E] hover:bg-[#FAF4EB]" onClick={onPrint} type="button">
          <Printer className="h-4 w-4" /> Cetak struk
        </button>
      </div>
    </aside>
  );
}

export default function TransactionPage() {
  const { triggerPrintReceipt, refreshTrigger, notifyOrderCreated } = useOrder();
  const [status, setStatus] = useState<"ALL" | OrderStatus>("ALL");
  const [search, setSearch] = useState("");
  const [date, setDate] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<TransactionList | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [paymentNotice, setPaymentNotice] = useState("");
  const [isPaying, setIsPaying] = useState(false);
  const debouncedSearch = useDebounce(search, 250);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    transactionService.getTransactions({ page, status, search: debouncedSearch, date: date || undefined })
      .then((result) => { if (active) setData(result); })
      .catch((requestError) => {
        if (!active) return;
        const message = (requestError as { response?: { data?: { message?: string } } }).response?.data?.message;
        setError(message || "Riwayat transaksi gagal dimuat. Periksa koneksi server.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [page, status, debouncedSearch, date, refreshTrigger]);

  useEffect(() => {
    if (!data) return;
    setSelectedId((current) => data.items.some((item) => item.id === current) ? current : data.items[0]?.id ?? null);
  }, [data]);

  const selected = data?.items.find((item) => item.id === selectedId) ?? null;
  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  const resetPage = () => setPage(1);

  const syncPayment = async (orderId: string, printReceipt: boolean) => {
    try {
      const order = await paymentService.syncOrderStatus(orderId);
      notifyOrderCreated();
      if (order.paymentStatus === "PAID") {
        setPaymentNotice("Pembayaran QRIS berhasil diterima.");
        if (printReceipt) triggerPrintReceipt(order);
      } else {
        setPaymentNotice("Pembayaran masih menunggu konfirmasi.");
      }
    } catch {
      notifyOrderCreated();
      setPaymentNotice("Status pembayaran belum tersinkron. Coba muat ulang riwayat sebentar lagi.");
    }
  };

  const payQris = async (transaction: TransactionRecord) => {
    setIsPaying(true);
    setPaymentNotice("");
    try {
      const checkout = await paymentService.createSnapCheckout(transaction.orderId);
      await paymentService.openSnap(checkout, {
        onSuccess: () => { void syncPayment(transaction.orderId, true); },
        onPending: () => { void syncPayment(transaction.orderId, false); },
        onError: () => { void syncPayment(transaction.orderId, false); },
        onClose: () => {
          notifyOrderCreated();
          setPaymentNotice("Popup ditutup. Pesanan masih menunggu pembayaran QRIS.");
        },
      });
    } catch (requestError) {
      const message = (requestError as { response?: { data?: { message?: string } } }).response?.data?.message;
      setPaymentNotice(message || "Midtrans Snap tidak dapat dibuka.");
    } finally {
      setIsPaying(false);
    }
  };

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-4xl font-bold text-[#24160F]">Riwayat Transaksi</h1>
          <p className="mt-1.5 text-sm text-[#7C6A5E]">Cari dan buka detail pesanan yang pernah dibuat.</p>
        </div>
      </header>

      <section className="space-y-4 rounded-2xl border border-[#E5D7C6] bg-white p-4 shadow-sm">
        <div className="grid gap-3 md:grid-cols-[minmax(220px,1fr)_auto]">
          <label className="relative block">
            <span className="sr-only">Cari nomor pesanan, pelanggan, atau kasir</span>
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7C6A5E]" />
            <input className="h-10 w-full rounded-full border border-[#D8C6B3] bg-[#FAF4EB] pl-10 pr-4 text-sm outline-none focus:border-[#C85A17]" onChange={(event) => { setSearch(event.target.value); resetPage(); }} placeholder="Cari pesanan, pelanggan, atau kasir" value={search} />
          </label>
          <label className="flex h-10 items-center gap-2 rounded-full border border-[#D8C6B3] px-3 text-sm text-[#5C341E]">
            <CalendarDays className="h-4 w-4" />
            <span className="sr-only">Filter tanggal</span>
            <input aria-label="Filter tanggal" className="min-w-0 bg-transparent outline-none" onChange={(event) => { setDate(event.target.value); resetPage(); }} type="date" value={date} />
          </label>
        </div>
        <nav aria-label="Filter status pesanan" className="flex flex-wrap gap-2">
          {statusFilters.map((filter) => (
            <button className={`h-9 rounded-full px-4 text-sm font-semibold transition ${status === filter.value ? "bg-[#5C341E] text-white" : "border border-[#D8C6B3] text-[#5C341E] hover:bg-[#FAF4EB]"}`} key={filter.value} onClick={() => { setStatus(filter.value); resetPage(); }} type="button">
              {filter.label}
            </button>
          ))}
          <span className="ml-auto self-center text-xs text-[#7C6A5E]">{data?.total ?? 0} transaksi</span>
        </nav>
      </section>

      {error && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">{error}</div>}
      {paymentNotice && <div className="rounded-xl border border-[#E5D7C6] bg-white px-4 py-3 text-sm text-[#5C341E]" role="status">{paymentNotice}</div>}

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(330px,0.8fr)]">
        <section aria-label="Daftar transaksi" className="space-y-3">
          {loading ? (
            <div className="rounded-2xl border border-[#E5D7C6] bg-white p-8 text-center text-sm text-[#7C6A5E]">Memuat transaksi...</div>
          ) : !data?.items.length ? (
            <div className="rounded-2xl border border-dashed border-[#D8C6B3] bg-white p-8 text-center">
              <p className="font-semibold text-[#24160F]">Belum ada transaksi yang cocok</p>
              <p className="mt-1 text-sm text-[#7C6A5E]">Transaksi pesanan akan tersimpan dan tampil di sini.</p>
            </div>
          ) : (
            data.items.map((transaction) => (
              <TransactionCard key={transaction.id} onSelect={() => setSelectedId(transaction.id)} selected={selectedId === transaction.id} transaction={transaction} />
            ))
          )}
          {data && data.total > data.pageSize && (
            <div className="flex items-center justify-between rounded-xl bg-[#FAF4EB] px-4 py-3 text-sm">
              <span className="text-[#7C6A5E]">Halaman {page} dari {totalPages}</span>
              <div className="flex gap-2">
                <button aria-label="Halaman sebelumnya" className="flex h-9 w-9 items-center justify-center rounded-full border border-[#D8C6B3] text-[#5C341E] disabled:opacity-40" disabled={page <= 1 || loading} onClick={() => setPage((current) => current - 1)} type="button"><ChevronLeft className="h-4 w-4" /></button>
                <button aria-label="Halaman berikutnya" className="flex h-9 w-9 items-center justify-center rounded-full border border-[#D8C6B3] text-[#5C341E] disabled:opacity-40" disabled={page >= totalPages || loading} onClick={() => setPage((current) => current + 1)} type="button"><ChevronRight className="h-4 w-4" /></button>
              </div>
            </div>
          )}
        </section>

        {selected && <TransactionDetails isPaying={isPaying} onPay={() => void payQris(selected)} onPrint={() => triggerPrintReceipt(selected.order, true)} transaction={selected} />}
      </div>
    </div>
  );
}
