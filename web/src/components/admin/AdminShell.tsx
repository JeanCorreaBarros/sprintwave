"use client";
import { motion } from "motion/react";
import { Activity, BadgePercent, Megaphone, Calculator, Gift, ScanLine, ClipboardList, ExternalLink, GalleryHorizontal, PartyPopper, Contact, Gauge, Image as ImageIcon, Layers, Loader2, LogOut, Package, Settings, Store, Tags, Users } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { AdminDataProvider, useAdmin, type Yo } from "./AdminData";
import { AvisosAdmin } from "./AvisosAdmin";
import { useCambiosSinVer } from "./CambiosPrecio";
import { Campanita } from "./Campanita";

type Item = { href: string; label: string; I: typeof Gauge; grupo?: string };

// Menú del dueño (master): todo
const TENIS: Item[] = [
  { href: "/admin", label: "Inicio y escaneo", I: Gauge },
  { href: "/admin/productos", label: "Productos", I: Package },
  { href: "/admin/uno1", label: "1.1", I: ScanLine },
  { href: "/admin/precios", label: "Precios y promos", I: Tags },
  { href: "/admin/en-vivo", label: "En vivo", I: Activity },
  { href: "/admin/pedidos", label: "Pedidos", I: ClipboardList },
  { href: "/admin/clientes", label: "Clientes", I: Contact },
  { href: "/admin/calculadora", label: "Calculadora de pedido", I: Calculator },
  { href: "/admin/promos", label: "Estudio de promos IA", I: ImageIcon },
  { href: "/admin/ruleta", label: "Juegos: ruleta de premios", I: Gift },
  { href: "/admin/portada", label: "Portada", I: GalleryHorizontal },
  { href: "/admin/temporada", label: "Temporadas y festividades", I: PartyPopper },
];
const TIENDA: Item[] = [
  { href: "/admin/catalogos", label: "Catálogos y WhatsApp", I: Layers },
  { href: "/admin/usuarios", label: "Usuarios", I: Users },
  { href: "/admin/vendedores", label: "Vendedores", I: BadgePercent },
  { href: "/admin/negocio", label: "Mi negocio y logo", I: Store },
  { href: "/admin/ajustes", label: "Ajustes", I: Settings },
];

/** Qué ve cada quien en el menú */
function menu(yo: Yo): Item[] {
  const otros = yo.catalogos.filter((c) => c.tipo === "manual")
    .map((c) => ({ href: `/admin/c/${c.id}`, label: `${c.icono} ${c.nombre}`, I: Package, grupo: "Catálogos" }));
  // Vendedor: solo vender (sus links, afiches para compartir y sus ventas)
  if (yo.vendedor) return [
    { href: "/admin/vender", label: "Vender", I: Megaphone, grupo: "Ventas" },
    { href: "/admin/promos", label: "Afiches para redes", I: ImageIcon, grupo: "Ventas" },
  ];
  if (yo.master) return [...TENIS.map((x) => ({ ...x, grupo: "👟 Tenis" })), ...otros, ...TIENDA.map((x) => ({ ...x, grupo: "Tienda" }))];
  // Encargado: solo sus catálogos y los pedidos de esos catálogos
  return [...otros, { href: "/admin/pedidos", label: "Pedidos", I: ClipboardList, grupo: "Ventas" }];
}
const activo = (href: string, path: string) => (href === "/admin" ? path === "/admin" : path === href || path.startsWith(href + "/"));

function Brand() {
  const { A, yo } = useAdmin();
  return (
    <div className="flex items-center gap-2.5 px-2 pb-5">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {A?.logo ? <img src={A.logo} alt="" className="h-9 max-w-[110px] rounded-md bg-white object-contain p-0.5" /> : null}
      <div className="leading-tight">
        <div className="font-display text-[15px] font-extrabold tracking-[.12em]">{A?.nombre || yo?.nombre || "…"}</div>
        <small className="text-[11px] text-neutral-400">{yo ? (yo.master ? "Administrador" : yo.vendedor ? `Vendedor · ${yo.usuario}` : `Encargado · ${yo.usuario}`) : ""}</small>
      </div>
    </div>
  );
}

