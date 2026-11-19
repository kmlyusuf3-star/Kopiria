import { useEffect, useState } from "react";
import { useOrder } from "@/hooks/useOrder";
import { menuService } from "@/services/menu.service";
import { orderService } from "@/services/order.service";
import { paymentService } from "@/services/payment.service";
import { Category, MenuItem } from "@/types/menu.types";
import { formatRupiah } from "@/lib/formatCurrency";
import { useDebounce } from "@/hooks/useDebounce";
import { Search, Plus, Trash2, X } from "lucide-react";

const paymentLabels = { CASH: "Tunai", QRIS: "QRIS" } as const;

export default function CreateOrderPage() {
  const {
    isOrderModalOpen,
    closeOrderModal,
    cart,
    addToCart,
    updateNotes,
    removeFromCart,
    clearCart,
    orderType,
    setOrderType,
    paymentMethod,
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
    triggerPrintReceipt,
    notifyOrderCreated,
  } = useOrder();

  const [categories, setCategories] = useState<Category[]>([]);
  const [menus, setMenus] = useState<MenuItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchTerm, setSearchTerm] = useState<string>("");
  const debouncedSearch = useDebounce(searchTerm, 250);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const todayFormatted = new Date().toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  useEffect(() => {
    if (!isOrderModalOpen) return;
    menuService.getCategories().then(setCategories).catch(() => {});
  }, [isOrderModalOpen]);

  useEffect(() => {
    if (!isOrderModalOpen) return;
    menuService
      .getMenus({
        categoryId: selectedCategory,
        search: debouncedSearch,
        availableOnly: true,
      })
      .then(setMenus)
      .catch(() => {});
  }, [isOrderModalOpen, selectedCategory, debouncedSearch]);

  if (!isOrderModalOpen) return null;

  const getItemQuantityInCart = (menuId: string) => {
    const found = cart.find((c) => c.menuId === menuId);
    return found ? found.quantity : 0;
  };

  const handleCreateOrder = async () => {
    setErrorMsg("");
    if (cart.length === 0) {
      setErrorMsg("Pilih minimal 1 menu terlebih dahulu.");
      return;
    }

    if (paymentMethod === "CASH" && cashReceived < totalAmount) {
      setErrorMsg(
        `Uang tunai diterima minimal ${formatRupiah(totalAmount)}.`
      );
      return;
    }

    setSubmitting(true);
    let createdOrder: Awaited<ReturnType<typeof orderService.createOrder>> | null = null;
    try {
      createdOrder = await orderService.createOrder({
        orderType,
        paymentMethod,
        cashReceived: paymentMethod === "CASH" ? cashReceived : null,
        items: cart.map((item) => ({
          menuId: item.menuId,
          quantity: item.quantity,
          notes: item.notes,
        })),
      });

      if (paymentMethod === "QRIS") {
        const checkout = await paymentService.createSnapCheckout(createdOrder.id);
        clearCart();
        closeOrderModal();
        notifyOrderCreated();
        await paymentService.openSnap(checkout, {
          onSuccess: () => { void syncQrisStatus(createdOrder!.id, true); },
          onPending: () => { void syncQrisStatus(createdOrder!.id, false); },
          onError: () => { void syncQrisStatus(createdOrder!.id, false); },
          onClose: notifyOrderCreated,
        });
        return;
      }

      clearCart();
      closeOrderModal();
      notifyOrderCreated();

      // Pencetakan mengikuti pengaturan printer.
      triggerPrintReceipt(createdOrder);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Gagal membuat pesanan.";
      if (createdOrder) {
        clearCart();
        closeOrderModal();
        notifyOrderCreated();
        window.alert("Pesanan tersimpan, tetapi pembayaran QRIS belum bisa dibuka. Periksa pengaturan Midtrans lalu lanjutkan dari Riwayat Transaksi.");
      } else {
        setErrorMsg(msg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const syncQrisStatus = async (orderId: string, printReceipt: boolean) => {
    try {
      const updatedOrder = await paymentService.syncOrderStatus(orderId);
      notifyOrderCreated();
      if (printReceipt && updatedOrder.paymentStatus === "PAID") triggerPrintReceipt(updatedOrder);
    } catch {
      notifyOrderCreated();
      if (printReceipt) window.alert("Pembayaran sedang diverifikasi. Status terbaru dapat dilihat di Riwayat Transaksi.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div className="bg-[#FAF4EB] w-full max-w-265 rounded-4xl shadow-2xl border border-[#E5D7C6] p-7 relative max-h-[92vh] flex flex-col">
        {/* Tombol Close X di kanan atas */}
        <button
          type="button"
          onClick={closeOrderModal}
          className="absolute right-6 top-5 w-9 h-9 rounded-full flex items-center justify-center text-[#5C341E] hover:bg-[#EADDCF] transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 overflow-hidden flex-1">
          {/* KOLOM KIRI (7 kolom): Daftar Menu Tanpa Foto */}
          <div className="lg:col-span-7 flex flex-col min-h-0">
            <div className="flex flex-wrap items-center justify-between gap-3 pr-6">
              <div>
                <h2 className="font-heading text-3xl font-bold text-[#24160F]">
                  Tambah Order
                </h2>
                <p className="text-xs text-[#7C6A5E] mt-0.5">{todayFormatted}</p>
              </div>

              {/* Search Input */}
              <div className="relative w-64">
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Cari makanan atau minuman..."
                  className="w-full h-10 pl-4 pr-9 rounded-full bg-white border border-[#E5D7C6] text-xs text-[#24160F] placeholder:text-[#9E8E82] focus:outline-none focus:border-[#C85A17]"
                />
                <Search className="w-4 h-4 text-[#7C6A5E] absolute right-3.5 top-1/2 -translate-y-1/2" />
              </div>
            </div>

            {/* Filter Kategori Pill */}
            <div className="flex items-center gap-2 flex-wrap mt-4 pb-2">
              <button
                type="button"
                onClick={() => setSelectedCategory("all")}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                  selectedCategory === "all"
                    ? "bg-[#5C341E] text-white"
                    : "bg-white text-[#24160F] border border-[#E5D7C6] hover:bg-[#F3E9DC]"
                }`}
              >
                Semua
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                    selectedCategory === cat.id
                      ? "bg-[#5C341E] text-white"
                      : "bg-white text-[#24160F] border border-[#E5D7C6] hover:bg-[#F3E9DC]"
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>

            {/* Grid Kartu Menu (Klik kartu langsung tambah ke pesanan, tanpa foto) */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5 mt-3 overflow-y-auto pr-1 pb-2">
              {menus.map((menu) => {
                const qty = getItemQuantityInCart(menu.id);
                return (
                  <div
                    key={menu.id}
                    onClick={() => addToCart(menu)}
                    className="relative bg-[#F3E9DC] hover:bg-[#EBDEC9] active:scale-[0.98] transition-all rounded-2xl p-4 flex flex-col justify-between min-h-29.5 cursor-pointer border border-[#E5D7C6]/80 select-none"
                  >
                    {/* Badge +1 / +2 di sudut kanan atas */}
                    {qty > 0 && (
                      <span className="absolute -top-2 -right-2 bg-[#C85A17] text-white text-[11px] font-bold px-2 py-0.5 rounded-full shadow">
                        +{qty}
                      </span>
                    )}

                    <p className="font-semibold text-sm text-[#24160F] leading-snug">
                      {menu.name}
                    </p>

                    <div className="flex items-center justify-between mt-4">
                      <span className="text-xs font-bold text-[#24160F]">
                        {formatRupiah(menu.price)}
                      </span>
                      <span className="w-7 h-7 rounded-full bg-[#C85A17] text-white flex items-center justify-center shadow-xs">
                        <Plus className="w-4 h-4" />
                      </span>
                    </div>
                  </div>
                );
              })}

              {menus.length === 0 && (
                <div className="col-span-3 py-12 text-center text-sm text-[#7C6A5E]">
                  Menu tidak ditemukan atau sedang habis.
                </div>
              )}
            </div>
          </div>

          {/* KOLOM KANAN (5 kolom): Detail Pesanan & Pembayaran */}
          <div className="lg:col-span-5 bg-white rounded-3xl p-5 border border-[#E5D7C6] shadow-sm flex flex-col justify-between min-h-0 mt-4 lg:mt-6">
            <div className="flex flex-col min-h-0 flex-1">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-lg text-[#24160F]">
                  Detail Pesanan
                </h3>
              </div>

              {/* Toggle Dine In / Take Away */}
              <div className="grid grid-cols-2 bg-[#FAF4EB] p-1 rounded-full border border-[#E5D7C6] mt-3">
                <button
                  type="button"
                  onClick={() => setOrderType("DINE_IN")}
                  className={`py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                    orderType === "DINE_IN"
                      ? "bg-[#5C341E] text-white"
                      : "text-[#24160F]"
                  }`}
                >
                  Dine In
                </button>
                <button
                  type="button"
                  onClick={() => setOrderType("TAKE_AWAY")}
                  className={`py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                    orderType === "TAKE_AWAY"
                      ? "bg-[#5C341E] text-white"
                      : "text-[#24160F]"
                  }`}
                >
                  Take Away
                </button>
              </div>

              {/* Metode pembayaran yang aktif di pengaturan */}
              <div className="flex items-center justify-between mt-3 px-3 py-1.5 rounded-full border border-[#E5D7C6] bg-[#FAF4EB]/60">
                <span className="text-xs font-medium text-[#24160F]">
                  Metode Pembayaran
                </span>
                <div className="flex items-center gap-1">
                  {(["CASH", "QRIS"] as const)
                    .filter((method) => paymentAvailability[method])
                    .map((method) => (
                      <button
                        key={method}
                        type="button"
                        onClick={() => {
                          setPaymentMethod(method);
                        }}
                        className={`px-3 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                          paymentMethod === method
                            ? "bg-[#C85A17] text-white"
                            : "text-[#7C6A5E] hover:text-[#24160F]"
                        }`}
                      >
                        {paymentLabels[method]}
                      </button>
                    ))}
                </div>
              </div>

              {/* List Item Keranjang */}
              <div className="mt-3 flex-1 overflow-y-auto space-y-3 pr-1 border-b border-[#E5D7C6] pb-3">
                {cart.length === 0 ? (
                  <div className="h-32 flex items-center justify-center text-xs text-[#7C6A5E]">
                    Klik kartu menu di sebelah kiri untuk menambah pesanan
                  </div>
                ) : (
                  cart.map((item) => (
                    <div key={item.menuId} className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="text-xs">
                          <p className="font-semibold text-[#24160F]">
                            <span className="font-bold mr-1">
                              {item.quantity}x
                            </span>
                            {item.name}
                          </p>
                          <p className="font-bold text-[#24160F] pl-4 mt-0.5">
                            {formatRupiah(item.price * item.quantity)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.menuId)}
                          className="text-red-500 hover:text-red-700 p-1 cursor-pointer"
                          title="Hapus item"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <input
                        type="text"
                        value={item.notes}
                        onChange={(e) =>
                          updateNotes(item.menuId, e.target.value)
                        }
                        placeholder="Catatan : (contoh: es sedikit)"
                        className="w-full h-7 px-3 rounded-full border border-[#E5D7C6] text-[11px] text-[#24160F] placeholder:text-[#9E8E82] focus:outline-none focus:border-[#C85A17]"
                      />
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Ringkasan Harga, Kalkulasi Tunai & Tombol Aksi */}
            <div className="pt-3 space-y-2">
              {errorMsg && (
                <p className="text-[11px] text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-1.5">
                  {errorMsg}
                </p>
              )}

              <div className="flex justify-between text-xs text-[#5C341E]">
                <span>Subtotal</span>
                <span className="font-medium">{formatRupiah(subtotal)}</span>
              </div>
              {serviceChargeRate > 0 && (
                <div className="flex justify-between text-xs text-[#5C341E]">
                  <span>Biaya layanan ({serviceChargeRate}%)</span>
                  <span className="font-medium">{formatRupiah(serviceChargeAmount)}</span>
                </div>
              )}
              {taxRate > 0 && (
                <div className="flex justify-between text-xs text-[#5C341E]">
                  <span>Pajak ({taxRate}%)</span>
                  <span className="font-medium">{formatRupiah(taxAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-bold text-[#24160F] pt-1">
                <span>Total</span>
                <span>{formatRupiah(totalAmount)}</span>
              </div>

              {/* Khusus Pembayaran TUNAI: Input Uang Diterima & Kembalian Otomatis */}
              {paymentMethod === "CASH" && (
                <div className="space-y-1.5 pt-1 border-t border-dashed border-[#E5D7C6]">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-[#5C341E] font-medium">
                      Uang diterima
                    </span>
                    <input
                      type="number"
                      min={0}
                      step={1000}
                      value={cashReceived || ""}
                      onChange={(e) =>
                        setCashReceived(Number(e.target.value) || 0)
                      }
                      placeholder="0"
                      className="w-32 h-8 px-3 text-right font-bold rounded-full border border-[#E5D7C6] bg-[#FAF4EB] text-[#24160F] focus:outline-none focus:border-[#C85A17]"
                    />
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-[#5C341E]">Kembalian</span>
                    <span
                      className={`font-bold ${
                        cashReceived >= totalAmount
                          ? "text-emerald-700"
                          : "text-red-600"
                      }`}
                    >
                      {cashReceived >= totalAmount
                        ? formatRupiah(changeAmount)
                        : `Kurang ${formatRupiah(totalAmount - cashReceived)}`}
                    </span>
                  </div>
                </div>
              )}

              {/* Tombol Aksi Sesuai Aturan User */}
              <div className="pt-2 space-y-2">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleCreateOrder}
                  className="w-full h-10 rounded-full bg-[#C85A17] hover:bg-[#B04C10] disabled:opacity-60 text-white font-semibold text-xs shadow-sm transition-colors cursor-pointer"
                >
                  {submitting ? "Memproses..." : paymentMethod === "QRIS" ? "Lanjut ke QRIS" : "Buat Pesanan"}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

    </div>
  );
}
