import { useEffect, useState } from "react";
import { menuService } from "@/services/menu.service";
import { Category, MenuItem } from "@/types/menu.types";
import { menuFormSchema } from "@/schemas/menu.schema";
import { formatRupiah } from "@/lib/formatCurrency";
import { useDebounce } from "@/hooks/useDebounce";
import { Search, Plus, Coffee, ChevronLeft, ChevronRight } from "lucide-react";

const ITEMS_PER_PAGE = 6;

export default function MenuPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [menus, setMenus] = useState<MenuItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchTerm, setSearchTerm] = useState<string>("");
  const debouncedSearch = useDebounce(searchTerm, 300);

  const [currentPage, setCurrentPage] = useState<number>(1);
  const [selectedMenu, setSelectedMenu] = useState<MenuItem | null>(null);
  const [isCreatingNew, setIsCreatingNew] = useState<boolean>(false);

  // State Form Detail / Tambah Menu
  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [price, setPrice] = useState<number>(0);
  const [description, setDescription] = useState("");
  const [isAvailable, setIsAvailable] = useState(true);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    try {
      const [cats, menuList] = await Promise.all([
        menuService.getCategories(),
        menuService.getMenus({
          categoryId: selectedCategory,
          search: debouncedSearch,
        }),
      ]);
      setCategories(cats);
      setMenus(menuList);

      if (!isCreatingNew) {
        if (selectedMenu) {
          const updatedSelected = menuList.find((m) => m.id === selectedMenu.id);
          if (updatedSelected) {
            fillFormFromMenu(updatedSelected);
          } else if (menuList.length > 0) {
            fillFormFromMenu(menuList[0]);
          }
        } else if (menuList.length > 0) {
          fillFormFromMenu(menuList[0]);
        }
      }
    } catch {
      setFeedback({ type: "err", text: "Gagal memuat daftar menu." });
    }
  };

  const fillFormFromMenu = (menu: MenuItem) => {
    setIsCreatingNew(false);
    setSelectedMenu(menu);
    setName(menu.name);
    setCategoryId(menu.categoryId);
    setPrice(menu.price);
    setDescription(menu.description || "");
    setIsAvailable(menu.isAvailable);
  };

  const handleStartNewMenu = () => {
    setIsCreatingNew(true);
    setSelectedMenu(null);
    setFeedback(null);
    setName("");
    setCategoryId(categories[0]?.id || "");
    setPrice(18000);
    setDescription("");
    setIsAvailable(true);
  };

  useEffect(() => {
    setCurrentPage(1);
    loadData();
  }, [selectedCategory, debouncedSearch]);

  const handleToggleRowAvailability = async (
    e: React.MouseEvent,
    menu: MenuItem
  ) => {
    e.stopPropagation();
    try {
      const updated = await menuService.toggleAvailability(
        menu.id,
        !menu.isAvailable
      );
      setMenus((prev) =>
        prev.map((m) => (m.id === updated.id ? updated : m))
      );
      if (selectedMenu?.id === updated.id) {
        setIsAvailable(updated.isAvailable);
        setSelectedMenu(updated);
      }
    } catch {
      setFeedback({ type: "err", text: "Gagal mengubah status menu." });
    }
  };

  const handleSaveMenu = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const parsed = menuFormSchema.safeParse({
      name,
      categoryId,
      price,
      description,
      isAvailable,
    });

    if (!parsed.success) {
      setFeedback({
        type: "err",
        text: parsed.error.issues[0]?.message || "Data menu tidak valid.",
      });
      return;
    }

    setSaving(true);
    try {
      if (isCreatingNew) {
        const created = await menuService.createMenu(parsed.data);
        setFeedback({ type: "ok", text: "Menu baru berhasil ditambahkan!" });
        setIsCreatingNew(false);
        await loadData();
        fillFormFromMenu(created);
      } else if (selectedMenu) {
        const updated = await menuService.updateMenu(
          selectedMenu.id,
          parsed.data
        );
        setFeedback({ type: "ok", text: "Perubahan menu disimpan!" });
        await loadData();
        fillFormFromMenu(updated);
      }
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Gagal menyimpan menu.";
      setFeedback({ type: "err", text: msg });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteMenu = async () => {
    if (!selectedMenu) return;
    if (!window.confirm(`Hapus menu "${selectedMenu.name}"?`)) return;

    try {
      await menuService.deleteMenu(selectedMenu.id);
      setSelectedMenu(null);
      setFeedback({ type: "ok", text: "Menu berhasil dihapus." });
      await loadData();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Gagal menghapus menu.";
      setFeedback({ type: "err", text: msg });
    }
  };

  // Pagination calculation
  const totalPages = Math.max(1, Math.ceil(menus.length / ITEMS_PER_PAGE));
  const paginatedMenus = menus.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* KOLOM TENGAH (8 kolom): Daftar Menu */}
      <div className="xl:col-span-8 space-y-5">
        <h1 className="font-heading text-4xl font-bold text-[#24160F]">
          Manajemen Menu
        </h1>

        {/* Baris Search & Tombol + Tambah Menu */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-60">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Cari menu atau kategori..."
              className="w-full h-11 pl-4 pr-10 rounded-full bg-white border border-[#E5D7C6] text-sm text-[#24160F] placeholder:text-[#9E8E82] focus:outline-none focus:border-[#C85A17]"
            />
            <Search className="w-4 h-4 text-[#7C6A5E] absolute right-4 top-1/2 -translate-y-1/2" />
          </div>

          <button
            type="button"
            onClick={handleStartNewMenu}
            className="h-11 px-5 rounded-full bg-[#C85A17] hover:bg-[#B04C10] text-white text-sm font-semibold flex items-center gap-2 shadow-sm transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Menu</span>
          </button>
        </div>

        {/* Filter Pill Kategori */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={() => setSelectedCategory("all")}
            className={`px-5 py-1.5 rounded-full text-sm font-semibold transition-all cursor-pointer ${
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
              className={`px-5 py-1.5 rounded-full text-sm font-semibold transition-all cursor-pointer ${
                selectedCategory === cat.id
                  ? "bg-[#5C341E] text-white"
                  : "bg-white text-[#24160F] border border-[#E5D7C6] hover:bg-[#F3E9DC]"
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Tabel Menu */}
        <div className="space-y-2.5">
          {/* Header Kolom */}
          <div className="grid grid-cols-12 px-4 py-2 text-xs font-bold text-[#24160F] border-b border-[#E5D7C6]">
            <div className="col-span-5">Menu</div>
            <div className="col-span-3">Kategori</div>
            <div className="col-span-2">Harga</div>
            <div className="col-span-2 text-right pr-2">Status</div>
          </div>

          {/* Baris Menu */}
          {paginatedMenus.map((menu) => {
            const isSelected = !isCreatingNew && selectedMenu?.id === menu.id;
            return (
              <div
                key={menu.id}
                onClick={() => fillFormFromMenu(menu)}
                className={`grid grid-cols-12 items-center px-4 py-2.5 rounded-2xl transition-all cursor-pointer ${
                  isSelected
                    ? "bg-[#F3E9DC] border-2 border-[#C85A17] shadow-xs"
                    : "bg-white/75 hover:bg-white border border-[#E5D7C6]"
                }`}
              >
                {/* Kolom Menu + Thumbnail */}
                <div className="col-span-5 flex items-center gap-3 min-w-0 pr-2">
                  <div className="w-11 h-11 rounded-xl bg-[#3A2418] text-[#E6C5A3] flex items-center justify-center shrink-0 overflow-hidden">
                    {menu.imageUrl ? (
                      <img
                        src={menu.imageUrl}
                        alt={menu.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Coffee className="w-5 h-5" />
                    )}
                  </div>
                  <span className="font-semibold text-sm text-[#24160F] truncate">
                    {menu.name}
                  </span>
                </div>

                {/* Kolom Kategori */}
                <div className="col-span-3 text-sm text-[#5C341E]">
                  {menu.category.name}
                </div>

                {/* Kolom Harga */}
                <div className="col-span-2 text-sm font-bold text-[#24160F]">
                  {formatRupiah(menu.price)}
                </div>

                {/* Kolom Switch Status */}
                <div className="col-span-2 flex flex-col items-end">
                  <button
                    type="button"
                    onClick={(e) => handleToggleRowAvailability(e, menu)}
                    className={`w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer ${
                      menu.isAvailable ? "bg-[#4A7C59]" : "bg-[#C7C2BD]"
                    }`}
                  >
                    <div
                      className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                        menu.isAvailable ? "translate-x-5" : "translate-x-0"
                      }`}
                    />
                  </button>
                  <span className="text-[11px] font-medium text-[#5C341E] mt-0.5">
                    {menu.isAvailable ? "Tersedia" : "Habis"}
                  </span>
                </div>
              </div>
            );
          })}

          {paginatedMenus.length === 0 && (
            <div className="bg-white rounded-2xl p-8 text-center text-sm text-[#7C6A5E] border border-[#E5D7C6]">
              Tidak ada menu yang sesuai pencarian.
            </div>
          )}
        </div>

        {/* Footer Pagination */}
        <div className="flex items-center justify-between pt-2 text-xs text-[#5C341E]">
          <span>
            Menampilkan {paginatedMenus.length} dari {menus.length} menu
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-white disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            {Array.from({ length: totalPages }, (_, idx) => idx + 1).map(
              (page) => (
                <button
                  key={page}
                  type="button"
                  onClick={() => setCurrentPage(page)}
                  className={`w-7 h-7 rounded-lg font-semibold cursor-pointer ${
                    currentPage === page
                      ? "bg-[#5C341E] text-white"
                      : "text-[#24160F] hover:bg-white"
                  }`}
                >
                  {page}
                </button>
              )
            )}
            <button
              type="button"
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-white disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* KOLOM KANAN (4 kolom): Panel Detail Menu / Form Tambah Menu */}
      <div className="xl:col-span-4 bg-white rounded-3xl p-6 border border-[#E5D7C6] shadow-sm">
        <h2 className="font-bold text-xl text-[#24160F] mb-5">
          {isCreatingNew ? "Tambah Menu Baru" : "Detail Menu"}
        </h2>

        <form onSubmit={handleSaveMenu} className="space-y-4">
          {feedback && (
            <div
              className={`p-3 rounded-xl text-xs font-medium ${
                feedback.type === "ok"
                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                  : "bg-red-50 text-red-700 border border-red-200"
              }`}
            >
              {feedback.text}
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#5C341E]">
              Nama Menu
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Kopi Susu Gula Aren"
              className="w-full h-10 px-3.5 rounded-xl border border-[#E5D7C6] bg-[#FAF4EB]/40 text-sm text-[#24160F] focus:outline-none focus:border-[#C85A17]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#5C341E]">
              Kategori
            </label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full h-10 px-3.5 rounded-xl border border-[#E5D7C6] bg-[#FAF4EB]/40 text-sm text-[#24160F] focus:outline-none focus:border-[#C85A17]"
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#5C341E]">
              Harga (Rp)
            </label>
            <input
              type="number"
              min={500}
              step={500}
              value={price || ""}
              onChange={(e) => setPrice(Number(e.target.value) || 0)}
              className="w-full h-10 px-3.5 rounded-xl border border-[#E5D7C6] bg-[#FAF4EB]/40 text-sm font-semibold text-[#24160F] focus:outline-none focus:border-[#C85A17]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#5C341E]">
              Deskripsi
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Deskripsi singkat menu..."
              className="w-full p-3.5 rounded-xl border border-[#E5D7C6] bg-[#FAF4EB]/40 text-sm text-[#24160F] focus:outline-none focus:border-[#C85A17]"
            />
          </div>

          <div className="flex items-center justify-between pt-1">
            <span className="text-sm font-semibold text-[#24160F]">Status</span>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setIsAvailable(!isAvailable)}
                className={`w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer ${
                  isAvailable ? "bg-[#4A7C59]" : "bg-[#C7C2BD]"
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
                    isAvailable ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
              <span className="text-sm font-medium text-[#24160F]">
                {isAvailable ? "Tersedia" : "Habis"}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-4">
            {!isCreatingNew && selectedMenu ? (
              <button
                type="button"
                onClick={handleDeleteMenu}
                className="h-10 rounded-full border border-[#B95B4A] text-[#B95B4A] hover:bg-red-50 text-xs font-semibold transition-colors cursor-pointer"
              >
                Hapus Menu
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  menus.length > 0 && fillFormFromMenu(menus[0])
                }
                className="h-10 rounded-full border border-[#E5D7C6] text-[#24160F] hover:bg-[#FAF4EB] text-xs font-semibold transition-colors cursor-pointer"
              >
                Batal
              </button>
            )}

            <button
              type="submit"
              disabled={saving}
              className="h-10 rounded-full bg-[#C85A17] hover:bg-[#B04C10] text-white text-xs font-semibold shadow-sm transition-colors cursor-pointer"
            >
              {saving
                ? "Menyimpan..."
                : isCreatingNew
                ? "Simpan Menu"
                : "Simpan Perubahan"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