function Shell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const { yo } = useAdmin();
  const items = yo ? menu(yo) : [];
  const cambios = useCambiosSinVer(!!yo?.master, path);
  const permitido = !yo || yo.master || items.some((x) => activo(x.href, path));
  const destino = items[0]?.href;
  // Un encargado que entra a una página que no es suya va a la primera que sí tiene
  useEffect(() => { if (yo && !permitido && destino) router.replace(destino); }, [yo, permitido, destino, router]);
  const logout = async () => { await fetch("/api/admin/login", { method: "DELETE" }); location.href = "/admin/login"; };
  let grupo = "";
  return (
    <div className="min-h-dvh bg-neutral-100 text-neutral-900 lg:grid lg:grid-cols-[250px_1fr]">
      <aside className="sticky top-0 z-30 flex flex-col bg-neutral-950 p-3 text-white lg:h-dvh lg:overflow-y-auto lg:p-4">
        <div className="hidden lg:block"><Brand /></div>
        <nav className="no-scrollbar flex gap-1 overflow-x-auto lg:flex-col">
          {items.map((x) => {
            const on = activo(x.href, path);
            const titulo = x.grupo !== grupo && items.length > 4 ? (grupo = x.grupo || "") : null;
            return (
              <div key={x.href} className="contents">
                {titulo && <span className="hidden px-3 pb-1 pt-3 text-[10.5px] font-bold uppercase tracking-[.16em] text-neutral-500 lg:block">{titulo}</span>}
                <Link href={x.href} className={`relative flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] font-medium transition-colors ${on ? "text-white" : "text-neutral-400 hover:text-white"}`}>
                  {on && <motion.span layoutId="nav" className="absolute inset-0 rounded-xl bg-white/10" transition={{ type: "spring", damping: 28, stiffness: 380 }} />}
                  <x.I size={18} className="relative" /><span className="relative">{x.label}</span>
                  {x.href === "/admin/precios" && cambios > 0 && <span title="Cambios de precio sin revisar" className="relative ml-auto rounded-full bg-red-500 px-1.5 text-[11px] font-bold text-white">{cambios}</span>}
                </Link>
              </div>
            );
          })}
          {yo?.master && <span className="lg:hidden"><AvisosAdmin compacto /></span>}
          <button onClick={logout} className="flex shrink-0 items-center gap-2 rounded-xl px-3 py-2.5 text-[13.5px] text-neutral-400 lg:hidden"><LogOut size={18} />Salir</button>
        </nav>
        <div className="mt-auto hidden gap-2 pt-4 lg:grid">
          {yo?.master && <AvisosAdmin />}
          <a href="/" target="_blank" className="flex items-center justify-center gap-2 rounded-xl bg-white/10 py-2.5 text-sm font-semibold hover:bg-white/15">Ver mi tienda <ExternalLink size={15} /></a>
          <button onClick={logout} className="flex items-center justify-center gap-2 rounded-xl py-2 text-sm text-neutral-400 hover:text-white"><LogOut size={15} />Cerrar sesión</button>
        </div>
      </aside>
      <main className="relative mx-auto w-full max-w-[1200px] p-4 pb-16 md:p-8">
        {yo?.master && <div className="relative z-30 -mb-2 flex justify-end"><Campanita /></div>}
        {!yo || !permitido ? <div className="grid place-items-center py-24 text-neutral-400"><Loader2 className="animate-spin" /></div> : children}
      </main>
    </div>
  );
}

export function AdminShell({ children }: { children: ReactNode }) {
  return <AdminDataProvider><Shell>{children}</Shell></AdminDataProvider>;
}
