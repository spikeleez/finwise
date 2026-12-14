import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";

export interface ToastItem {
  id: string;
  tone: "success" | "error" | "info";
  message: string;
}

interface ToastStackProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

export function ToastStack({ toasts, onDismiss }: ToastStackProps) {
  return (
    <div className="pointer-events-none fixed right-5 bottom-5 z-[100] flex max-w-sm flex-col gap-2">
      <AnimatePresence initial={false}>
        {toasts.map((t) => {
          const Icon =
            t.tone === "success"
              ? CheckCircle2
              : t.tone === "error"
              ? AlertCircle
              : Info;
          const accent =
            t.tone === "success"
              ? "var(--fw-status-income)"
              : t.tone === "error"
              ? "var(--fw-status-expense)"
              : "var(--fw-status-info)";
          const bg =
            t.tone === "success"
              ? "var(--fw-status-income-bg)"
              : t.tone === "error"
              ? "var(--fw-status-expense-bg)"
              : "var(--fw-status-info-bg)";

          return (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.96 }}
              transition={{ type: "spring", stiffness: 420, damping: 30 }}
              className="pointer-events-auto flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-[12px] font-medium"
              style={{
                backgroundColor: bg,
                border: `1px solid ${accent}`,
                color: "var(--fw-text-primary)",
                boxShadow: "var(--fw-shadow-modal)",
              }}
            >
              <Icon size={16} style={{ color: accent, flexShrink: 0 }} />
              <span className="flex-1 leading-snug">{t.message}</span>
              <button
                type="button"
                onClick={() => onDismiss(t.id)}
                className="rounded p-0.5 opacity-60 hover:opacity-100 cursor-pointer"
                style={{ color: "var(--fw-text-secondary)" }}
              >
                <X size={13} />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
