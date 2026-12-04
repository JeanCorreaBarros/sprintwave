"use client";
import { AnimatePresence, motion } from "motion/react";
import { ShoppingBag } from "lucide-react";
import { useCart } from "@/lib/cart";
import { useCatalog } from "./context";

/** Ícono de bolsa: destino del vuelo. Se sacude y el contador "salta" al aterrizar. */
export function BagButton() {
  const { go } = useCatalog();
  const n = useCart((s) => s.items.reduce((a, b) => a + b.qty, 0));
  const bump = useCart((s) => s.bump);
  return (
    <button data-bag-target onClick={() => go("bag")} aria-label={`Bolsa, ${n} pares`} className="relative grid size-10 place-items-center rounded-full hover:bg-soft">
      <motion.span key={bump} initial={false}
        animate={bump ? { rotate: [0, -18, 14, -10, 6, 0], scale: [1, 1.3, 0.95, 1.1, 1] } : {}}
        transition={{ duration: 0.6 }}>
        <ShoppingBag size={22} />
      </motion.span>
      <AnimatePresence>
        {n > 0 && (
          <motion.span key={n} initial={{ scale: 0, y: 6 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0 }}
            transition={{ type: "spring", stiffness: 600, damping: 15 }}
            className="absolute right-0.5 top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-sale px-1 text-[10px] font-bold text-white">
            {n}
          </motion.span>
        )}
      </AnimatePresence>
    </button>
  );
}
