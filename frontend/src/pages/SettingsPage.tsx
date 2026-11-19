import { FormEvent, ReactNode, useEffect, useState } from "react";
import { CreditCard, LockKeyhole, Printer, ReceiptText } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useAuth } from "@/hooks/useAuth";
import { changePasswordFormSchema, paymentSettingsSchema, printerSettingsSchema, taxSettingsSchema } from "@/schemas/settings.schema";
import { authService } from "@/services/auth.service";
import { settingsService } from "@/services/settings.service";
import { CafeSettings, CafeSettingsPatch } from "@/types/app.types";

const TABS = [
  { id: "printer", label: "Printer", icon: Printer },
  { id: "tax", label: "Pajak & Biaya", icon: ReceiptText },
  { id: "payments", label: "Pembayaran", icon: CreditCard },
  { id: "security", label: "Keamanan", icon: LockKeyhole },
] as const;
type TabId = (typeof TABS)[number]["id"];
const inputClass = "mt-1 h-10 w-full rounded-lg border border-[#D8C6B3] bg-white px-3 text-sm text-[#24160F] outline-none focus:border-[#C85A17] focus:ring-2 focus:ring-[#C85A17]/15";
const labelClass = "text-sm font-medium text-[#5C341E]";

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className={`${labelClass} block`}>{label}{children}</label>;
}

