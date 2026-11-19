import { NavLink } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import {
  LayoutGrid,
  History,
  UtensilsCrossed,
  FileText,
  Settings,
  User,
  LogOut,
  Coffee,
} from "lucide-react";

export function Sidebar() {
  const { user, logout } = useAuth();

  const navItems = [
    { to: "/dashboard", label: "Dashboard", icon: LayoutGrid },
    { to: "/transactions", label: "Riwayat Transaksi", icon: History },
    { to: "/menus", label: "Manajemen Menu", icon: UtensilsCrossed },
    { to: "/reports", label: "Laporan", icon: FileText },
    { to: "/settings", label: "Pengaturan", icon: Settings },
  ];

  return (
    <aside className="w-58.75 shrink-0 bg-[#24160F] text-[#E6DDD5] flex flex-col justify-between min-h-screen select-none">
      {/* Bagian Atas: Logo Kopiria */}
      <div>
        <div className="pt-7 pb-6 px-6 flex flex-col items-center">
          <div className="w-14 h-14 rounded-full bg-[#3A2418] border border-[#5C341E] flex items-center justify-center mb-2.5 shadow-inner">
            <Coffee className="w-7 h-7 text-[#E6C5A3]" />
          </div>
          <span className="font-heading text-2xl font-bold text-white tracking-wide">
            Kopiria
          </span>
        </div>

        {/* Menu Navigasi */}
        <nav className="px-3.5 space-y-1.5 mt-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                    isActive
                      ? "bg-[#C85A17] text-white shadow-sm font-semibold"
                      : "text-[#CBBBA9] hover:bg-[#352117] hover:text-white"
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Bagian Bawah: Info Kasir & Logout */}
      <div className="p-4 border-t border-[#3A2418]">
        <div className="flex items-center justify-between px-2 py-1.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full bg-[#3A2418] flex items-center justify-center shrink-0">
              <User className="w-4 h-4 text-[#E6C5A3]" />
            </div>
            <span className="text-sm font-medium text-white truncate">
              Kasir: {user?.name || "Budi"}
            </span>
          </div>
          <button
            type="button"
            onClick={logout}
            title="Keluar"
            className="p-1.5 rounded-lg text-[#CBBBA9] hover:text-white hover:bg-[#3A2418] transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
