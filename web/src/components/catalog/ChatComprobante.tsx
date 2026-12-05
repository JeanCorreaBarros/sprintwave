"use client";
import { useEffect, useState } from "react";
import { guardarMiPedido, llaveDe } from "@/lib/misPedidos";
import { ChatPedido } from "./ChatPedido";

/** En la página del comprobante: si este navegador hizo el pedido (o viene de la notificación), muestra el chat */
export function ChatComprobante({ id, tienda }: { id: string; tienda: string }) {
  const [t, setT] = useState<string | null>(null);
  useEffect(() => {
    const q = new URLSearchParams(location.search).get("t");
    if (q) { guardarMiPedido(id, q); history.replaceState(null, "", location.pathname + location.hash); }
    setT(q || llaveDe(id));
  }, [id]);
  if (!t) return null;
  return (
    <section id="chat" className="mx-auto mt-5 max-w-2xl rounded-3xl bg-white p-5 shadow-xl print:hidden">
      <h2 className="mb-3 font-display text-lg font-extrabold">💬 Mensajes sobre tu pedido</h2>
      <ChatPedido id={id} t={t} tienda={tienda} />
    </section>
  );
}