export default function SettingsPage() {
  const { user } = useAuth();
  const [draft, setDraft] = useState<CafeSettings | null>(null);
  const [activeTab, setActiveTab] = useState<TabId>("printer");
  const [password, setPassword] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    settingsService.getSettings()
      .then((value) => { if (active) setDraft(value); })
      .catch(() => { if (active) setError("Pengaturan tidak dapat dimuat."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  function update<K extends keyof CafeSettings>(key: K, value: CafeSettings[K]) {
    setDraft((current) => current ? { ...current, [key]: value } : current);
  }

  async function savePatch(patch: CafeSettingsPatch) {
    setSaving(true); setError(""); setMessage("");
    try {
      const updated = await settingsService.updateSettings(patch);
      setDraft(updated); setMessage("Perubahan tersimpan.");
      window.dispatchEvent(new Event("kopiria:settings-updated"));
    } catch (requestError) {
      const apiMessage = (requestError as { response?: { data?: { message?: string } } }).response?.data?.message;
      setError(apiMessage || "Pengaturan gagal disimpan.");
    } finally { setSaving(false); }
  }

  async function saveSection(event: FormEvent) {
    event.preventDefault();
    if (!draft) return;
    let patch: CafeSettingsPatch = {};
    if (activeTab === "printer") {
      const result = printerSettingsSchema.safeParse({ printerName: draft.printerName, paperWidth: draft.paperWidth, autoPrintReceipt: draft.autoPrintReceipt });
      if (!result.success) { setError(result.error.issues[0]?.message ?? "Periksa pengaturan printer."); return; }
      patch = result.data;
    } else if (activeTab === "tax") {
      const result = taxSettingsSchema.safeParse({ taxEnabled: draft.taxEnabled, taxPercentage: draft.taxPercentage, serviceCharge: draft.serviceCharge });
      if (!result.success) { setError(result.error.issues[0]?.message ?? "Periksa pajak dan biaya."); return; }
      patch = result.data;
    } else if (activeTab === "payments") {
      const result = paymentSettingsSchema.safeParse({ cashEnabled: draft.cashEnabled, qrisEnabled: draft.qrisEnabled });
      if (!result.success) { setError(result.error.issues[0]?.message ?? "Aktifkan minimal satu metode pembayaran."); return; }
      patch = result.data;
    }
    await savePatch(patch);
  }

  async function changePassword(event: FormEvent) {
    event.preventDefault();
    const result = changePasswordFormSchema.safeParse(password);
    if (!result.success) { setError(result.error.issues[0]?.message ?? "Periksa password."); return; }
    setSaving(true); setError(""); setMessage("");
    try {
      await authService.changePassword(result.data);
      setPassword({ currentPassword: "", newPassword: "", confirmPassword: "" });
      setMessage("Password berhasil diperbarui.");
    } catch (requestError) {
      const apiMessage = (requestError as { response?: { data?: { message?: string } } }).response?.data?.message;
      setError(apiMessage || "Password gagal diperbarui.");
    } finally { setSaving(false); }
  }

  function content() {
    if (activeTab === "security") return <div className="space-y-5">
      <div className="rounded-xl bg-[#FAF4EB] p-4 text-sm"><p className="font-semibold text-[#24160F]">{user?.name}</p><p className="mt-1 text-[#5C341E]">{user?.email}</p><p className="mt-1 text-xs text-[#7C6A5E]">{user?.role === "ADMIN" ? "Admin" : "Kasir"}</p></div>
      <form className="space-y-4" onSubmit={changePassword}>
        <Field label="Password saat ini"><Input autoComplete="current-password" className={inputClass} onChange={(event) => setPassword({ ...password, currentPassword: event.target.value })} type="password" value={password.currentPassword} /></Field>
        <div className="grid gap-4 md:grid-cols-2"><Field label="Password baru"><Input autoComplete="new-password" className={inputClass} onChange={(event) => setPassword({ ...password, newPassword: event.target.value })} type="password" value={password.newPassword} /></Field><Field label="Ulangi password baru"><Input autoComplete="new-password" className={inputClass} onChange={(event) => setPassword({ ...password, confirmPassword: event.target.value })} type="password" value={password.confirmPassword} /></Field></div>
        <button className="h-10 rounded-full bg-[#C85A17] px-5 text-sm font-semibold text-white hover:bg-[#B04C10] disabled:opacity-50" disabled={saving} type="submit">{saving ? "Menyimpan..." : "Perbarui password"}</button>
      </form>
    </div>;
    if (!draft) return null;

    return <form className="space-y-4" onSubmit={saveSection}>
      {activeTab === "printer" && <>
        <Field label="Nama printer"><Input className={inputClass} value={draft.printerName} onChange={(event) => update("printerName", event.target.value)} /></Field>
        <Field label="Lebar kertas"><select className={inputClass} value={draft.paperWidth} onChange={(event) => update("paperWidth", event.target.value as "58mm" | "80mm")}><option value="58mm">58 mm</option><option value="80mm">80 mm</option></select></Field>
        <label className="flex items-center justify-between rounded-xl bg-[#FAF4EB] p-4 text-sm"><span>Cetak struk otomatis</span><Switch checked={draft.autoPrintReceipt} onCheckedChange={(value) => update("autoPrintReceipt", value)} /></label>
      </>}
      {activeTab === "tax" && <>
        <label className="flex items-center justify-between rounded-xl bg-[#FAF4EB] p-4 text-sm"><span>Pajak aktif</span><Switch checked={draft.taxEnabled} onCheckedChange={(value) => update("taxEnabled", value)} /></label>
        <div className="grid gap-4 md:grid-cols-2"><Field label="Pajak (%)"><Input className={inputClass} type="number" min="0" max="100" value={draft.taxPercentage} onChange={(event) => update("taxPercentage", Number(event.target.value))} /></Field><Field label="Biaya layanan (%)"><Input className={inputClass} type="number" min="0" max="100" value={draft.serviceCharge} onChange={(event) => update("serviceCharge", Number(event.target.value))} /></Field></div>
      </>}
      {activeTab === "payments" && <>
        {([ ["cashEnabled", "Tunai"], ["qrisEnabled", "QRIS"] ] as const).map(([key, label]) => <label className="flex items-center justify-between rounded-xl border border-[#EFE4D6] p-4 text-sm" key={key}><span>{label}</span><Switch checked={draft[key]} onCheckedChange={(value) => update(key, value)} /></label>)}
      </>}
      <button className="h-10 rounded-full bg-[#C85A17] px-5 text-sm font-semibold text-white hover:bg-[#B04C10] disabled:opacity-50" disabled={saving} type="submit">{saving ? "Menyimpan..." : "Simpan perubahan"}</button>
    </form>;
  }

  return <div className="space-y-5">
    <header><h1 className="font-heading text-4xl font-bold text-[#24160F]">Pengaturan</h1><p className="mt-1.5 text-sm text-[#7C6A5E]">Kelola printer, pajak, pembayaran, dan akun.</p></header>
    {error && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">{error}</div>}
    {message && <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800" role="status">{message}</div>}
    {loading ? <div className="rounded-2xl border border-[#E5D7C6] bg-white p-6 text-sm text-[#7C6A5E]">Memuat pengaturan...</div> : <>
      <nav aria-label="Kategori pengaturan" className="flex flex-wrap gap-2">{TABS.map((tab) => { const Icon = tab.icon; return <button aria-current={activeTab === tab.id ? "page" : undefined} className={`inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm font-semibold ${activeTab === tab.id ? "bg-[#5C341E] text-white" : "border border-[#D8C6B3] bg-white text-[#5C341E] hover:bg-[#FAF4EB]"}`} key={tab.id} onClick={() => { setActiveTab(tab.id); setError(""); setMessage(""); }} type="button"><Icon className="h-4 w-4" />{tab.label}</button>; })}</nav>
      <section className="rounded-2xl border border-[#E5D7C6] bg-white p-5 shadow-sm md:p-6"><h2 className="mb-5 font-heading text-2xl font-bold text-[#24160F]">{TABS.find((tab) => tab.id === activeTab)?.label}</h2>{content()}</section>
    </>}
  </div>;
}
