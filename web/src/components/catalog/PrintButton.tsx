"use client";
export function PrintButton() {
  return (
    <button onClick={() => window.print()} className="rounded-xl bg-neutral-900 px-5 py-3 text-sm font-semibold text-white active:scale-95 transition">
      Descargar PDF
    </button>
  );
}
