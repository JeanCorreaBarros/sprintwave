import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PrintButton } from "@/components/catalog/PrintButton";
import { ChatComprobante } from "@/components/catalog/ChatComprobante";
import { cmTxt, money } from "@/lib/format";
import { getPedido } from "@/lib/pedidos";
import { celularVisible } from "@/lib/cliente";
import { getAjustes } from "@/lib/store";
import { getCatalogo } from "@/lib/catalogos";

const uni = (p: { pares: number; catalogo?: string }) => (!p.catalogo || p.catalogo === "tenis" ? `${p.pares} par${p.pares > 1 ? "es" : ""}` : `${p.pares} artículo${p.pares > 1 ? "s" : ""}`);

export const dynamic = "force-dynamic";

export async function generateMetadata(props: PageProps<"/pedido/[id]">): Promise<Metadata> {
  const { id } = await props.params;
  const p = await getPedido(id);
  if (!p) return { title: "Pedido no encontrado" };
  const a = await getAjustes();
  const desc = `${uni(p)} · Total ${money(p.total)} · ${p.items.map((i) => `${i.nombre} T${i.talla}`).join(", ")}`;
  return {
    title: `Pedido ${p.id}`,
    description: desc,
    robots: { index: false, follow: false },
    openGraph: { title: `🧾 Pedido #${p.id} — ${a.nombre}`, description: desc, images: p.imagen ? [{ url: `/pedido/${p.id}/imagen`, width: 1080 }] : [] },
  };
}

export default async function PedidoPage(props: PageProps<"/pedido/[id]">) {
  const { id } = await props.params;
  const [p, general] = await Promise.all([getPedido(id), getAjustes()]);
  if (!p) notFound();
  // El WhatsApp del catálogo donde se hizo el pedido
  const cat = p.catalogo ? await getCatalogo(p.catalogo) : null;
  const a = cat?.whatsapp ? { ...general, whatsapp: cat.whatsapp, whatsappVisible: cat.whatsappVisible || cat.whatsapp } : general;
  const CM: Record<string, number> = !p.catalogo || p.catalogo === "tenis" ? Object.fromEntries(a.tablaTallas) : {};
  const f = new Date(p.fecha);
  const c = p.cliente;
  return (
    <div className="min-h-dvh bg-[#ece9e3] px-4 py-8 print:bg-white print:p-0" style={{ "--ink": a.colorPrincipal } as React.CSSProperties}>
      <article className="mx-auto max-w-2xl overflow-hidden rounded-3xl bg-white shadow-xl print:shadow-none">
        <header className="flex items-start justify-between gap-4 bg-ink p-7 text-white print:bg-ink">
          <div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {a.logo ? <img src={a.logo} alt={a.nombre} className="mb-3 h-12 rounded-lg bg-white p-1" /> : null}
            <p className="font-display text-xl font-extrabold tracking-[.2em]">{a.nombre}</p>
            <p className="text-sm text-white/60">WhatsApp {a.whatsappVisible}{a.instagram ? ` · @${a.instagram}` : ""}</p>
          </div>
          <div className="text-right">
            <p className="text-[11px] font-bold uppercase tracking-[.25em] text-white/50">Orden de pedido</p>
            <p className="font-display text-3xl font-black">#{p.id}</p>
            <p className="text-sm text-white/70">{f.toLocaleDateString("es-CO", { day: "numeric", month: "long", year: "numeric" })} · {f.toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit" })}</p>
          </div>
        </header>

        {(c.nombre || c.ciudad || c.direccion) && (
          <section className="border-b border-neutral-100 px-7 py-5 text-sm">
            <p className="text-[11px] font-bold uppercase tracking-[.2em] text-neutral-400">Cliente</p>
            <p className="mt-1 text-base font-bold">{c.nombre || "—"}{c.celular ? <span className="font-medium text-neutral-500"> · {celularVisible(c.celular)}</span> : null}</p>
            <p className="text-neutral-600">{[c.ciudad, c.direccion].filter(Boolean).join(" · ")}</p>
            {c.nota && <p className="mt-1 italic text-neutral-500">“{c.nota}”</p>}
          </section>
        )}

        <ul className="divide-y divide-neutral-100 px-7">
          {p.items.map((it, i) => (
            <li key={i} className="flex items-center gap-4 py-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={it.imagen} alt="" className="size-20 rounded-2xl object-cover" />
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-bold uppercase tracking-[.15em] text-neutral-400">{it.marca}</p>
                <p className="font-bold uppercase">{it.nombre}</p>
                <div className="mt-1 flex flex-wrap gap-1.5 text-xs font-semibold">
                  <span className="rounded-md bg-ink px-2 py-0.5 text-white">Talla {it.talla}</span>
                  {CM[it.talla] && <span className="rounded-md bg-neutral-100 px-2 py-0.5">{cmTxt(CM[it.talla])}</span>}
                  <span className="rounded-md bg-neutral-100 px-2 py-0.5">x{it.qty}</span>
                </div>
              </div>
              <div className="text-right">
                <p className="font-bold">{money(it.precio * it.qty)}</p>
                {it.qty > 1 && <p className="text-xs text-neutral-500">{money(it.precio)} c/u</p>}
                {it.precioAntes && <s className="text-xs text-neutral-400">{money(it.precioAntes * it.qty)}</s>}
              </div>
            </li>
          ))}
        </ul>

        <section className="m-7 mt-2 rounded-2xl bg-ink p-6 text-white">
          <div className="flex justify-between text-sm text-white/70"><span>{uni(p)}</span>{p.ahorro > 0 && <span className="text-amber-300">Ahorras {money(p.ahorro)}</span>}</div>
          {p.premio && <div className="mt-2 flex justify-between text-sm font-semibold text-amber-300"><span>🎁 Premio ruleta: {p.premio.texto}</span><span>{p.premio.descuento ? `-${money(p.premio.descuento)}` : "Domicilio gratis"}</span></div>}
          <div className="mt-2 flex items-end justify-between"><span className="font-semibold">TOTAL</span><span className="font-display text-4xl font-black">{money(p.total)}</span></div>
        </section>
        <p className="px-7 pb-7 text-center text-xs text-neutral-500">Precios sujetos a confirmación de disponibilidad. ¡Gracias por tu compra!</p>
      </article>
      <ChatComprobante id={p.id} tienda={a.nombre} />
      <div className="mx-auto mt-5 flex max-w-2xl flex-wrap justify-center gap-2 print:hidden">
        <PrintButton />
        {p.imagen && <a href={`/pedido/${p.id}/imagen`} download={`pedido-${p.id}.jpg`} className="rounded-xl border-[1.5px] border-neutral-900 bg-white px-5 py-3 text-sm font-semibold">Descargar imagen</a>}
        <a href="/" className="rounded-xl px-5 py-3 text-sm font-semibold underline">Ir al catálogo</a>
      </div>
    </div>
  );
}
