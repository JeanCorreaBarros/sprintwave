"use client";
import { motion } from "motion/react";
import type { ReactNode } from "react";

export function Page({ title, sub, actions, children }: { title: string; sub?: string; actions?: ReactNode; children: ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[26px] font-extrabold tracking-tight">{title}</h1>
          {sub && <p className="mt-1 text-[14px] text-neutral-500">{sub}</p>}
        </div>
        {actions}
      </div>
      {children}
    </motion.div>
  );
}

export function Card({ title, children, className = "", right }: { title?: ReactNode; children: ReactNode; className?: string; right?: ReactNode }) {
  return (
    <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className={`mb-5 rounded-2xl border border-neutral-200 bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,.03)] ${className}`}>
      {(title || right) && <div className="mb-4 flex items-center justify-between gap-3"><h2 className="flex items-center gap-2 text-[15px] font-bold">{title}</h2>{right}</div>}
      {children}
    </motion.section>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="grid gap-1.5 text-[13px] font-semibold">
      <span>{label}{hint && <small className="ml-1 font-normal text-neutral-500">{hint}</small>}</span>
      {children}
    </label>
  );
}

export const inputCls = "w-full rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-[14px] font-normal outline-none transition focus:border-neutral-900 focus:ring-4 focus:ring-neutral-900/5";

export function Btn({ children, variant = "dark", className = "", ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "dark" | "ghost" | "green" | "red" }) {
  const v = { dark: "bg-neutral-900 text-white hover:bg-neutral-800", ghost: "border border-neutral-200 bg-white hover:bg-neutral-50", green: "bg-emerald-600 text-white hover:bg-emerald-700", red: "bg-red-600 text-white hover:bg-red-700" }[variant];
  return <button {...rest} className={`inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 py-2.5 text-[14px] font-semibold transition active:scale-[.97] disabled:opacity-50 ${v} ${className}`}>{children}</button>;
}

export function Pill({ children, tone = "gray" }: { children: ReactNode; tone?: "gray" | "green" | "amber" | "red" | "blue" }) {
  const t = { gray: "bg-neutral-100 text-neutral-700", green: "bg-emerald-50 text-emerald-700", amber: "bg-amber-50 text-amber-700", red: "bg-red-50 text-red-600", blue: "bg-blue-50 text-blue-700" }[tone];
  return <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11.5px] font-semibold ${t}`}>{children}</span>;
}

export function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <button type="button" onClick={() => onChange(!on)} className="flex items-center gap-2 text-[13px] font-medium" aria-pressed={on}>
      <span className={`relative h-[22px] w-[38px] rounded-full transition-colors ${on ? "bg-emerald-600" : "bg-neutral-300"}`}>
        <motion.span className="absolute top-[2px] size-[18px] rounded-full bg-white shadow" animate={{ left: on ? 18 : 2 }} transition={{ type: "spring", stiffness: 500, damping: 30 }} />
      </span>{label}
    </button>
  );
}

export function Segmented<T extends string>({ value, onChange, options, id }: { value: T; onChange: (v: T) => void; options: [T, string][]; id: string }) {
  return (
    <div className="inline-flex rounded-xl bg-neutral-100 p-1">
      {options.map(([k, l]) => (
        <button key={k} type="button" onClick={() => onChange(k)} className="relative rounded-lg px-3 py-1.5 text-[13px] font-semibold">
          {value === k && <motion.span layoutId={id} className="absolute inset-0 rounded-lg bg-white shadow" transition={{ type: "spring", damping: 25, stiffness: 400 }} />}
          <span className="relative">{l}</span>
        </button>
      ))}
    </div>
  );
}

export function Stat({ label, value, sub, tone }: { label: string; value: ReactNode; sub?: ReactNode; tone?: "green" | "red" }) {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl border border-neutral-200 bg-white p-4">
      <span className="text-[11.5px] font-semibold uppercase tracking-wider text-neutral-500">{label}</span>
      <b className={`mt-1 block font-display text-[26px] leading-tight ${tone === "green" ? "text-emerald-600" : tone === "red" ? "text-red-600" : ""}`}>{value}</b>
      {sub && <small className="text-neutral-500">{sub}</small>}
    </motion.div>
  );
}
