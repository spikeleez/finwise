import { useState } from "react";
import { motion } from "framer-motion";
import { Lock, ArrowRight, Users } from "lucide-react";
import type { ProfileSummary } from "../types";
import { ProfileAvatar } from "./ProfileAvatar";

interface ProfileLockScreenProps {
  profile: ProfileSummary;
  otherProfiles: ProfileSummary[];
  onUnlock: (password: string) => Promise<boolean>;
  onSwitchOther: (profileId: string, password?: string) => Promise<void>;
}

export function ProfileLockScreen({
  profile,
  otherProfiles,
  onUnlock,
  onSwitchOther,
}: ProfileLockScreenProps) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const ok = await onUnlock(password);
      if (!ok) {
        setError("Senha incorreta. Tente novamente.");
      }
    } catch (err) {
      setError(String(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-6"
      style={{ backgroundColor: "var(--fw-bg-canvas)" }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="fw-card flex w-full max-w-[400px] flex-col items-center gap-5 p-8 text-center"
      >
        <ProfileAvatar pattern={profile.avatar_pattern} color={profile.color} size={72} />

        <div>
          <div
            className="mb-1 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold"
            style={{
              backgroundColor: "var(--fw-status-info-bg)",
              color: "var(--fw-status-info)",
            }}
          >
            <Lock size={10} /> Perfil protegido por senha
          </div>
          <h1 className="text-[20px] font-bold">{profile.name}</h1>
          <p className="mt-1 text-[12px]" style={{ color: "var(--fw-text-secondary)" }}>
            Digite a senha deste perfil para continuar.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex w-full flex-col gap-3">
          <input
            type="password"
            autoFocus
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Digite a senha do perfil"
            className="fw-input w-full px-3.5 py-2.5 text-center text-[14px]"
          />

          {error && (
            <div
              className="rounded-lg px-3 py-2 text-[12px] font-medium"
              style={{
                backgroundColor: "var(--fw-status-expense-bg)",
                color: "var(--fw-status-expense)",
              }}
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="fw-btn-primary flex w-full items-center justify-center gap-2 py-2.5 text-[13px] cursor-pointer"
          >
            <span>{busy ? "Verificando..." : "Entrar no Perfil"}</span>
            <ArrowRight size={15} />
          </button>
        </form>

        {otherProfiles.length > 0 && (
          <div className="w-full pt-2" style={{ borderTop: "1px solid var(--fw-border-subtle)" }}>
            <div
              className="mb-2 flex items-center justify-center gap-1.5 text-[11px]"
              style={{ color: "var(--fw-text-muted)" }}
            >
              <Users size={12} /> Ou trocar para outro perfil
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              {otherProfiles
                .filter((p) => !p.has_password)
                .map((op) => (
                  <button
                    key={op.id}
                    type="button"
                    onClick={() => onSwitchOther(op.id)}
                    className="fw-btn-secondary flex items-center gap-2 px-3 py-1.5 text-[12px] cursor-pointer"
                  >
                    <ProfileAvatar pattern={op.avatar_pattern} color={op.color} size={20} />
                    <span>{op.name}</span>
                  </button>
                ))}
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}
