"use client";
import { motion, useAnimationControls } from "motion/react";
import { Lock, Loader2, User } from "lucide-react";
import { useState } from "react";

export default function Login() {
  const [user, setUser] = useState("");
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const shake = useAnimationControls();
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setErr("");
    const r = await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ usuario: user, password: pw }) });
    if (r.ok) { location.href = "/admin"; return; }
    const j = await r.json().catch(() => ({}));
    setErr(j.error || "No se pudo entrar"); setBusy(false);
    shake.start({ x: [0, -12, 12, -8, 8, 0], transition: { duration: 0.4 } });
  };
  return (
    <div className="grid min-h-dvh place-items-center bg-neutral-950 p-6">
      <motion.div className="absolute inset-0 overflow-hidden" aria-hidden>
        <motion.div className="absolute -left-40 -top-40 size-[480px] rounded-full bg-emerald-600/20 blur-3xl" animate={{ x: [0, 60, 0], y: [0, 40, 0] }} transition={{ repeat: Infinity, duration: 12 }} />
        <motion.div className="absolute -bottom-40 -right-40 size-[480px] rounded-full bg-amber-500/10 blur-3xl" animate={{ x: [0, -50, 0], y: [0, -30, 0] }} transition={{ repeat: Infinity, duration: 14 }} />
      </motion.div>
      <motion.form onSubmit={submit} animate={shake} initial={{ opacity: 0, y: 20, scale: 0.96 }} whileInView={{ opacity: 1, y: 0, scale: 1 }}
        className="relative w-full max-w-sm rounded-3xl border border-white/10 bg-white/5 p-8 text-white backdrop-blur-xl">
        <motion.div initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", delay: 0.15 }}
          className="mx-auto mb-4 grid size-14 place-items-center rounded-2xl bg-white text-neutral-900"><Lock /></motion.div>
        <h1 className="text-center font-display text-2xl font-extrabold">Panel de administración</h1>
        <p className="mb-6 mt-1 text-center text-sm text-white/60">Solo para el dueño del negocio</p>
        <label className="mb-3 flex h-12 items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-4 focus-within:border-white/50">
          <User size={17} className="text-white/50" />
          <input autoFocus autoComplete="username" value={user} onChange={(e) => setUser(e.target.value)} placeholder="Usuario"
            className="h-full flex-1 bg-transparent outline-none placeholder:text-white/40" />
        </label>
        <input type="password" autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Contraseña"
          className="h-12 w-full rounded-xl border border-white/15 bg-white/10 px-4 outline-none placeholder:text-white/40 focus:border-white/50" />
        {err && <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="mt-2 text-sm text-red-400">{err}</motion.p>}
        <button disabled={busy || !pw || !user} className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-white font-semibold text-neutral-900 transition active:scale-[.98] disabled:opacity-60">
          {busy ? <Loader2 className="animate-spin" size={18} /> : null} Entrar
        </button>
      </motion.form>
    </div>
  );
}
