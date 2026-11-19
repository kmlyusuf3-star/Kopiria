import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { loginFormSchema } from "@/schemas/auth.schema";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Coffee, Eye, EyeOff, Lock, User } from "lucide-react";

export default function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    const parsed = loginFormSchema.safeParse({ identifier, password });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message || "Input tidak valid");
      return;
    }

    setSubmitting(true);
    try {
      await login(parsed.data);
      navigate("/dashboard", { replace: true });
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Gagal masuk. Periksa email/username dan password.";
      setErrorMsg(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF4EB] flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-md border border-[#E5D7C6] overflow-hidden">
        {/* Header Kopiria Espresso */}
        <div className="bg-[#24160F] px-8 py-8 text-center">
          <div className="w-16 h-16 mx-auto rounded-full bg-[#3A2418] border border-[#5C341E] flex items-center justify-center mb-3">
            <Coffee className="w-8 h-8 text-[#E6C5A3]" />
          </div>
          <h1 className="text-3xl font-bold text-white tracking-wide">
            Kopiria
          </h1>
          <p className="text-xs text-[#CBBBA9] mt-1">
            Sistem Kasir &amp; Manajemen Kafe
          </p>
        </div>

        {/* Form Login */}
        <form onSubmit={handleSubmit} className="p-8 space-y-5">
          {errorMsg && (
            <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-sm">
              {errorMsg}
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="identifier" className="text-[#24160F] font-semibold">
              Email atau Username
            </Label>
            <div className="relative">
              <User className="w-4 h-4 text-[#7C6A5E] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <Input
                id="identifier"
                type="text"
                placeholder="budi atau budi@kopiria.id"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                className="pl-10 h-11 rounded-xl border-[#E5D7C6] bg-[#FAF4EB]/50 focus-visible:ring-[#C85A17]"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="password" className="text-[#24160F] font-semibold">
              Password
            </Label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#7C6A5E] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="Masukkan password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="pl-10 pr-10 h-11 rounded-xl border-[#E5D7C6] bg-[#FAF4EB]/50 focus-visible:ring-[#C85A17]"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#7C6A5E] hover:text-[#24160F]"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <Button
            type="submit"
            disabled={submitting}
            className="w-full h-11 rounded-full bg-[#C85A17] hover:bg-[#B04C10] text-white font-semibold text-base shadow-sm cursor-pointer"
          >
            {submitting ? "Memproses..." : "Masuk ke Kasir"}
          </Button>

          {/* Info Akun Demo */}
          <div className="pt-2 border-t border-[#E5D7C6] text-xs text-[#7C6A5E] space-y-1">
            <p className="font-semibold text-[#24160F]">Akun Tersedia:</p>
            <p>Kasir: <span className="font-mono text-[#24160F]">budi</span> / <span className="font-mono text-[#24160F]">kopiria123</span></p>
            <p>Admin: <span className="font-mono text-[#24160F]">admin</span> / <span className="font-mono text-[#24160F]">admin123</span></p>
          </div>
        </form>
      </div>
    </div>
  );
}