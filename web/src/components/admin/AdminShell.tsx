"use client";
import { motion } from "motion/react";
import { Activity, Calculator, GalleryHorizontal, ClipboardList, ExternalLink, Gauge, Image as ImageIcon, LogOut, Package, Settings, Store, Tags } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { AdminDataProvider, useAdmin } from "./AdminData";
import { AvisosAdmin } from "./AvisosAdmin";

const NAV = [
  ["/admin", "Inicio y escaneo", Gauge],
  ["/admin/productos", "Productos", Package],
  ["/admin/precios", "Precios y promos", Tags],
  ["/admin/en-vivo", "En vivo", Activity],
  ["/admin/pedidos", "Pedidos", ClipboardList],
  ["/admin/calculadora", "Calculadora de pedido", Calculator],
  ["/admin/promos", "Estudio de promos IA", ImageIcon],
  ["/admin/portada", "Portada", GalleryHorizontal],
  ["/admin/negocio", "Mi negocio y logo", Store],
  ["/admin/ajustes", "Ajustes", Settings],
] as const;

function Brand() {
  const { A } = useAdmin();
  return (
    <div className="flex items-center gap-2.5 px-2 pb-5">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {A?.logo ? <img src={A.logo} alt="" className="h-9 max-w-[110px] rounded-md bg-white object-contain p-0.5" /> : null}
      <div className="leading-tight">
        <div className="font-display text-[15px] font-extrabold tracking-[.12em]">{A?.nombre || "…"}</div>
        <small className="text-[11px] text-neutral-400">Administrador</small>
      </div>
    </div>
  );
}

export function AdminShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const logout = async () => { await fetch("/api/admin/login", { method: "DELETE" }); location.href = "/admin/login"; };
  return (
    <AdminDataProvider>
      <div className="min-h-dvh bg-neutral-100 text-neutral-900 lg:grid lg:grid-cols-[250px_1fr]">
        <aside className="sticky top-0 z-30 flex flex-col bg-neutral-950 p-3 text-white lg:h-dvh lg:p-4">
          <div className="hidden lg:block"><Brand /></div>
          <nav className="no-scrollbar flex gap-1 overflow-x-auto lg:flex-col">
            {NAV.map(([href, label, I]) => {
              const on = href === "/admin" ? path === "/admin" : path.startsWith(href);
              return (
                <Link key={href} href={href} className={`relative flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] font-medium transition-colors ${on ? "text-white" : "text-neutral-400 hover:text-white"}`}>
                  {on && <motion.span layoutId="nav" className="absolute inset-0 rounded-xl bg-white/10" transition={{ type: "spring", damping: 28, stiffness: 380 }} />}
                  <I size={18} className="relative" /><span className="relative">{label}</span>
                </Link>
              );
            })}
            <span className="lg:hidden"><AvisosAdmin compacto /></span>
          </nav>
          <div className="mt-auto hidden gap-2 pt-4 lg:grid">
            <AvisosAdmin />
            <a href="/" target="_blank" className="flex items-center justify-center gap-2 rounded-xl bg-white/10 py-2.5 text-sm font-semibold hover:bg-white/15">Ver mi catálogo <ExternalLink size={15} /></a>
            <button onClick={logout} className="flex items-center justify-center gap-2 rounded-xl py-2 text-sm text-neutral-400 hover:text-white"><LogOut size={15} />Cerrar sesión</button>
          </div>
        </aside>
        <main className="mx-auto w-full max-w-[1200px] p-4 pb-16 md:p-8">{children}</main>
      </div>
    </AdminDataProvider>
  );
}
