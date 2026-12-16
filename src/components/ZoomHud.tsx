import { AnimatePresence, motion } from "framer-motion";
import { Minus, Plus, RotateCcw, ZoomIn } from "lucide-react";

interface ZoomHudProps {
  zoomPercent: number;
  visible: boolean;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onReset: () => void;
}

export function ZoomHud({
  zoomPercent,
  visible,
  onZoomIn,
  onZoomOut,
  onReset,
}: ZoomHudProps) {
  const isDefault = zoomPercent === 100;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: 12, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 8, scale: 0.95 }}
          transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
          className="no-print fixed right-5 bottom-5 z-40 flex items-center gap-1.5 rounded-full px-2.5 py-1.5 shadow-2xl select-none"
          style={{
            backgroundColor: "var(--fw-bg-surface-glass)",
            backdropFilter: "blur(14px)",
            WebkitBackdropFilter: "blur(14px)",
            border: "1px solid var(--fw-border-default)",
            boxShadow: "var(--fw-shadow-modal)",
          }}
          title="Atalhos: Ctrl + (aumentar), Ctrl - (diminuir), Ctrl 0 (redefinir)"
        >
          <ZoomIn size={13} className="ml-1 shrink-0" style={{ color: "var(--fw-accent-primary)" }} />

          <button
            type="button"
            onClick={onZoomOut}
            disabled={zoomPercent <= 75}
            title="Diminuir zoom (Ctrl -)"
            className="flex h-6 w-6 items-center justify-center rounded-full transition-colors hover:brightness-125 disabled:opacity-35 cursor-pointer"
            style={{
              backgroundColor: "var(--fw-bg-elevated)",
              color: "var(--fw-text-primary)",
            }}
          >
            <Minus size={12} />
          </button>

          <span
            className="font-mono-num min-w-[44px] text-center text-[12px] font-bold"
            style={{ color: "var(--fw-text-primary)" }}
          >
            {zoomPercent}%
          </span>

          <button
            type="button"
            onClick={onZoomIn}
            disabled={zoomPercent >= 140}
            title="Aumentar zoom (Ctrl +)"
            className="flex h-6 w-6 items-center justify-center rounded-full transition-colors hover:brightness-125 disabled:opacity-35 cursor-pointer"
            style={{
              backgroundColor: "var(--fw-bg-elevated)",
              color: "var(--fw-text-primary)",
            }}
          >
            <Plus size={12} />
          </button>

          {!isDefault && (
            <button
              type="button"
              onClick={onReset}
              title="Redefinir zoom para 100% (Ctrl 0)"
              className="ml-0.5 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-all hover:brightness-115 cursor-pointer"
              style={{
                background: "var(--fw-accent-gradient-soft)",
                color: "var(--fw-accent-primary)",
                border: "1px solid var(--fw-accent-primary)",
              }}
            >
              <RotateCcw size={10.5} />
              <span>Redefinir</span>
            </button>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
