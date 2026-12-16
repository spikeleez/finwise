import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X, Trash2, Check, Plus, Lock, Unlock, Pencil } from "lucide-react";
import type { ProfileSummary } from "../types";
import { formatBRL, parseBRLToCents } from "../lib/format";
import { ClaudeAvatarPicker, ProfileAvatar } from "./ProfileAvatar";

interface ProfilesModalProps {
  open: boolean;
  initialMode?: "list" | "create" | "edit";
  onClose: () => void;
  profiles: ProfileSummary[];
  onSwitch: (profileId: string, password?: string | null) => Promise<void>;
  onCreate: (params: {
    name: string;
    color: string;
    avatarPattern: string;
    password: string | null;
    initialBalanceCents: number;
  }) => Promise<void>;
  onUpdateProfile: (params: {
    profileId: string;
    name?: string;
    color?: string;
    avatarPattern?: string;
    password?: string | null;
    removePassword?: boolean;
  }) => Promise<void>;
  onDelete: (profileId: string) => Promise<void>;
}

type ModalMode = "list" | "create" | "edit";

export function ProfilesModal({
  open,
  initialMode = "list",
  onClose,
  profiles,
  onSwitch,
  onCreate,
  onUpdateProfile,
  onDelete,
}: ProfilesModalProps) {
  const [mode, setMode] = useState<ModalMode>("list");
  const [editingTarget, setEditingTarget] = useState<ProfileSummary | null>(null);

  // Switch password prompt state
  const [unlockTarget, setUnlockTarget] = useState<ProfileSummary | null>(null);
  const [unlockPassword, setUnlockPassword] = useState("");

  // Create / Edit fields
  const [name, setName] = useState("");
  const [pattern, setPattern] = useState("starburst");
  const [color, setColor] = useState("#6C63B8");
  const [initialStr, setInitialStr] = useState("");
  const [password, setPassword] = useState("");
  const [removePassword, setRemovePassword] = useState(false);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const resetForms = () => {
    setMode("list");
    setEditingTarget(null);
    setUnlockTarget(null);
    setUnlockPassword("");
    setName("");
    setPattern("starburst");
    setColor("#6C63B8");
    setInitialStr("");
    setPassword("");
    setRemovePassword(false);
    setError(null);
  };

  const handleClose = () => {
    resetForms();
    onClose();
  };

  const startEdit = (p: ProfileSummary) => {
    setEditingTarget(p);
    setName(p.name);
    setPattern(p.avatar_pattern || "starburst");
    setColor(p.color || "#6C63B8");
    setPassword("");
    setRemovePassword(false);
    setError(null);
    setMode("edit");
  };

  useEffect(() => {
    if (!open) return;
    if (initialMode === "create") {
      setEditingTarget(null);
      setName("");
      setPattern("starburst");
      setColor("#3B82F6");
      setInitialStr("");
      setPassword("");
      setRemovePassword(false);
      setError(null);
      setMode("create");
    } else if (initialMode === "edit") {
      const active = profiles.find((p) => p.is_active) ?? profiles[0] ?? null;
      if (active) {
        setEditingTarget(active);
        setName(active.name);
        setPattern(active.avatar_pattern || "starburst");
        setColor(active.color || "#3B82F6");
        setPassword("");
        setRemovePassword(false);
        setError(null);
        setMode("edit");
      } else {
        setMode("list");
      }
    } else {
      setMode("list");
    }
  }, [open, initialMode, profiles]);

  const startCreate = () => {
    setEditingTarget(null);
    setName("");
    setPattern("clover");
    setColor("#5D9482");
    setInitialStr("");
    setPassword("");
    setError(null);
    setMode("create");
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim()) {
      setError("Informe um nome para o perfil.");
      return;
    }
    setBusy(true);
    try {
      await onCreate({
        name: name.trim(),
        color,
        avatarPattern: pattern,
        password: password.trim() || null,
        initialBalanceCents: parseBRLToCents(initialStr),
      });
      handleClose();
    } catch (err) {
      setError(String(err));
    } finally {
      setBusy(false);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTarget) return;
    setError(null);
    setBusy(true);
    try {
      await onUpdateProfile({
        profileId: editingTarget.id,
        name: name.trim() || editingTarget.name,
        color,
        avatarPattern: pattern,
        password: password.trim() || null,
        removePassword,
      });
      setMode("list");
      setEditingTarget(null);
    } catch (err) {
      setError(String(err));
    } finally {
      setBusy(false);
    }
  };

  const handleSwitchClick = async (p: ProfileSummary) => {
    setError(null);
    if (p.has_password) {
      setUnlockTarget(p);
      setUnlockPassword("");
      return;
    }
    setBusy(true);
    try {
      await onSwitch(p.id, null);
      handleClose();
    } catch (err) {
      setError(String(err));
    } finally {
      setBusy(false);
    }
  };

  const handleUnlockSwitch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!unlockTarget) return;
    setError(null);
    setBusy(true);
    try {
      await onSwitch(unlockTarget.id, unlockPassword);
      handleClose();
    } catch (err) {
      setError(String(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: "rgba(0,0,0,0.68)", backdropFilter: "blur(6px)" }}
          onClick={handleClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ type: "spring", stiffness: 420, damping: 32 }}
            className="w-full max-w-[600px] max-h-[90vh] overflow-y-auto rounded-2xl p-6"
            style={{
              backgroundColor: "var(--fw-bg-surface)",
              border: "1px solid var(--fw-border-default)",
              boxShadow: "var(--fw-shadow-modal)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-[18px] font-bold">
                  {mode === "list"
                    ? "Perfis de Finanças"
                    : mode === "create"
                    ? "Criar Novo Perfil"
                    : `Personalizar Perfil — ${editingTarget?.name}`}
                </h2>
                <p className="text-[12px]" style={{ color: "var(--fw-text-secondary)" }}>
                  {mode === "list"
                    ? "Cada pessoa tem seu próprio espaço independente, avatar e senha opcional"
                    : "Escolha um avatar geométrico, cor de fundo e senha de acesso opcional"}
                </p>
              </div>
              <button
                type="button"
                onClick={handleClose}
                className="rounded-lg p-1.5 cursor-pointer hover:opacity-80"
                style={{ color: "var(--fw-text-muted)" }}
              >
                <X size={18} />
              </button>
            </div>

            {/* MODE: LIST */}
            {mode === "list" && (
              <div className="flex flex-col gap-3">
                {/* Inline password unlock prompt when switching to a protected profile */}
                <AnimatePresence>
                  {unlockTarget && (
                    <motion.form
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      onSubmit={handleUnlockSwitch}
                      className="rounded-xl p-4"
                      style={{
                        backgroundColor: "var(--fw-bg-canvas)",
                        border: "1.5px solid var(--fw-accent-primary)",
                      }}
                    >
                      <div className="mb-2.5 flex items-center gap-2.5">
                        <ProfileAvatar
                          pattern={unlockTarget.avatar_pattern}
                          color={unlockTarget.color}
                          size={34}
                        />
                        <div>
                          <div className="flex items-center gap-1.5 text-[13px] font-bold">
                            <Lock size={13} style={{ color: "var(--fw-accent-primary)" }} />
                            <span>Digite a senha de {unlockTarget.name}</span>
                          </div>
                          <div className="text-[11px]" style={{ color: "var(--fw-text-muted)" }}>
                            Este perfil está protegido por senha.
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <input
                          type="password"
                          autoFocus
                          value={unlockPassword}
                          onChange={(e) => setUnlockPassword(e.target.value)}
                          placeholder="Senha do perfil"
                          className="fw-input flex-1 px-3 py-2 text-[13px]"
                        />
                        <button
                          type="submit"
                          disabled={busy}
                          className="fw-btn-primary px-4 py-2 text-[12px] cursor-pointer"
                        >
                          Desbloquear
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setUnlockTarget(null);
                            setError(null);
                          }}
                          className="fw-btn-secondary px-3 py-2 text-[12px] cursor-pointer"
                        >
                          Cancelar
                        </button>
                      </div>
                    </motion.form>
                  )}
                </AnimatePresence>

                <div className="flex max-h-[320px] flex-col gap-2.5 overflow-y-auto pr-1">
                  {profiles.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between gap-3 rounded-xl px-4 py-3 transition-colors"
                      style={{
                        backgroundColor: p.is_active
                          ? "var(--fw-accent-primary-soft)"
                          : "var(--fw-bg-elevated)",
                        border: p.is_active
                          ? "1.5px solid var(--fw-accent-primary)"
                          : "1px solid var(--fw-border-subtle)",
                      }}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <ProfileAvatar
                          pattern={p.avatar_pattern}
                          color={p.color}
                          size={42}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 text-[14px] font-bold">
                            <span className="truncate">{p.name}</span>
                            {p.has_password && (
                              <span
                                title="Protegido por senha"
                                style={{ color: "var(--fw-text-secondary)" }}
                              >
                                <Lock size={12} />
                              </span>
                            )}
                          </div>
                          <div
                            className="text-[11px]"
                            style={{ color: "var(--fw-text-muted)" }}
                          >
                            {p.account_count}{" "}
                            {p.account_count === 1 ? "conta ativa" : "contas ativas"}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5">
                        <div className="text-right">
                          <div className="font-mono-num text-[13px] font-bold">
                            {p.has_password && !p.is_active
                              ? "••••••"
                              : formatBRL(p.total_balance_cents)}
                          </div>
                          {p.is_active ? (
                            <span
                              className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold"
                              style={{
                                backgroundColor: "var(--fw-status-income-bg)",
                                color: "var(--fw-status-income)",
                              }}
                            >
                              <Check size={10} /> Ativo
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleSwitchClick(p)}
                              className="mt-0.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold cursor-pointer"
                              style={{
                                backgroundColor: "var(--fw-bg-surface)",
                                border: "1px solid var(--fw-border-default)",
                                color: "var(--fw-text-primary)",
                              }}
                            >
                              {p.has_password ? "🔒 Entrar" : "Trocar →"}
                            </button>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => startEdit(p)}
                          title="Editar avatar, nome ou senha"
                          className="rounded-lg p-1.5 opacity-70 hover:opacity-100 cursor-pointer"
                          style={{ color: "var(--fw-text-secondary)" }}
                        >
                          <Pencil size={14} />
                        </button>

                        {profiles.length > 1 && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={async () => {
                              setBusy(true);
                              try {
                                await onDelete(p.id);
                              } catch (err) {
                                setError(String(err));
                              } finally {
                                setBusy(false);
                              }
                            }}
                            title="Remover perfil"
                            className="rounded-lg p-1.5 opacity-70 hover:opacity-100 cursor-pointer"
                            style={{ color: "var(--fw-status-expense)" }}
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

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
                  type="button"
                  onClick={startCreate}
                  className="fw-btn-primary mt-2 flex w-full items-center justify-center gap-2 py-2.5 text-[13px] cursor-pointer"
                >
                  <Plus size={16} />
                  <span>Criar Novo Perfil</span>
                </button>
              </div>
            )}

            {/* MODE: CREATE OR EDIT (with Claude-style Avatar Picker!) */}
            {(mode === "create" || mode === "edit") && (
              <form
                onSubmit={mode === "create" ? handleCreateSubmit : handleEditSubmit}
                className="flex flex-col gap-4"
              >
                <div
                  className="rounded-2xl p-4"
                  style={{
                    backgroundColor: "var(--fw-bg-canvas)",
                    border: "1px solid var(--fw-border-subtle)",
                  }}
                >
                  <ClaudeAvatarPicker
                    pattern={pattern}
                    color={color}
                    onChange={(p, c) => {
                      setPattern(p);
                      setColor(c);
                    }}
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      className="mb-1 block text-[11px] font-semibold"
                      style={{ color: "var(--fw-text-secondary)" }}
                    >
                      Nome do Perfil
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Ex: Ana Clara, Casa..."
                      className="fw-input w-full px-3 py-2 text-[13px]"
                    />
                  </div>

                  {mode === "create" ? (
                    <div>
                      <label
                        className="mb-1 block text-[11px] font-semibold"
                        style={{ color: "var(--fw-text-secondary)" }}
                      >
                        Saldo Inicial (R$)
                      </label>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={initialStr}
                        onChange={(e) => setInitialStr(e.target.value)}
                        placeholder="0,00"
                        className="fw-input font-mono-num w-full px-3 py-2 text-[13px]"
                      />
                    </div>
                  ) : (
                    <div className="flex items-end">
                      {editingTarget?.has_password && (
                        <label
                          className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-[12px] cursor-pointer"
                          style={{
                            backgroundColor: "var(--fw-bg-elevated)",
                            border: "1px solid var(--fw-border-subtle)",
                          }}
                        >
                          <span className="flex items-center gap-1.5">
                            <Unlock size={13} /> Remover senha atual
                          </span>
                          <input
                            type="checkbox"
                            checked={removePassword}
                            onChange={(e) => setRemovePassword(e.target.checked)}
                            className="h-4 w-4 accent-rose-500"
                          />
                        </label>
                      )}
                    </div>
                  )}
                </div>

                {!removePassword && (
                  <div>
                    <label
                      className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold"
                      style={{ color: "var(--fw-text-secondary)" }}
                    >
                      <Lock size={11} />
                      <span>
                        {mode === "edit" && editingTarget?.has_password
                          ? "Alterar senha (deixe vazio para manter a atual)"
                          : "Senha opcional (pedirá ao trocar para este perfil)"}
                      </span>
                    </label>
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Digite uma senha ou deixe vazio"
                      className="fw-input w-full px-3 py-2 text-[13px]"
                    />
                  </div>
                )}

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

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setMode("list");
                      setError(null);
                    }}
                    className="fw-btn-secondary px-4 py-2 text-[12px] cursor-pointer"
                  >
                    Voltar
                  </button>
                  <button
                    type="submit"
                    disabled={busy}
                    className="fw-btn-primary px-5 py-2 text-[12px] cursor-pointer disabled:opacity-60"
                  >
                    {busy
                      ? "Salvando..."
                      : mode === "create"
                      ? "Criar & Entrar"
                      : "Salvar Alterações"}
                  </button>
                </div>
              </form>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
