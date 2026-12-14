import { AnimatePresence, motion } from "framer-motion";
import { Download, Sparkles, X, RefreshCw, AlertCircle, Wrench } from "lucide-react";
import type { AutoUpdaterState } from "../hooks/useAutoUpdater";

interface UpdateBannerProps {
  updater: AutoUpdaterState;
}

function formatMB(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function UpdateBanner({ updater }: UpdateBannerProps) {
  const visible =
    !updater.dismissed &&
    (updater.status === "available" ||
      updater.status === "downloading" ||
      updater.status === "installing" ||
      (updater.status === "error" && updater.availableVersion !== null));

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 18, scale: 0.96 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
          className="no-print fixed right-6 bottom-6 z-50 w-[370px] max-w-[calc(100vw-3rem)] rounded-2xl p-4 shadow-2xl"
          style={{
            backgroundColor: "var(--fw-bg-surface)",
            border: "1px solid var(--fw-accent-primary)",
          }}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                style={{
                  backgroundColor: "var(--fw-accent-primary-soft)",
                  color: "var(--fw-accent-primary)",
                }}
              >
                {updater.isHotfix ? <Wrench size={17} /> : <Sparkles size={17} />}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[13px] font-bold">
                    {updater.isHotfix ? "Hotfix disponível" : "Nova atualização disponível"}
                  </span>
                </div>
                <div className="text-[11px]" style={{ color: "var(--fw-text-secondary)" }}>
                  v{updater.currentVersion} →{" "}
                  <strong style={{ color: "var(--fw-accent-primary)" }}>
                    v{updater.availableVersion}
                  </strong>
                </div>
              </div>
            </div>

            {updater.status !== "downloading" && updater.status !== "installing" && (
              <button
                type="button"
                onClick={updater.dismissBanner}
                className="rounded-lg p-1 opacity-60 transition-opacity hover:opacity-100 cursor-pointer"
                aria-label="Fechar aviso de atualização"
              >
                <X size={15} />
              </button>
            )}
          </div>

          {updater.releaseNotes && (
            <div
              className="mt-3 max-h-24 overflow-y-auto rounded-xl px-3 py-2 text-[11px] leading-relaxed whitespace-pre-line"
              style={{
                backgroundColor: "var(--fw-bg-elevated)",
                color: "var(--fw-text-secondary)",
                border: "1px solid var(--fw-border-subtle)",
              }}
            >
              {updater.releaseNotes}
            </div>
          )}

          {(updater.status === "downloading" || updater.status === "installing") && (
            <div className="mt-3">
              <div className="mb-1.5 flex items-center justify-between text-[11px]">
                <span className="font-medium" style={{ color: "var(--fw-text-secondary)" }}>
                  {updater.status === "installing"
                    ? "Instalando e reiniciando..."
                    : "Baixando atualização..."}
                </span>
                <span className="font-mono-num font-semibold">
                  {updater.totalBytes > 0
                    ? `${updater.progress}% (${formatMB(updater.downloadedBytes)} / ${formatMB(updater.totalBytes)})`
                    : `${updater.progress}%`}
                </span>
              </div>
              <div
                className="h-2 w-full overflow-hidden rounded-full"
                style={{ backgroundColor: "var(--fw-bg-elevated)" }}
              >
                <motion.div
                  className="h-full rounded-full"
                  style={{ backgroundColor: "var(--fw-accent-primary)" }}
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.max(6, updater.progress)}%` }}
                  transition={{ duration: 0.2 }}
                />
              </div>
            </div>
          )}

          {updater.status === "error" && updater.errorMessage && (
            <div
              className="mt-3 flex items-start gap-2 rounded-xl px-3 py-2 text-[11px]"
              style={{
                backgroundColor: "var(--fw-status-expense-bg)",
                color: "var(--fw-status-expense)",
              }}
            >
              <AlertCircle size={14} className="mt-0.5 shrink-0" />
              <span>{updater.errorMessage}</span>
            </div>
          )}

          {updater.status !== "downloading" && updater.status !== "installing" && (
            <div className="mt-3.5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={updater.dismissBanner}
                className="fw-btn-secondary px-3 py-1.5 text-[12px] cursor-pointer"
              >
                Depois
              </button>
              <button
                type="button"
                onClick={updater.downloadAndInstall}
                className="fw-btn-primary flex items-center gap-1.5 px-3.5 py-1.5 text-[12px] cursor-pointer"
              >
                {updater.status === "error" ? <RefreshCw size={13} /> : <Download size={13} />}
                <span>{updater.status === "error" ? "Tentar novamente" : "Atualizar agora"}</span>
              </button>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
