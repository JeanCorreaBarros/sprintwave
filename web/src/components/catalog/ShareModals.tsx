"use client";
import { motion } from "motion/react";
import { Download, ImageIcon, Link2, Share2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { inStock, money, waShareUrl } from "@/lib/format";
import { downloadCanvas, drawPromo, shareCanvas, type Formato } from "@/lib/promoCanvas";
import type { Producto } from "@/lib/types";
import { Modal } from "../ui/Modal";
import { WhatsAppIcon } from "../ui/WhatsAppIcon";
import { useCatalog } from "./context";

export function useShareText() {
  const { A } = useCatalog();
  return (p: Producto) =>
    `👟 ${p.nombre} — ${money(p.precio)}${p.precioAntes ? ` (antes ${money(p.precioAntes)})` : ""}\n📏 Tallas: ${inStock(p).map((x) => x.talla).join(" · ")}\n📲 Pide por WhatsApp ${A.whatsappVisible || A.whatsapp}`;
}

export function ShareModal({ open, onClose, p, onImage }: { open: boolean; onClose: () => void; p: Producto; onImage?: () => void }) {
  const { productLink, toast } = useCatalog();
  const text = useShareText()(p);
  const url = productLink(p.id);
  const items = [
    { label: "WhatsApp", bg: "bg-wa", icon: <WhatsAppIcon size={24} />, href: waShareUrl(text + "\n" + url) },
    { label: "Facebook", bg: "bg-[#1877f2]", icon: <b className="text-2xl">f</b>, href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}` },
    { label: "X", bg: "bg-black", icon: <b className="text-xl">𝕏</b>, href: `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}` },
    { label: "Telegram", bg: "bg-[#29a9eb]", icon: <b className="text-xl">➤</b>, href: `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}` },
  ];
  return (
    <Modal open={open} onClose={onClose} title="Compartir" z={70}>
      <div className="grid grid-cols-3 gap-x-2 gap-y-4 py-1 pb-2">
        {items.map((it, i) => (
          <motion.a key={it.label} href={it.href} target="_blank" rel="noopener" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
            whileTap={{ scale: 0.9 }} className="flex flex-col items-center gap-1.5 text-xs">
            <span className={`grid size-14 place-items-center rounded-full text-white ${it.bg}`}>{it.icon}</span>{it.label}
          </motion.a>
        ))}
        <motion.button initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.16 }} whileTap={{ scale: 0.9 }}
          onClick={async () => { try { await navigator.clipboard.writeText(text + "\n" + url); toast("Link copiado ✔"); } catch { toast("No se pudo copiar"); } }}
          className="flex flex-col items-center gap-1.5 text-xs"><span className="grid size-14 place-items-center rounded-full bg-neutral-600 text-white"><Link2 /></span>Copiar link</motion.button>
        {onImage && <motion.button initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} whileTap={{ scale: 0.9 }}
          onClick={onImage} className="flex flex-col items-center gap-1.5 text-center text-xs">
          <span className="grid size-14 place-items-center rounded-full bg-gradient-to-tr from-amber-400 via-pink-500 to-purple-600 text-white"><ImageIcon /></span>Imagen para Estado / IG</motion.button>}
      </div>
    </Modal>
  );
}

export function PromoModal({ open, onClose, p }: { open: boolean; onClose: () => void; p: Producto }) {
  const { A, productLink } = useCatalog();
  const shareText = useShareText();
  const cv = useRef<HTMLCanvasElement>(null);
  const [fmt, setFmt] = useState<Formato>("story");
  const [tema, setTema] = useState<"light" | "dark">("light");
  const [busy, setBusy] = useState(true);
  useEffect(() => {
    if (!open) return;
    let alive = true;
    setBusy(true);
    const id = requestAnimationFrame(async () => {
      if (cv.current) await drawPromo(cv.current, p, A, { formato: fmt, tema });
      if (alive) setBusy(false);
    });
    return () => { alive = false; cancelAnimationFrame(id); };
  }, [open, fmt, tema, p, A]);
  const Seg = <T extends string>({ v, set, opts }: { v: T; set: (x: T) => void; opts: [T, string, string?][] }) => (
    <div className="flex gap-1 rounded-xl bg-soft p-1">
      {opts.map(([k, l, s]) => (
        <button key={k} onClick={() => set(k)} className="relative flex-1 rounded-lg px-1 py-2 text-[12.5px] font-semibold leading-tight">
          {v === k && <motion.span layoutId={`seg-${opts[0][0]}`} className="absolute inset-0 rounded-lg bg-card shadow" />}
          <span className="relative">{l}{s && <><br /><small className="font-normal text-muted">{s}</small></>}</span>
        </button>
      ))}
    </div>
  );
  return (
    <Modal open={open} onClose={onClose} title="Imagen para redes" wide z={70}>
      <Seg v={fmt} set={setFmt} opts={[["story", "Estado / Historia", "1080×1920"], ["post", "Post IG", "1080×1350"], ["square", "Cuadrado", "1080×1080"]]} />
      <Seg v={tema} set={setTema} opts={[["light", "Claro"], ["dark", "Oscuro"]]} />
      <div className="relative flex justify-center rounded-2xl bg-soft p-2.5">
        <motion.canvas ref={cv} animate={{ opacity: busy ? 0.4 : 1, scale: busy ? 0.98 : 1 }} className="max-h-[50dvh] max-w-full rounded-lg shadow-xl" />
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        <button onClick={() => cv.current && downloadCanvas(cv.current, `${p.id}-${fmt}.jpg`)} className="flex h-[50px] items-center justify-center gap-2 rounded-xl border-[1.5px] border-ink font-semibold active:scale-95 transition"><Download size={19} />Descargar</button>
        <button onClick={() => cv.current && shareCanvas(cv.current, `${p.id}-${fmt}.jpg`, shareText(p) + "\n" + productLink(p.id)).catch(() => {})} className="flex h-[50px] items-center justify-center gap-2 rounded-xl bg-ink font-semibold text-white active:scale-95 transition"><Share2 size={19} />Compartir</button>
      </div>
      <p className="text-center text-[12.5px] text-muted">En el celular, &quot;Compartir&quot; te deja enviarla directo al Estado de WhatsApp o a Instagram.</p>
    </Modal>
  );
}
