"use client";
import { motion } from "motion/react";
import { Copy, Image as ImageIcon, Search, Share2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { api, useAdmin } from "@/components/admin/AdminData";
import { Card, Page, Stat } from "@/components/admin/ui";
import { inStock, money, waShareUrl } from "@/lib/format";
import type { Producto } from "@/lib/types";
import { linkVenta, type DatosVendedor } from "@/lib/vendedorPanel";

const ESTADO: Record<string, string> = { nuevo: "Nuevo", confirmado: "Confirmado", pagado: "Pagado", enviado: "Enviado", entregado: "Entregado", cancelado: "Cancelado" };

export default function Vender() {
  const { toast } = useAdmin();
  const [d, setD] = useState<DatosVendedor | null>(null);
  const [q, setQ] = useState("");
  useEffect(() => { api<DatosVendedor>("/api/admin/vendedor").then(setD).catch((e) => toast(e.message, "err")); }, [toast]);
  const list = useMemo(() => {
    const w = q.toLowerCase().split(/\s+/).filter(Boolean);
    return (d?.productos || []).filter((p) => w.every((x) => `${p.nombre} ${p.marca}`.toLowerCase().includes(x))).slice(0, 60);
  }, [d, q]);
  if (!d) return <p className="py-16 text-center text-sm text-neutral-500">Cargando…</p>;
  const vid = d.vendedor.id;
  const tienda = linkVenta(d.sitio, vid);
  const copiar = (t: string, msg = "Link copiado ✔") => navigator.clipboard.writeText(t).then(() => toast(msg)).catch(() => toast("No se pudo copiar", "err"));
  const texto = (p: Producto) => `👟 ${p.nombre} — ${money(p.precio)}\n📏 Tallas: ${inStock(p).map((x) => x.talla).join(" · ")}\n🛒 Pídelo aquí: ${linkVenta(d.sitio, vid, p.id)}`;
  const compartir = async (t: string) => {
    try { if (navigator.share) { await navigator.share({ text: t }); return; } } catch { return; }
    window.open(waShareUrl(t), "_blank", "noopener");
  };
  const activas = d.ventas.filter((v) => v.estado !== "cancelado");

  return (
    <Page title={`¡Hola, ${d.vendedor.nombre.split(" ")[0]}!`} sub={`Comparte tus links: las ventas que lleguen por ellos quedan a tu nombre durante ${d.dias} días desde que el cliente los abre.`}>
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <Stat label="Tu ID de vendedor" value={<span className="font-mono">{vid}</span>} />
        <Stat label="Tus pedidos" value={activas.length} />
        <Stat label="Tus ventas" value={money(activas.reduce((s, v) => s + v.total, 0))} tone="green" />
      </div>

      <Card title="Link de toda la tienda">
        <div className="flex flex-wrap items-center gap-2">
          <code className="min-w-0 flex-1 truncate rounded-xl bg-neutral-100 px-3 py-2.5 text-sm">{tienda}</code>
          <button onClick={() => copiar(tienda)} className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-neutral-900 px-4 text-sm font-semibold text-white"><Copy size={15} />Copiar</button>
          <button onClick={() => compartir(`👟 Mira el catálogo: ${tienda}`)} className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-neutral-200 px-4 text-sm font-semibold"><Share2 size={15} />Compartir</button>
        </div>
      </Card>

      <Card title="Productos" right={<label className="flex items-center gap-2 rounded-xl border border-neutral-200 px-3"><Search size={15} className="text-neutral-400" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar…" className="h-9 w-40 outline-none" /></label>}>
        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((p) => (
            <motion.div key={p.id} layout className="flex items-center gap-3 rounded-2xl border border-neutral-200 bg-white p-2.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.imagenes[0]} alt="" className="size-16 shrink-0 rounded-xl object-cover" />
              <div className="min-w-0 flex-1">
                <b className="block truncate text-[13.5px]">{p.nombre}</b>
                <small className="text-neutral-500">{money(p.precio)} · {inStock(p).length} tallas</small>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  <button onClick={() => copiar(linkVenta(d.sitio, vid, p.id))} className="inline-flex items-center gap-1 rounded-lg bg-neutral-900 px-2.5 py-1 text-[12px] font-semibold text-white"><Copy size={12} />Copiar link</button>
                  <button onClick={() => compartir(texto(p))} className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 px-2.5 py-1 text-[12px] font-semibold"><Share2 size={12} />Compartir</button>
                  <Link href={`/admin/promos?p=${encodeURIComponent(p.id)}`} className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 px-2.5 py-1 text-[12px] font-semibold"><ImageIcon size={12} />Afiche</Link>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
        {!list.length && <p className="py-6 text-center text-sm text-neutral-500">No hay productos que coincidan.</p>}
      </Card>

      <Card title="Tus ventas">
        {!d.ventas.length ? <p className="py-6 text-center text-sm text-neutral-500">Aún no hay pedidos por tus links. ¡Comparte tu primer afiche!</p> : (
          <ul className="divide-y divide-neutral-100 text-sm">
            {d.ventas.map((v) => (
              <li key={v.id} className={`flex flex-wrap items-center gap-x-3 gap-y-0.5 py-2.5 ${v.estado === "cancelado" ? "opacity-50" : ""}`}>
                <b className="font-mono">#{v.id}</b>
                <span className="text-neutral-500">{new Date(v.fecha).toLocaleDateString("es-CO", { day: "numeric", month: "short" })} · {v.cliente || "Cliente"}</span>
                <span className="min-w-0 flex-1 truncate text-neutral-600">{v.productos}</span>
                <b>{money(v.total)}</b>
                <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-xs font-bold">{ESTADO[v.estado] || v.estado}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </Page>
  );
}
