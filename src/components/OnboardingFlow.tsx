import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  TrendingUp,
  ArrowRight,
  Lock,
  Sparkles,
  Sun,
  Moon,
  Contrast,
  CheckCircle2,
} from "lucide-react";
import type { ThemeMode } from "../types";
import { ClaudeAvatarPicker, ProfileAvatar } from "./ProfileAvatar";
import { parseBRLToCents } from "../lib/format";

interface OnboardingFlowProps {
  theme: ThemeMode;
  onChangeTheme: (t: ThemeMode) => void;
  onFinish: (params: {
    name: string;
    color: string;
    avatarPattern: string;
    password: string | null;
    initialBalanceCents: number;
    loadDemo: boolean;
    startTutorial: boolean;
  }) => Promise<void>;
}

export function OnboardingFlow({
  theme,
  onChangeTheme,
  onFinish,
}: OnboardingFlowProps) {
  const [step, setStep] = useState<1 | 2>(1);
  const [name, setName] = useState("");
  const [pattern, setPattern] = useState("starburst");
  const [color, setColor] = useState("#6C63B8");
  const [initialStr, setInitialStr] = useState("");
  const [password, setPassword] = useState("");
  const [loadDemo, setLoadDemo] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleComplete = async (startTutorial: boolean) => {
    setError(null);
    const finalName = name.trim() || "Meu Perfil";
    setSaving(true);
    try {
      await onFinish({
        name: finalName,
        color,
        avatarPattern: pattern,
        password: password.trim() || null,
        initialBalanceCents: parseBRLToCents(initialStr),
        loadDemo,
        startTutorial,
      });
    } catch (err) {
      setError(String(err));
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-6"
      style={{ backgroundColor: "var(--fw-bg-canvas)" }}
    >
      <div className="w-full max-w-[780px]">
        <AnimatePresence mode="wait">
          {step === 1 ? (
            <motion.div
              key="welcome-step-1"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25 }}
              className="fw-card flex flex-col items-center gap-6 p-10 text-center"
            >
              <div
                className="flex h-16 w-16 items-center justify-center rounded-2xl shadow-lg"
                style={{ backgroundColor: "var(--fw-accent-primary)" }}
              >
                <TrendingUp
                  size={34}
                  strokeWidth={2.4}
                  style={{ color: "var(--fw-text-on-accent)" }}
                />
              </div>

              <div className="max-w-xl">
                <div
                  className="mb-2 text-[11px] font-bold tracking-widest uppercase"
                  style={{ color: "var(--fw-accent-primary)" }}
                >
                  BEM-VINDO AO FINWISE
                </div>
                <h1 className="text-[32px] font-extrabold tracking-tight leading-tight">
                  Clareza total sobre de onde vem e para onde vai o seu dinheiro.
                </h1>
                <p
                  className="mt-3 text-[14px] leading-relaxed"
                  style={{ color: "var(--fw-text-secondary)" }}
                >
                  Organize seus ganhos, gastos do dia a dia, faturas de cartões, metas pessoais e acompanhe sua evolução do início ao fim de cada mês — com privacidade e perfis independentes para você ou sua família.
                </p>
              </div>

              {/* 3 quick highlights */}
              <div className="grid w-full grid-cols-1 gap-3 text-left sm:grid-cols-3">
                {[
                  {
                    title: "Evolução Mensal",
                    desc: "Veja exatamente com quanto começou o mês e quanto sobrou no fechamento.",
                  },
                  {
                    title: "Faturas & Parcelas",
                    desc: "Acompanhe limites, parcelas futuras e ícones automáticos dos seus serviços.",
                  },
                  {
                    title: "Dicas Inteligentes",
                    desc: "Receba sugestões automáticas de onde economizar e atingir suas metas.",
                  },
                ].map((item) => (
                  <div
                    key={item.title}
                    className="rounded-xl p-4"
                    style={{
                      backgroundColor: "var(--fw-bg-elevated)",
                      border: "1px solid var(--fw-border-subtle)",
                    }}
                  >
                    <div className="flex items-center gap-1.5 text-[13px] font-bold">
                      <CheckCircle2
                        size={14}
                        style={{ color: "var(--fw-accent-primary)" }}
                      />
                      <span>{item.title}</span>
                    </div>
                    <p
                      className="mt-1 text-[11px] leading-relaxed"
                      style={{ color: "var(--fw-text-secondary)" }}
                    >
                      {item.desc}
                    </p>
                  </div>
                ))}
              </div>

              {/* Theme Picker */}
              <div className="w-full max-w-md">
                <div
                  className="mb-2 text-[11px] font-semibold"
                  style={{ color: "var(--fw-text-muted)" }}
                >
                  Escolha a aparência preferida
                </div>
                <div className="grid grid-cols-3 gap-2.5">
                  {(
                    [
                      { id: "light", label: "Light", icon: Sun },
                      { id: "dark", label: "Dark", icon: Moon },
                      { id: "blackout", label: "Blackout", icon: Contrast },
                    ] as const
                  ).map((t) => {
                    const Icon = t.icon;
                    const active = theme === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => onChangeTheme(t.id)}
                        className="flex items-center justify-center gap-2 rounded-xl py-2.5 text-[12px] font-semibold transition-all cursor-pointer"
                        style={{
                          backgroundColor: active
                            ? "var(--fw-accent-primary-soft)"
                            : "var(--fw-bg-elevated)",
                          border: active
                            ? "1.5px solid var(--fw-accent-primary)"
                            : "1px solid var(--fw-border-subtle)",
                          color: active
                            ? "var(--fw-accent-primary)"
                            : "var(--fw-text-secondary)",
                        }}
                      >
                        <Icon size={15} />
                        <span>{t.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                type="button"
                onClick={() => setStep(2)}
                className="fw-btn-primary mt-2 flex items-center gap-2 px-7 py-3 text-[14px] cursor-pointer"
              >
                <span>Criar Meu Perfil</span>
                <ArrowRight size={16} />
              </motion.button>
            </motion.div>
          ) : (
            <motion.div
              key="welcome-step-2"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25 }}
              className="fw-card flex flex-col gap-6 p-8"
            >
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <ProfileAvatar pattern={pattern} color={color} size={52} />
                  <div>
                    <h2 className="text-[20px] font-extrabold tracking-tight">
                      Configure seu Perfil
                    </h2>
                    <p className="text-[12px]" style={{ color: "var(--fw-text-secondary)" }}>
                      Escolha um avatar, seu nome e, se quiser, uma senha de acesso.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="fw-btn-secondary px-3 py-1.5 text-[12px] cursor-pointer"
                >
                  ← Voltar
                </button>
              </div>

              {/* Claude-style Avatar Picker */}
              <div
                className="rounded-2xl p-4"
                style={{
                  backgroundColor: "var(--fw-bg-canvas)",
                  border: "1px solid var(--fw-border-subtle)",
                }}
              >
                <div
                  className="mb-2 text-center text-[11px] font-semibold"
                  style={{ color: "var(--fw-text-secondary)" }}
                >
                  Escolha um avatar e a cor de fundo
                </div>
                <ClaudeAvatarPicker
                  pattern={pattern}
                  color={color}
                  onChange={(p, c) => {
                    setPattern(p);
                    setColor(c);
                  }}
                />
              </div>

              {/* Profile Fields */}
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                <div>
                  <label
                    className="mb-1 block text-[11px] font-semibold"
                    style={{ color: "var(--fw-text-secondary)" }}
                  >
                    Seu nome ou apelido
                  </label>
                  <input
                    type="text"
                    autoFocus
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ex: Lucas, Maria, Casa..."
                    className="fw-input w-full px-3 py-2 text-[13px]"
                  />
                </div>

                <div>
                  <label
                    className="mb-1 block text-[11px] font-semibold"
                    style={{ color: "var(--fw-text-secondary)" }}
                  >
                    Saldo Inicial (opcional)
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={initialStr}
                    onChange={(e) => setInitialStr(e.target.value)}
                    placeholder="R$ 0,00"
                    className="fw-input font-mono-num w-full px-3 py-2 text-[13px]"
                  />
                </div>

                <div>
                  <label
                    className="mb-1 flex items-center gap-1 text-[11px] font-semibold"
                    style={{ color: "var(--fw-text-secondary)" }}
                  >
                    <Lock size={11} /> Senha do perfil (opcional)
                  </label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Deixe vazio para acesso livre"
                    className="fw-input w-full px-3 py-2 text-[13px]"
                  />
                </div>
              </div>

              {/* Optional demo data toggle */}
              <label
                className="flex items-center justify-between gap-3 rounded-xl px-4 py-3 cursor-pointer"
                style={{
                  backgroundColor: "var(--fw-bg-elevated)",
                  border: "1px solid var(--fw-border-subtle)",
                }}
              >
                <div className="flex items-center gap-2.5">
                  <Sparkles size={16} style={{ color: "var(--fw-accent-primary)" }} />
                  <div>
                    <div className="text-[12px] font-semibold">
                      Começar com dados de demonstração (opcional)
                    </div>
                    <div className="text-[11px]" style={{ color: "var(--fw-text-muted)" }}>
                      Preenche exemplos de receitas, faturas e assinaturas para explorar imediatamente
                    </div>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={loadDemo}
                  onChange={(e) => setLoadDemo(e.target.checked)}
                  className="h-4 w-4 accent-emerald-500 cursor-pointer"
                />
              </label>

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

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleComplete(false)}
                  className="fw-btn-secondary px-4 py-2.5 text-[12px] cursor-pointer"
                >
                  Ir direto para o app
                </button>
                <motion.button
                  whileHover={{ scale: 1.015 }}
                  whileTap={{ scale: 0.98 }}
                  type="button"
                  disabled={saving}
                  onClick={() => handleComplete(true)}
                  className="fw-btn-primary flex items-center gap-2 px-6 py-2.5 text-[13px] cursor-pointer disabled:opacity-60"
                >
                  <span>{saving ? "Preparando..." : "Começar & Ver Tutorial Guiado"}</span>
                  <ArrowRight size={15} />
                </motion.button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
