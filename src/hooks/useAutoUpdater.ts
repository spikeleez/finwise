import { useCallback, useEffect, useRef, useState } from "react";
import { getVersion } from "@tauri-apps/api/app";
import { check, type Update } from "@tauri-apps/plugin-updater";
import { relaunch } from "@tauri-apps/plugin-process";

export type UpdateStatus =
  | "idle"
  | "checking"
  | "available"
  | "downloading"
  | "installing"
  | "up-to-date"
  | "error";

export interface AutoUpdaterState {
  status: UpdateStatus;
  currentVersion: string;
  availableVersion: string | null;
  releaseNotes: string | null;
  releaseDate: string | null;
  isHotfix: boolean;
  progress: number;
  downloadedBytes: number;
  totalBytes: number;
  errorMessage: string | null;
  dismissed: boolean;
  lastCheckedAt: Date | null;
  checkForUpdates: (manual?: boolean) => Promise<void>;
  downloadAndInstall: () => Promise<void>;
  dismissBanner: () => void;
}

function isTauriRuntime(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

function detectHotfix(current: string, next: string): boolean {
  const c = current.replace(/^v/i, "").split(".").map(Number);
  const n = next.replace(/^v/i, "").split(".").map(Number);
  if (c.length < 3 || n.length < 3) return false;
  return c[0] === n[0] && c[1] === n[1] && n[2] > c[2];
}

export function useAutoUpdater(enabled = true): AutoUpdaterState {
  const [status, setStatus] = useState<UpdateStatus>("idle");
  const [currentVersion, setCurrentVersion] = useState("1.0.0");
  const [availableVersion, setAvailableVersion] = useState<string | null>(null);
  const [releaseNotes, setReleaseNotes] = useState<string | null>(null);
  const [releaseDate, setReleaseDate] = useState<string | null>(null);
  const [isHotfix, setIsHotfix] = useState(false);
  const [progress, setProgress] = useState(0);
  const [downloadedBytes, setDownloadedBytes] = useState(0);
  const [totalBytes, setTotalBytes] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [lastCheckedAt, setLastCheckedAt] = useState<Date | null>(null);

  const pendingUpdateRef = useRef<Update | null>(null);
  const currentVersionRef = useRef("1.0.0");

  useEffect(() => {
    if (!isTauriRuntime()) return;
    getVersion()
      .then((v) => {
        setCurrentVersion(v);
        currentVersionRef.current = v;
      })
      .catch(() => {
        // fallback 1.0.0
      });
  }, []);

  const checkForUpdates = useCallback(async (manual = false) => {
    if (!isTauriRuntime()) {
      if (manual) {
        setStatus("up-to-date");
        setLastCheckedAt(new Date());
      }
      return;
    }

    setStatus("checking");
    setErrorMessage(null);

    try {
      const update = await check();
      setLastCheckedAt(new Date());

      if (update) {
        pendingUpdateRef.current = update;
        setAvailableVersion(update.version);
        setReleaseNotes(update.body ?? null);
        setReleaseDate(update.date ?? null);
        setIsHotfix(detectHotfix(currentVersionRef.current, update.version));
        setDismissed(false);
        setStatus("available");
      } else {
        pendingUpdateRef.current = null;
        setAvailableVersion(null);
        setReleaseNotes(null);
        setStatus(manual ? "up-to-date" : "idle");
      }
    } catch (err) {
      if (manual) {
        setStatus("error");
        setErrorMessage(
          "Não foi possível verificar atualizações agora. Verifique sua conexão com a internet."
        );
      } else {
        // Falha silenciosa em segundo plano (ex: sem internet ou primeiro release ainda não publicado)
        setStatus("idle");
      }
      console.warn("[FinWise Updater]", err);
    }
  }, []);

  const downloadAndInstall = useCallback(async () => {
    const update = pendingUpdateRef.current;
    if (!update) return;

    setStatus("downloading");
    setProgress(0);
    setDownloadedBytes(0);
    setTotalBytes(0);
    setErrorMessage(null);

    let total = 0;
    let downloaded = 0;

    try {
      await update.downloadAndInstall((event) => {
        if (event.event === "Started") {
          total = event.data.contentLength ?? 0;
          setTotalBytes(total);
        } else if (event.event === "Progress") {
          downloaded += event.data.chunkLength;
          setDownloadedBytes(downloaded);
          if (total > 0) {
            setProgress(Math.min(100, Math.round((downloaded / total) * 100)));
          }
        } else if (event.event === "Finished") {
          setProgress(100);
          setStatus("installing");
        }
      });

      setStatus("installing");
      await relaunch();
    } catch (err) {
      setStatus("error");
      setErrorMessage(`Falha ao instalar atualização: ${String(err)}`);
    }
  }, []);

  // Verificação automática silenciosa 3,5 segundos após abrir o app
  useEffect(() => {
    if (!enabled || !isTauriRuntime()) return;
    const timer = setTimeout(() => {
      checkForUpdates(false);
    }, 3500);
    return () => clearTimeout(timer);
  }, [enabled, checkForUpdates]);

  return {
    status,
    currentVersion,
    availableVersion,
    releaseNotes,
    releaseDate,
    isHotfix,
    progress,
    downloadedBytes,
    totalBytes,
    errorMessage,
    dismissed,
    lastCheckedAt,
    checkForUpdates,
    downloadAndInstall,
    dismissBanner: () => setDismissed(true),
  };
}
