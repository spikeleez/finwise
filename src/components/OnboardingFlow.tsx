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
  Check,
} from "lucide-react";
import type { ThemeMode } from "../types";
import { ClaudeAvatarPicker, ProfileAvatar } from "./ProfileAvatar";
import { parseBRLToCents } from "../lib/format";
import {
  ACCENT_PALETTES,
  type AppearanceSettings,
  type GradientMode,
  type LayoutDensity,
  type MotionPreset,
  type ParticleDensity,
  type ScrollFeel,
} from "../lib/appearance";

interface OnboardingFlowProps {
  theme: ThemeMode;
  onChangeTheme: (t: ThemeMode) => void;
  appearance: AppearanceSettings;
  onChangeAppearance: (next: AppearanceSettings) => void;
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
  appearance,
  onChangeAppearance,
  onFinish,
}: OnboardingFlowProps) {
  const [step, setStep] = useState<1 | 2>(1);
  const [name, setName] = useState("");
  const [pattern, setPattern] = useState("starburst");
  const [color, setColor] = useState("#3B82F6");
  const [initialStr, setInitialStr] = useState("");
  const [password, setPassword] = useState("");
  const [loadDemo, setLoadDemo] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const patch = (partial: Partial<AppearanceSettings>) => {
    onChangeAppearance({ ...appearance, ...partial });
  };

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
      style={{ backgroundColor: "transparent" }}
    >
      <div className="my-auto w-full max-w-[840px]">
        <AnimatePresence mode="wait">
          {step === 1 ? (
            <motion.div
              key="welcome-step-1"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25 }}
              className="fw-card flex flex-col gap-6 p-8"
            >
              <div className="flex flex-col items-center text-center">
                <div
                  className="fw-accent-bg flex h-14 w-14 items-center justify-center rounded-2xl"
                  style={{ boxShadow: "var(--fw-accent-glow-shadow)" }}
                >
                  <TrendingUp
                    size={28}
                    strokeWidth={2.4}
                    style={{ color: "var(--fw-text-on-accent)" }}
                  />
                </div>
                <div
                  className="mt-3 text-[11px] font-bold tracking-widest uppercase"
                  style={{ color: "var(--fw-accent-primary)" }}
                >
                  BEM-VINDO AO FINWISE · PASSO 1 DE 2
                </div>
                <h1 className="mt-1 text-[28px] font-extrabold tracking-tight leading-tight">
                  Personalize o visual do seu FinWise
                </h1>
                <p
                  className="mt-1.5 max-w-xl text-[13px]"
                  style={{ color: "var(--fw-text-secondary)" }}
                >
                  Escolha seu tema, cores, espaçamento, partículas e estilo de rolagem — tudo pode
                  ser alterado depois em Configurações.
                </p>
              </div>

              {/* All Appearance Options right in Welcome */}
              <div className="flex flex-col gap-4">
                {/* Base Theme */}
                <div>
                  <div
                    className="mb-1.5 text-[10.5px] font-semibold tracking-wider uppercase"
                    style={{ color: "var(--fw-text-muted)" }}
                  >
                    Tema Base
                  </div>
                  <div className="grid grid-cols-3 gap-2.5">
                    {(
                      [
                        { id: "light" as ThemeMode, label: "Claro", icon: Sun },
                        { id: "dark" as ThemeMode, label: "Escuro (Grafite)", icon: Moon },
                        { id: "blackout" as ThemeMode, label: "Blackout (OLED)", icon: Contrast },
                      ]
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
                            background: active
                              ? "var(--fw-accent-gradient-soft)"
                              : "var(--fw-bg-elevated)",
                            border: active
                              ? "1.5px solid var(--fw-accent-primary)"
                              : "1px solid var(--fw-border-subtle)",
                            color: active ? "var(--fw-accent-primary)" : "var(--fw-text-secondary)",
                          }}
                        >
                          <Icon size={15} />
                          <span>{t.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Color Palettes */}
                <div>
                  <div
                    className="mb-1.5 text-[10.5px] font-semibold tracking-wider uppercase"
                    style={{ color: "var(--fw-text-muted)" }}
                  >
                    Paleta de Cores
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {ACCENT_PALETTES.map((pal) => {
                      const active = appearance.palette === pal.id;
                      return (
                        <button
                          key={pal.id}
                          type="button"
                          onClick={() => patch({ palette: pal.id })}
                          className="flex items-center gap-2 rounded-xl px-2.5 py-2 text-left transition-all cursor-pointer"
                          style={{
                            backgroundColor: active
                              ? "var(--fw-accent-primary-soft)"
                              : "var(--fw-bg-elevated)",
                            border: active
                              ? `1.5px solid ${pal.primary}`
                              : "1px solid var(--fw-border-subtle)",
                          }}
                        >
                          <span
                            className="h-5 w-5 shrink-0 rounded-md"
                            style={{
                              background: `linear-gradient(135deg, ${pal.primary}, ${pal.secondary})`,
                            }}
                          />
                          <span className="truncate text-[11px] font-semibold">{pal.name}</span>
                          {active && (
                            <Check size={12} className="ml-auto shrink-0" style={{ color: pal.primary }} />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Gradient + Density + Particles + Scroll */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <div
                      className="mb-1.5 text-[10.5px] font-semibold tracking-wider uppercase"
                      style={{ color: "var(--fw-text-muted)" }}
                    >
                      Gradiente
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          { id: "subtle" as GradientMode, label: "Sutil" },
                          { id: "vibrant" as GradientMode, label: "Vibrante" },
                          { id: "solid" as GradientMode, label: "Sólido" },
                        ]
                      ).map((g) => (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => patch({ gradientMode: g.id })}
                          className="rounded-lg py-2 text-[11.5px] font-semibold cursor-pointer"
                          style={{
                            background:
                              appearance.gradientMode === g.id
                                ? "var(--fw-accent-gradient-soft)"
                                : "var(--fw-bg-elevated)",
                            color:
                              appearance.gradientMode === g.id
                                ? "var(--fw-accent-primary)"
                                : "var(--fw-text-secondary)",
                            border:
                              appearance.gradientMode === g.id
                                ? "1px solid var(--fw-accent-primary)"
                                : "1px solid var(--fw-border-subtle)",
                          }}
                        >
                          {g.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div
                      className="mb-1.5 text-[10.5px] font-semibold tracking-wider uppercase"
                      style={{ color: "var(--fw-text-muted)" }}
                    >
                      Espaçamento
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(
                        [
                          { id: "compact" as LayoutDensity, label: "Compacto" },
                          { id: "elegant" as LayoutDensity, label: "Elegante" },
                          { id: "spacious" as LayoutDensity, label: "Espaçoso" },
                        ]
                      ).map((d) => (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => patch({ density: d.id })}
                          className="rounded-lg py-2 text-[11.5px] font-semibold cursor-pointer"
                          style={{
                            background:
                              appearance.density === d.id
                                ? "var(--fw-accent-gradient-soft)"
                                : "var(--fw-bg-elevated)",
                            color:
                              appearance.density === d.id
                                ? "var(--fw-accent-primary)"
                                : "var(--fw-text-secondary)",
                            border:
                              appearance.density === d.id
                                ? "1px solid var(--fw-accent-primary)"
                                : "1px solid var(--fw-border-subtle)",
                          }}
                        >
                          {d.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div
                      className="mb-1.5 text-[10.5px] font-semibold tracking-wider uppercase"
                      style={{ color: "var(--fw-text-muted)" }}
                    >
                      Constelação no Fundo
                    </div>
                    <div className="grid grid-cols-4 gap-1.5">
                      <button
                        type="button"
                        onClick={() => patch({ particlesEnabled: false })}
                        className="rounded-lg py-2 text-[11px] font-semibold cursor-pointer"
                        style={{
                          backgroundColor: !appearance.particlesEnabled
                            ? "var(--fw-accent-primary-soft)"
                            : "var(--fw-bg-elevated)",
                          color: !appearance.particlesEnabled
                            ? "var(--fw-accent-primary)"
                            : "var(--fw-text-secondary)",
                          border: "1px solid var(--fw-border-subtle)",
                        }}
                      >
                        Off
                      </button>
                      {(
                        [
                          { id: "subtle" as ParticleDensity, label: "Sutil" },
                          { id: "medium" as ParticleDensity, label: "Médio" },
                          { id: "intense" as ParticleDensity, label: "Intenso" },
                        ]
                      ).map((pd) => {
                        const act = appearance.particlesEnabled && appearance.particleDensity === pd.id;
                        return (
                          <button
                            key={pd.id}
                            type="button"
                            onClick={() => patch({ particlesEnabled: true, particleDensity: pd.id })}
                            className="rounded-lg py-2 text-[11px] font-semibold cursor-pointer"
                            style={{
                              background: act
                                ? "var(--fw-accent-gradient-soft)"
                                : "var(--fw-bg-elevated)",
                              color: act ? "var(--fw-accent-primary)" : "var(--fw-text-secondary)",
                              border: act
                                ? "1px solid var(--fw-accent-primary)"
                                : "1px solid var(--fw-border-subtle)",
                            }}
                          >
                            {pd.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <div
                      className="mb-1.5 text-[10.5px] font-semibold tracking-wider uppercase"
                      style={{ color: "var(--fw-text-muted)" }}
                    >
                      Animações & Rolagem
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <select
                        value={appearance.motionPreset}
                        onChange={(e) => patch({ motionPreset: e.target.value as MotionPreset })}
                        className="fw-input px-2.5 py-1.5 text-[11.5px]"
                      >
                        <option value="cinematic">Motion: Cinematográfico</option>
                        <option value="fluid">Motion: Fluido</option>
                        <option value="snappy">Motion: Ágil</option>
                        <option value="reduced">Motion: Reduzido</option>
                      </select>
                      <select
                        value={appearance.scrollFeel}
                        onChange={(e) => patch({ scrollFeel: e.target.value as ScrollFeel })}
                        className="fw-input px-2.5 py-1.5 text-[11.5px]"
                      >
                        <option value="apple">Rolagem: Elástico Suave</option>
                        <option value="ultra">Rolagem: Ultra Fluida</option>
                        <option value="native">Rolagem: Nativa</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-1">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  type="button"
                  onClick={() => setStep(2)}
                  className="fw-btn-primary flex items-center gap-2 px-7 py-2.5 text-[13.5px] cursor-pointer"
                >
                  <span>Próximo: Criar Meu Perfil</span>
                  <ArrowRight size={16} />
                </motion.button>
              </div>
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

              {/* Avatar Picker */}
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
                      Preenche exemplos de receitas, salário, caixinhas e faturas para explorar
                    </div>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={loadDemo}
                  onChange={(e) => setLoadDemo(e.target.checked)}
                  className="h-4 w-4 accent-blue-500 cursor-pointer"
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
