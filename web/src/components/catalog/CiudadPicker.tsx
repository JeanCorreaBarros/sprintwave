"use client";
import { ChevronLeft, Loader2, LocateFixed, MapPin } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { buscarCiudades, DEPARTAMENTOS, textoCiudad } from "@/lib/colombia";
import { ubicacionPermitida, ubicarme, type Ubicacion } from "@/lib/ubicacion";

/**
 * Ciudad con buscador: se escribe y filtra por ciudad o departamento, o se elige departamento → ciudad.
 * Con `gps`, detecta la ciudad sola (si ya hay permiso, sin preguntar) y con el botón 📍.
 */
export function CiudadPicker({ value, onChange, onUbicacion, onBlur, name = "ciudad", placeholder = "Busca tu ciudad", inputClassName = "", gps = false, invalido }: {
  value: string; onChange: (v: string) => void; onUbicacion?: (u: Ubicacion) => void; onBlur?: () => void;
  name?: string; placeholder?: string; inputClassName?: string; gps?: boolean; invalido?: boolean;
}) {
  const [abierto, setAbierto] = useState(false);
  const [dep, setDep] = useState<string | null>(null);
  const [activo, setActivo] = useState(0);
  const [ubicando, setUbicando] = useState(false);
  const [aviso, setAviso] = useState("");
  const [escrito, setEscrito] = useState(false);
  const intentado = useRef(false);
  const lista = useRef<HTMLDivElement>(null);

  // lo que se muestra: resultados de lo escrito, las ciudades del departamento elegido o los departamentos
  const resultados = useMemo(() => (escrito && value.trim() ? buscarCiudades(value) : []), [value, escrito]);
  const modo: "buscar" | "ciudades" | "deps" = escrito && value.trim() ? "buscar" : dep ? "ciudades" : "deps";
  const opciones: { texto: string; sub?: string; dep?: string }[] =
    modo === "buscar" ? resultados.map((c) => ({ texto: c.ciudad, sub: c.departamento }))
    : modo === "ciudades" ? DEPARTAMENTOS[dep!].map((c) => ({ texto: c, sub: dep! }))
    : Object.keys(DEPARTAMENTOS).map((d) => ({ texto: d, dep: d }));

  useEffect(() => setActivo(0), [modo, value, dep]);
  useEffect(() => { lista.current?.querySelector<HTMLElement>(`[data-i='${activo}']`)?.scrollIntoView({ block: "nearest" }); }, [activo]);

  const ubicar = async (silencioso = false) => {
    setUbicando(true); setAviso("");
    try {
      const u = await ubicarme();
      if (u.ciudad) { onChange(u.ciudad); setEscrito(false); setAbierto(false); }
      onUbicacion?.(u);
    } catch (e) { if (!silencioso) setAviso((e as Error).message); }
    finally { setUbicando(false); }
  };

  // si el cliente ya dio permiso de ubicación antes, la ciudad se llena sola
  useEffect(() => {
    if (!gps || value) return;
    ubicacionPermitida().then((si) => { if (si && !intentado.current) { intentado.current = true; ubicar(true); } });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const elegir = (o: (typeof opciones)[number]) => {
    if (o.dep) { setDep(o.dep); return; }
    onChange(textoCiudad(o.texto, o.sub || "")); setEscrito(false); setAbierto(false); setDep(null);
  };

  return (
    <div className="relative">
      <div className="relative">
        <input name={name} value={value} placeholder={placeholder} autoComplete="off" aria-invalid={invalido} aria-expanded={abierto} role="combobox"
          onFocus={() => {
            setAbierto(true);
            // la primera vez sin ciudad: intenta ubicarlo (el navegador le pregunta si permite)
            if (gps && !value && !intentado.current) { intentado.current = true; ubicar(true); }
          }}
          onBlur={() => setTimeout(() => { setAbierto(false); onBlur?.(); }, 150)}
          onChange={(e) => { onChange(e.target.value); setEscrito(true); setAbierto(true); }}
          onKeyDown={(e) => {
            if (!abierto) return;
            if (e.key === "ArrowDown") { e.preventDefault(); setActivo((a) => Math.min(a + 1, opciones.length - 1)); }
            else if (e.key === "ArrowUp") { e.preventDefault(); setActivo((a) => Math.max(a - 1, 0)); }
            else if (e.key === "Enter" && opciones[activo]) { e.preventDefault(); elegir(opciones[activo]); }
            else if (e.key === "Escape") setAbierto(false);
          }}
          className={`${inputClassName} ${gps ? "pr-[104px]" : ""}`} />
        {gps && (
          <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => ubicar()} disabled={ubicando}
            className="absolute right-1.5 top-1/2 flex -translate-y-1/2 items-center gap-1 rounded-lg bg-ink px-2.5 py-1.5 text-[12px] font-bold text-white disabled:opacity-70">
            {ubicando ? <Loader2 size={14} className="animate-spin" /> : <LocateFixed size={14} />}{ubicando ? "Ubicando" : "Detectar"}
          </button>
        )}
      </div>
      {aviso && <small className="mt-1 block text-[12px] font-medium text-amber-700">{aviso}</small>}

      {abierto && (
        <div ref={lista} role="listbox" className="absolute inset-x-0 top-[calc(100%+4px)] z-30 max-h-72 overflow-y-auto rounded-xl border border-neutral-200 bg-white p-1 text-neutral-900 shadow-xl">
          {ubicando && <p className="flex items-center gap-2 px-3 py-2 text-[13px] text-neutral-500"><Loader2 size={14} className="animate-spin" />Buscando tu ubicación…</p>}
          {modo === "ciudades" && (
            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => setDep(null)}
              className="flex w-full items-center gap-1 px-3 py-2 text-[12.5px] font-bold text-neutral-500 hover:text-neutral-900"><ChevronLeft size={15} />Departamentos · <span className="text-neutral-900">{dep}</span></button>
          )}
          {modo === "deps" && <p className="px-3 pb-1 pt-2 text-[11px] font-bold uppercase tracking-widest text-neutral-400">Escribe tu ciudad o elige tu departamento</p>}
          {opciones.map((o, i) => (
            <button key={o.texto + (o.sub || "")} type="button" data-i={i} role="option" aria-selected={i === activo}
              onMouseDown={(e) => e.preventDefault()} onMouseEnter={() => setActivo(i)} onClick={() => elegir(o)}
              className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-[14px] ${i === activo ? "bg-neutral-100" : ""}`}>
              <MapPin size={14} className="flex-none text-neutral-400" />
              <span className="min-w-0 flex-1 truncate"><b className="font-semibold">{o.texto}</b>{o.sub && modo === "buscar" && <span className="text-neutral-500"> · {o.sub}</span>}</span>
              {o.dep && <span className="text-[11.5px] text-neutral-400">{DEPARTAMENTOS[o.dep].length}</span>}
            </button>
          ))}
          {modo === "buscar" && !opciones.length && (
            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => setAbierto(false)} className="w-full px-3 py-2.5 text-left text-[13px] text-neutral-600">
              No está en la lista: usar <b className="text-neutral-900">“{value.trim()}”</b>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
