import { useEffect, useState } from "react";
import { Download, Printer } from "lucide-react";
import { formatRupiah } from "@/lib/formatCurrency";
import { addDaysToDate, todayInBangkok } from "@/lib/date";
import { reportService } from "@/services/report.service";
import { ReportSummary } from "@/types/app.types";
import { PaymentMethod } from "@/types/order.types";

type Period = "daily" | "weekly" | "monthly" | "custom";
const METHOD_LABEL: Record<PaymentMethod, string> = { QRIS: "QRIS", CASH: "Tunai", DEBIT: "Debit" };

function periodRange(period: Exclude<Period, "custom">, today: string) {
  if (period === "daily") return { from: today, to: today };
  if (period === "weekly") return { from: addDaysToDate(today, -6), to: today };
  return { from: `${today.slice(0, 7)}-01`, to: today };
}

function SalesRows({ data }: { data: ReportSummary }) {
  const max = Math.max(1, ...data.dailySales.map((day) => day.revenue));
  return (
    <section className="rounded-2xl border border-[#E5D7C6] bg-white p-5 shadow-sm">
      <h2 className="font-heading text-xl font-bold text-[#24160F]">Pendapatan per Hari</h2>
      <div className="mt-4 space-y-3">
        {data.dailySales.map((day) => (
          <div className="grid grid-cols-[72px_minmax(0,1fr)_auto] items-center gap-3 text-xs" key={day.date}>
            <span className="text-[#7C6A5E]">{new Date(`${day.date}T12:00:00+07:00`).toLocaleDateString("id-ID", { timeZone: "Asia/Bangkok", day: "numeric", month: "short" })}</span>
            <div className="h-2.5 overflow-hidden rounded-full bg-[#F3E9DC]"><div className="h-full rounded-full bg-[#C85A17]" style={{ width: `${day.revenue ? Math.max(2, (day.revenue / max) * 100) : 0}%` }} /></div>
            <span className="min-w-24 text-right font-semibold text-[#5C341E]">{formatRupiah(day.revenue)}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

function PaymentAndProducts({ data }: { data: ReportSummary }) {
  return (
    <aside className="space-y-5 rounded-2xl border border-[#E5D7C6] bg-white p-5 shadow-sm">
      <section>
        <h2 className="font-heading text-xl font-bold text-[#24160F]">Metode Pembayaran</h2>
        <div className="mt-4 space-y-3">
          {(Object.keys(METHOD_LABEL) as PaymentMethod[]).map((method) => {
            const result = data.paymentMethods[method];
            const share = data.totalRevenue ? Math.round((result.amount / data.totalRevenue) * 100) : 0;
            return <div className="grid grid-cols-[58px_minmax(0,1fr)_38px] items-center gap-2 text-xs" key={method}>
              <span className="text-[#5C341E]">{METHOD_LABEL[method]}</span>
              <div className="h-2 overflow-hidden rounded-full bg-[#F3E9DC]"><div className="h-full rounded-full bg-[#C85A17]" style={{ width: `${share}%` }} /></div>
              <span className="text-right font-semibold text-[#24160F]">{share}%</span>
              <span className="col-span-3 text-right text-[#7C6A5E]">{result.count} transaksi · {formatRupiah(result.amount)}</span>
            </div>;
          })}
        </div>
      </section>
      <section className="border-t border-[#EFE4D6] pt-4">
        <h2 className="font-heading text-xl font-bold text-[#24160F]">Produk Terlaris</h2>
        {data.topProducts.length ? <ol className="mt-3 divide-y divide-[#EFE4D6]">
          {data.topProducts.map((product, index) => <li className="flex items-center justify-between gap-3 py-3" key={product.menuId}>
            <span className="min-w-0 text-sm font-medium text-[#24160F]">{index + 1}. {product.name}<span className="block text-xs text-[#7C6A5E]">{product.quantity} porsi</span></span>
            <span className="shrink-0 text-xs font-semibold text-[#5C341E]">{formatRupiah(product.revenue)}</span>
          </li>)}
        </ol> : <p className="mt-3 text-sm text-[#7C6A5E]">Belum ada produk terjual.</p>}
      </section>
    </aside>
  );
}

export default function ReportPage() {
  const [period, setPeriod] = useState<Period>("weekly");
  const [range, setRange] = useState(() => periodRange("weekly", todayInBangkok()));
  const [data, setData] = useState<ReportSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (range.from > range.to) {
      setData(null); setLoading(false); setError("Tanggal awal harus sebelum tanggal akhir.");
      return;
    }
    let active = true;
    setLoading(true); setError("");
    reportService.getSummary(range.from, range.to)
      .then((result) => { if (active) setData(result); })
      .catch(() => { if (active) setError("Laporan gagal dimuat. Periksa koneksi server."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [range.from, range.to]);

  const choosePeriod = (value: Exclude<Period, "custom">) => {
    setPeriod(value); setRange(periodRange(value, todayInBangkok()));
  };
  const exportPdf = () => {
    document.body.classList.add("print-report");
    const cleanup = () => document.body.classList.remove("print-report");
    window.addEventListener("afterprint", cleanup, { once: true });
    window.print();
    window.setTimeout(cleanup, 2000);
  };

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="font-heading text-4xl font-bold text-[#24160F]">Manajemen Laporan</h1><p className="mt-1.5 text-sm text-[#7C6A5E]">Ringkasan penjualan yang sudah dibayar.</p></div>
        <button className="no-print inline-flex h-10 items-center gap-2 rounded-full bg-[#C85A17] px-5 text-sm font-semibold text-white hover:bg-[#B04C10]" onClick={exportPdf} type="button"><Download className="h-4 w-4" /> Unduh PDF</button>
      </header>
      <section className="no-print flex flex-wrap items-end gap-3 rounded-2xl border border-[#E5D7C6] bg-white p-4 shadow-sm">
        <div className="flex gap-2">{(["daily", "weekly", "monthly"] as const).map((value) => <button className={`h-9 rounded-full px-4 text-sm font-semibold ${period === value ? "bg-[#5C341E] text-white" : "border border-[#D8C6B3] text-[#5C341E] hover:bg-[#FAF4EB]"}`} key={value} onClick={() => choosePeriod(value)} type="button">{value === "daily" ? "Harian" : value === "weekly" ? "Mingguan" : "Bulanan"}</button>)}</div>
        <label className="grid gap-1 text-xs font-medium text-[#5C341E]">Dari<input className="h-9 rounded-lg border border-[#D8C6B3] px-3 text-sm" onChange={(event) => { if (event.target.value) { setPeriod("custom"); setRange((current) => ({ ...current, from: event.target.value })); } }} type="date" value={range.from} /></label>
        <label className="grid gap-1 text-xs font-medium text-[#5C341E]">Sampai<input className="h-9 rounded-lg border border-[#D8C6B3] px-3 text-sm" onChange={(event) => { if (event.target.value) { setPeriod("custom"); setRange((current) => ({ ...current, to: event.target.value })); } }} type="date" value={range.to} /></label>
        <button className="ml-auto inline-flex h-9 items-center gap-2 rounded-full border border-[#D8C6B3] px-4 text-sm font-semibold text-[#5C341E] hover:bg-[#FAF4EB]" onClick={exportPdf} type="button"><Printer className="h-3.5 w-3.5" /> Cetak</button>
      </section>
      {error && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">{error}</div>}
      {loading && <div className="rounded-xl border border-[#E5D7C6] bg-white p-6 text-sm text-[#7C6A5E]">Memuat laporan...</div>}
      {!loading && data && <section className="space-y-5" id="report-print-area">
        <div className="hidden print:block"><h2 className="font-heading text-2xl font-bold text-[#24160F]">Laporan Penjualan Kopiria</h2><p className="text-sm text-[#7C6A5E]">{range.from} — {range.to}</p></div>
        <div className="grid gap-4 md:grid-cols-3">
          <article className="rounded-2xl border border-[#E5D7C6] bg-white p-5 shadow-sm"><p className="text-sm text-[#7C6A5E]">Total Pendapatan</p><p className="mt-2 text-2xl font-bold text-[#24160F]">{formatRupiah(data.totalRevenue)}</p></article>
          <article className="rounded-2xl border border-[#E5D7C6] bg-white p-5 shadow-sm"><p className="text-sm text-[#7C6A5E]">Total Transaksi</p><p className="mt-2 text-2xl font-bold text-[#24160F]">{data.transactionCount}</p></article>
          <article className="rounded-2xl border border-[#E5D7C6] bg-white p-5 shadow-sm"><p className="text-sm text-[#7C6A5E]">Rata-rata Transaksi</p><p className="mt-2 text-2xl font-bold text-[#24160F]">{formatRupiah(data.averageTransaction)}</p></article>
        </div>
        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(280px,0.8fr)]"><SalesRows data={data} /><PaymentAndProducts data={data} /></div>
        <p className="hidden print:block text-xs text-[#7C6A5E]">Dicetak {new Date().toLocaleString("id-ID", { timeZone: "Asia/Bangkok" })} · Kopiria POS</p>
      </section>}
    </div>
  );
}
