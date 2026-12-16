import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  Plus,
  Minus,
  Trash2,
  Download,
  Upload,
  Users,
  Sparkles,
  BookOpen,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Palette,
  Wind,
  CreditCard,
  RotateCcw,
  Check,
  Search,
  LayoutGrid,
  ZoomIn,
  X,
} from "lucide-react";
import type { Account, CreditCard as CreditCardType, PaymentPreferences } from "../types";
import type { AutoUpdaterState } from "../hooks/useAutoUpdater";
import { formatBRL, parseBRLToCents } from "../lib/format";
import { PAYMENT_METHODS, PaymentMethodIcon } from "../components/PaymentMethodBadge";
import {
  ACCENT_PALETTES,
  DEFAULT_APPEARANCE,
  type AppearanceSettings,
  type GradientMode,
  type LayoutDensity,
  type MotionPreset,
  type ParticleDensity,
  type ScrollFeel,
} from "../lib/appearance";
import { searchSettings, type SettingsCategoryId } from "../lib/settingsSearch";

interface AccountsSettingsViewProps {
  mode: "accounts" | "settings";
  accounts: Account[];
  cards: CreditCardType[];
  profileName: string;
  profileCount: number;
  appearance: AppearanceSettings;
  onChangeAppearance: (next: AppearanceSettings) => void;
  zoomPercent: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onZoomReset: () => void;
  initialSettingsCategory?: SettingsCategoryId | "all";
  initialSettingsSearch?: string;
  paymentPreferences: PaymentPreferences;
  onSavePaymentPreferences: (prefs: {
    defaultPaymentMethod: string | null;
    defaultAccountId: string | null;
    defaultCardId: string | null;
  }) => Promise<void>;
  updater: AutoUpdaterState;
  onCreateAccount: (params: {
    name: string;
    accountType: string;
    initialBalanceCents: number;
  }) => Promise<void>;
  onDeleteAccount: (id: string) => Promise<void>;
  onOpenProfiles: () => void;
  onOpenTutorial: () => void;
  onExportJson: () => void;
  onImportJson: (jsonStr: string) => Promise<void>;
  onExportCsv: () => void;
  onSeedDemo: () => Promise<void>;
}

const ACC_TYPE_LABEL: Record<string, string> = {
  checking: "Conta Corrente",
  savings: "Poupança / Caixinha",
  cash: "Dinheiro em Espécie",
  investment: "Investimentos",
};

const SETTINGS_TABS: {
  id: SettingsCategoryId | "all";
  label: string;
  sub: string;
  icon: typeof Palette;
}[] = [
  { id: "all", label: "Visão Geral", sub: "Todas as opções", icon: LayoutGrid },
  { id: "appearance", label: "Aparência & Cores", sub: "Paletas, gradiente e densidade", icon: Palette },
  { id: "particles_motion", label: "Partículas & Rolagem", sub: "Constelação, movimento e zoom", icon: Wind },
  { id: "payment", label: "Pagamento Padrão", sub: "Selo, conta e cartão padrão", icon: CreditCard },
  { id: "profiles_data", label: "Perfis, Guia & Dados", sub: "Contas, tutorial e backups", icon: Users },
  { id: "updates", label: "Atualizações", sub: "Versão e novidades", icon: RefreshCw },
];

function ToggleSwitch({
  checked,
  disabled = false,
  onChange,
}: {
  checked: boolean;
  disabled?: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-all cursor-pointer disabled:opacity-40"
      style={{
        background: checked ? "var(--fw-accent-gradient)" : "var(--fw-bg-subtle)",
        border: checked ? "1px solid transparent" : "1px solid var(--fw-border-default)",
      }}
    >
      <span
        className="inline-block h-4.5 w-4.5 rounded-full bg-white shadow-sm transition-transform duration-200"
        style={{
          transform: checked ? "translateX(20px)" : "translateX(0px)",
        }}
      />
    </button>
  );
}

export function AccountsSettingsView({
  mode,
  accounts,
  cards,
  profileName,
  profileCount,
  appearance,
  onChangeAppearance,
  zoomPercent,
  onZoomIn,
  onZoomOut,
  onZoomReset,
  initialSettingsCategory = "all",
  initialSettingsSearch = "",
  paymentPreferences,
  onSavePaymentPreferences,
  updater,
  onCreateAccount,
  onDeleteAccount,
  onOpenProfiles,
  onOpenTutorial,
  onExportJson,
  onImportJson,
  onExportCsv,
  onSeedDemo,
}: AccountsSettingsViewProps) {
  const [name, setName] = useState("");
  const [accType, setAccType] = useState("checking");
  const [initStr, setInitStr] = useState("0,00");
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const [activeCategory, setActiveCategory] = useState<SettingsCategoryId | "all">(
    initialSettingsCategory
  );
  const [settingsQuery, setSettingsQuery] = useState(initialSettingsSearch);

  useEffect(() => {
    setActiveCategory(initialSettingsCategory);
  }, [initialSettingsCategory]);

  useEffect(() => {
    setSettingsQuery(initialSettingsSearch);
  }, [initialSettingsSearch]);

  const patchAppearance = (partial: Partial<AppearanceSettings>) => {
    onChangeAppearance({ ...appearance, ...partial });
  };

  const matchedCategories = useMemo(() => {
    if (!settingsQuery.trim()) return null;
    const hits = searchSettings(settingsQuery);
    return new Set<SettingsCategoryId>(hits.map((h) => h.category));
  }, [settingsQuery]);

  const isSectionVisible = (cat: SettingsCategoryId): boolean => {
    if (matchedCategories) {
      return matchedCategories.has(cat);
    }
    return activeCategory === "all" || activeCategory === cat;
  };

  const totalBalance = accounts.reduce((s, a) => s + a.current_balance_cents, 0);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight leading-tight">
            {mode === "accounts" ? "Contas & Carteiras" : "Configurações"}
          </h1>
          <p className="mt-0.5 text-[12.5px]" style={{ color: "var(--fw-text-secondary)" }}>
            {mode === "accounts"
              ? "Gerencie contas bancárias, reserva e dinheiro em espécie deste perfil"
              : "Personalize cores, densidade, partículas, rolagem, zoom, pagamento padrão e backups"}
          </p>
        </div>
      </div>

      {/* ACCOUNTS MODE */}
      {mode === "accounts" && (
        <>
          <div className="fw-card flex items-center justify-between px-5 py-4">
            <div>
              <div
                className="text-[10.5px] font-semibold tracking-wider"
                style={{ color: "var(--fw-text-muted)" }}
              >
                SALDO CONSOLIDADO DAS CONTAS
              </div>
              <div
                className="font-mono-num mt-0.5 text-[24px] font-bold"
                style={{ color: "var(--fw-accent-primary)" }}
              >
                {formatBRL(totalBalance)}
              </div>
            </div>
            <div className="text-right text-[12.5px]" style={{ color: "var(--fw-text-secondary)" }}>
              {accounts.length}{" "}
              {accounts.length === 1 ? "conta cadastrada" : "contas cadastradas"}
            </div>
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!name.trim()) return;
              setSaving(true);
              try {
                await onCreateAccount({
                  name: name.trim(),
                  accountType: accType,
                  initialBalanceCents: parseBRLToCents(initStr),
                });
                setName("");
                setInitStr("0,00");
              } finally {
                setSaving(false);
              }
            }}
            className="fw-card grid grid-cols-1 items-end gap-3 p-4 md:grid-cols-4"
          >
            <div>
              <label
                className="mb-1 block text-[11px] font-semibold"
                style={{ color: "var(--fw-text-secondary)" }}
              >
                Nome da Conta / Carteira
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: Conta Principal, Reserva..."
                className="fw-input w-full px-3 py-2 text-[13px]"
              />
            </div>
            <div>
              <label
                className="mb-1 block text-[11px] font-semibold"
                style={{ color: "var(--fw-text-secondary)" }}
              >
                Tipo
              </label>
              <select
                value={accType}
                onChange={(e) => setAccType(e.target.value)}
                className="fw-input w-full px-3 py-2 text-[13px]"
              >
                <option value="checking">Conta Corrente</option>
                <option value="savings">Poupança / Caixinha</option>
                <option value="cash">Dinheiro em Espécie</option>
                <option value="investment">Investimentos</option>
              </select>
            </div>
            <div>
              <label
                className="mb-1 block text-[11px] font-semibold"
                style={{ color: "var(--fw-text-secondary)" }}
              >
                Saldo Inicial (R$)
              </label>
              <input
                type="text"
                value={initStr}
                onChange={(e) => setInitStr(e.target.value)}
                className="fw-input font-mono-num w-full px-3 py-2 text-[13px]"
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="fw-btn-primary flex items-center justify-center gap-1.5 py-2 text-[13px] cursor-pointer disabled:opacity-60"
            >
              <Plus size={15} />
              <span>{saving ? "Salvando..." : "Adicionar Conta"}</span>
            </button>
          </form>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {accounts.map((acc) => (
              <motion.div
                key={acc.id}
                whileHover={{ y: -2 }}
                className="fw-card flex items-center justify-between gap-4 p-5"
              >
                <div>
                  <div className="text-[14px] font-bold">{acc.name}</div>
                  <div className="mt-0.5 text-[11.5px]" style={{ color: "var(--fw-text-muted)" }}>
                    {ACC_TYPE_LABEL[acc.account_type] ?? acc.account_type} · Inicial:{" "}
                    {formatBRL(acc.initial_balance_cents)}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono-num text-[17px] font-bold">
                    {formatBRL(acc.current_balance_cents)}
                  </span>
                  {accounts.length > 1 &&
                    (confirmDeleteId === acc.id ? (
                      <button
                        type="button"
                        onClick={async () => {
                          await onDeleteAccount(acc.id);
                          setConfirmDeleteId(null);
                        }}
                        className="rounded px-2 py-1 text-[10.5px] font-semibold cursor-pointer"
                        style={{
                          backgroundColor: "var(--fw-status-expense-bg)",
                          color: "var(--fw-status-expense)",
                        }}
                      >
                        Confirmar
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(acc.id)}
                        className="rounded p-1.5 opacity-60 hover:opacity-100 cursor-pointer"
                        style={{ color: "var(--fw-status-expense)" }}
                      >
                        <Trash2 size={15} />
                      </button>
                    ))}
                </div>
              </motion.div>
            ))}
          </div>
        </>
      )}

      {/* SETTINGS MODE — Modern 2-Column Categorized Settings Layout */}
      {mode === "settings" && (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[248px_minmax(0,1fr)]">
          {/* Left Sticky Category Navigation Rail */}
          <aside className="fw-card flex flex-col gap-3 p-3 lg:sticky lg:top-2">
            {/* Clean Filter Input (never clipped!) */}
            <div
              className="flex h-9 w-full items-center gap-2 rounded-xl px-3"
              style={{
                backgroundColor: "var(--fw-bg-elevated)",
                border: "1px solid var(--fw-border-default)",
              }}
            >
              <Search size={14} className="shrink-0" style={{ color: "var(--fw-text-muted)" }} />
              <input
                type="text"
                value={settingsQuery}
                onChange={(e) => {
                  setSettingsQuery(e.target.value);
                  if (e.target.value.trim()) setActiveCategory("all");
                }}
                placeholder="Filtrar opções..."
                className="min-w-0 flex-1 bg-transparent text-[12.5px] outline-none"
                style={{ color: "var(--fw-text-primary)" }}
              />
              {settingsQuery && (
                <button
                  type="button"
                  onClick={() => setSettingsQuery("")}
                  className="shrink-0 opacity-60 hover:opacity-100 cursor-pointer"
                  style={{ color: "var(--fw-text-secondary)" }}
                >
                  <X size={13} />
                </button>
              )}
            </div>

            <nav className="flex flex-col gap-1">
              {SETTINGS_TABS.map((tab) => {
                const Icon = tab.icon;
                const active = !settingsQuery.trim() && activeCategory === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setSettingsQuery("");
                      setActiveCategory(tab.id);
                    }}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-all cursor-pointer"
                    style={{
                      background: active ? "var(--fw-accent-gradient-soft)" : "transparent",
                      border: active
                        ? "1px solid var(--fw-accent-primary)"
                        : "1px solid transparent",
                    }}
                  >
                    <div
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                      style={{
                        backgroundColor: active
                          ? "var(--fw-accent-primary-soft)"
                          : "var(--fw-bg-elevated)",
                        color: active ? "var(--fw-accent-primary)" : "var(--fw-text-secondary)",
                      }}
                    >
                      <Icon size={15} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div
                        className="truncate text-[12.5px] font-semibold"
                        style={{
                          color: active ? "var(--fw-accent-primary)" : "var(--fw-text-primary)",
                        }}
                      >
                        {tab.label}
                      </div>
                      <div
                        className="truncate text-[10.5px]"
                        style={{ color: "var(--fw-text-muted)" }}
                      >
                        {tab.sub}
                      </div>
                    </div>
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* Right Settings Content Column */}
          <div className="flex min-w-0 flex-col gap-5">
            {matchedCategories && matchedCategories.size === 0 && (
              <div
                className="fw-card py-14 text-center text-[13px]"
                style={{ color: "var(--fw-text-muted)" }}
              >
                Nenhuma configuração encontrada para &ldquo;{settingsQuery}&rdquo;.
              </div>
            )}

            {/* CATEGORY 1: APARÊNCIA & CORES */}
            {isSectionVisible("appearance") && (
              <section className="fw-card flex flex-col gap-6 p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-[16.5px] font-bold tracking-tight">
                      Aparência, Cores & Espaçamento
                    </h2>
                    <p className="mt-0.5 text-[12px]" style={{ color: "var(--fw-text-secondary)" }}>
                      Escolha a paleta de destaque, estilo de gradiente e densidade dos cartões.
                      O tema Claro, Escuro e Blackout pode ser alternado no canto inferior esquerdo.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onChangeAppearance(DEFAULT_APPEARANCE)}
                    className="fw-btn-secondary inline-flex shrink-0 items-center gap-1.5 px-3 py-1.5 text-[11.5px] cursor-pointer"
                  >
                    <RotateCcw size={12.5} />
                    <span>Restaurar padrão</span>
                  </button>
                </div>

                {/* 8 Color Palettes */}
                <div className="flex flex-col gap-2.5">
                  <div
                    className="text-[11px] font-semibold tracking-wider uppercase"
                    style={{ color: "var(--fw-text-muted)" }}
                  >
                    Paleta de Cores
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 xl:grid-cols-4">
                    {ACCENT_PALETTES.map((pal) => {
                      const active = appearance.palette === pal.id;
                      return (
                        <motion.button
                          key={pal.id}
                          whileHover={{ y: -2 }}
                          whileTap={{ scale: 0.98 }}
                          type="button"
                          onClick={() => patchAppearance({ palette: pal.id })}
                          className="flex flex-col gap-2 rounded-xl p-3 text-left transition-all cursor-pointer"
                          style={{
                            backgroundColor: active
                              ? "var(--fw-accent-primary-soft)"
                              : "var(--fw-bg-elevated)",
                            border: active
                              ? `1.5px solid ${pal.primary}`
                              : "1px solid var(--fw-border-subtle)",
                          }}
                        >
                          <div
                            className="h-6 w-full rounded-lg"
                            style={{
                              background: `linear-gradient(135deg, ${pal.primary} 0%, ${pal.secondary} 65%, ${pal.tertiary} 100%)`,
                            }}
                          />
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="truncate text-[12px] font-semibold">{pal.name}</span>
                            {active && <Check size={13} className="shrink-0" style={{ color: pal.primary }} />}
                          </div>
                        </motion.button>
                      );
                    })}
                  </div>
                </div>

                {/* Gradient + Spacing Density */}
                <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                  <div className="flex flex-col gap-2">
                    <div
                      className="text-[11px] font-semibold tracking-wider uppercase"
                      style={{ color: "var(--fw-text-muted)" }}
                    >
                      Estilo de Gradiente
                    </div>
                    <div
                      className="grid grid-cols-3 gap-1.5 rounded-xl p-1"
                      style={{
                        backgroundColor: "var(--fw-bg-elevated)",
                        border: "1px solid var(--fw-border-subtle)",
                      }}
                    >
                      {(
                        [
                          { id: "subtle" as GradientMode, label: "Sutil", sub: "Refinado" },
                          { id: "vibrant" as GradientMode, label: "Vibrante", sub: "Multi-tons" },
                          { id: "solid" as GradientMode, label: "Sólido", sub: "Cor pura" },
                        ]
                      ).map((gm) => {
                        const active = appearance.gradientMode === gm.id;
                        return (
                          <button
                            key={gm.id}
                            type="button"
                            onClick={() => patchAppearance({ gradientMode: gm.id })}
                            className="flex flex-col items-center rounded-lg px-2 py-2.5 text-center transition-all cursor-pointer"
                            style={{
                              background: active ? "var(--fw-bg-surface)" : "transparent",
                              border: active
                                ? "1px solid var(--fw-accent-primary)"
                                : "1px solid transparent",
                            }}
                          >
                            <span
                              className="text-[12.5px] font-bold"
                              style={{
                                color: active
                                  ? "var(--fw-accent-primary)"
                                  : "var(--fw-text-primary)",
                              }}
                            >
                              {gm.label}
                            </span>
                            <span
                              className="text-[10.5px]"
                              style={{ color: "var(--fw-text-muted)" }}
                            >
                              {gm.sub}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex flex-col gap-2">
                    <div
                      className="text-[11px] font-semibold tracking-wider uppercase"
                      style={{ color: "var(--fw-text-muted)" }}
                    >
                      Espaçamento & Densidade
                    </div>
                    <div
                      className="grid grid-cols-3 gap-1.5 rounded-xl p-1"
                      style={{
                        backgroundColor: "var(--fw-bg-elevated)",
                        border: "1px solid var(--fw-border-subtle)",
                      }}
                    >
                      {(
                        [
                          { id: "compact" as LayoutDensity, label: "Compacto", sub: "Mais dados" },
                          { id: "elegant" as LayoutDensity, label: "Elegante", sub: "Equilibrado" },
                          { id: "spacious" as LayoutDensity, label: "Espaçoso", sub: "Mais respiro" },
                        ]
                      ).map((dn) => {
                        const active = appearance.density === dn.id;
                        return (
                          <button
                            key={dn.id}
                            type="button"
                            onClick={() => patchAppearance({ density: dn.id })}
                            className="flex flex-col items-center rounded-lg px-2 py-2.5 text-center transition-all cursor-pointer"
                            style={{
                              background: active ? "var(--fw-bg-surface)" : "transparent",
                              border: active
                                ? "1px solid var(--fw-accent-primary)"
                                : "1px solid transparent",
                            }}
                          >
                            <span
                              className="text-[12.5px] font-bold"
                              style={{
                                color: active
                                  ? "var(--fw-accent-primary)"
                                  : "var(--fw-text-primary)",
                              }}
                            >
                              {dn.label}
                            </span>
                            <span
                              className="text-[10.5px]"
                              style={{ color: "var(--fw-text-muted)" }}
                            >
                              {dn.sub}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Grouped Surface Finish Rows with Clean Toggle Switches */}
                <div
                  className="overflow-hidden rounded-xl"
                  style={{
                    backgroundColor: "var(--fw-bg-elevated)",
                    border: "1px solid var(--fw-border-subtle)",
                  }}
                >
                  {[
                    {
                      title: "Brilho ambiente no topo",
                      desc: "Halo luminoso sutil no fundo usando as cores da paleta selecionada",
                      val: appearance.ambientGlow,
                      set: (v: boolean) => patchAppearance({ ambientGlow: v }),
                    },
                    {
                      title: "Superfície translúcida nos cartões",
                      desc: "Efeito suave de vidro fosco que deixa as partículas respirarem no fundo",
                      val: appearance.glassCards,
                      set: (v: boolean) => patchAppearance({ glassCards: v }),
                    },
                    {
                      title: "Realce luminoso ao passar o mouse",
                      desc: "Destaque sutil nas bordas e superfície dos cartões ao interagir",
                      val: appearance.cardSpotlight,
                      set: (v: boolean) => patchAppearance({ cardSpotlight: v }),
                    },
                  ].map((row, idx) => (
                    <div
                      key={row.title}
                      className="flex items-center justify-between gap-4 px-4 py-3.5"
                      style={{
                        borderTop: idx > 0 ? "1px solid var(--fw-border-subtle)" : "none",
                      }}
                    >
                      <div className="min-w-0">
                        <div className="text-[13px] font-semibold">{row.title}</div>
                        <div className="text-[11.5px]" style={{ color: "var(--fw-text-muted)" }}>
                          {row.desc}
                        </div>
                      </div>
                      <ToggleSwitch checked={row.val} onChange={row.set} />
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* CATEGORY 2: PARTÍCULAS, ROLAGEM & ZOOM */}
            {isSectionVisible("particles_motion") && (
              <section className="fw-card flex flex-col gap-6 p-6">
                <div>
                  <h2 className="text-[16.5px] font-bold tracking-tight">
                    Partículas, Rolagem & Escala da Tela
                  </h2>
                  <p className="mt-0.5 text-[12px]" style={{ color: "var(--fw-text-secondary)" }}>
                    Ajuste a constelação interativa no fundo, suavidade da rolagem, perfil de
                    animações e o zoom da interface
                  </p>
                </div>

                {/* Constellation Block */}
                <div
                  className="overflow-hidden rounded-xl"
                  style={{
                    backgroundColor: "var(--fw-bg-elevated)",
                    border: "1px solid var(--fw-border-subtle)",
                  }}
                >
                  <div className="flex items-center justify-between gap-4 px-4 py-3.5">
                    <div>
                      <div className="text-[13px] font-semibold">Partículas Constelação</div>
                      <div className="text-[11.5px]" style={{ color: "var(--fw-text-muted)" }}>
                        Rede luminosa delicada no fundo nas cores da paleta ativa
                      </div>
                    </div>
                    <ToggleSwitch
                      checked={appearance.particlesEnabled}
                      onChange={(v) => patchAppearance({ particlesEnabled: v })}
                    />
                  </div>

                  <div
                    className="flex flex-wrap items-center justify-between gap-4 px-4 py-3.5"
                    style={{
                      borderTop: "1px solid var(--fw-border-subtle)",
                      opacity: appearance.particlesEnabled ? 1 : 0.45,
                    }}
                  >
                    <div>
                      <div className="text-[13px] font-semibold">Intensidade da Constelação</div>
                      <div className="text-[11.5px]" style={{ color: "var(--fw-text-muted)" }}>
                        Quantidade de pontos e conexões visíveis na tela
                      </div>
                    </div>
                    <div
                      className="flex items-center gap-1 rounded-lg p-1"
                      style={{ backgroundColor: "var(--fw-bg-surface)" }}
                    >
                      {(
                        [
                          { id: "subtle" as ParticleDensity, label: "Sutil" },
                          { id: "medium" as ParticleDensity, label: "Médio" },
                          { id: "intense" as ParticleDensity, label: "Intenso" },
                        ]
                      ).map((pd) => {
                        const active = appearance.particleDensity === pd.id;
                        return (
                          <button
                            key={pd.id}
                            type="button"
                            disabled={!appearance.particlesEnabled}
                            onClick={() => patchAppearance({ particleDensity: pd.id })}
                            className="rounded-md px-3 py-1.5 text-[11.5px] font-semibold transition-all cursor-pointer"
                            style={{
                              background: active ? "var(--fw-accent-gradient-soft)" : "transparent",
                              color: active
                                ? "var(--fw-accent-primary)"
                                : "var(--fw-text-secondary)",
                              border: active
                                ? "1px solid var(--fw-accent-primary)"
                                : "1px solid transparent",
                            }}
                          >
                            {pd.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div
                    className="flex items-center justify-between gap-4 px-4 py-3.5"
                    style={{
                      borderTop: "1px solid var(--fw-border-subtle)",
                      opacity: appearance.particlesEnabled ? 1 : 0.45,
                    }}
                  >
                    <div>
                      <div className="text-[13px] font-semibold">Reagir ao cursor</div>
                      <div className="text-[11.5px]" style={{ color: "var(--fw-text-muted)" }}>
                        Conecta e aproxima suavemente as partículas ao movimento do mouse
                      </div>
                    </div>
                    <ToggleSwitch
                      disabled={!appearance.particlesEnabled}
                      checked={appearance.particleCursorReact}
                      onChange={(v) => patchAppearance({ particleCursorReact: v })}
                    />
                  </div>
                </div>

                {/* Motion + Scroll Presets */}
                <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                  <div className="flex flex-col gap-2">
                    <div
                      className="text-[11px] font-semibold tracking-wider uppercase"
                      style={{ color: "var(--fw-text-muted)" }}
                    >
                      Perfil de Animações
                    </div>
                    <div
                      className="grid grid-cols-2 gap-1.5 rounded-xl p-1 sm:grid-cols-4"
                      style={{
                        backgroundColor: "var(--fw-bg-elevated)",
                        border: "1px solid var(--fw-border-subtle)",
                      }}
                    >
                      {(
                        [
                          { id: "cinematic" as MotionPreset, label: "Cinematográfico" },
                          { id: "fluid" as MotionPreset, label: "Fluido" },
                          { id: "snappy" as MotionPreset, label: "Ágil" },
                          { id: "reduced" as MotionPreset, label: "Reduzido" },
                        ]
                      ).map((mp) => {
                        const active = appearance.motionPreset === mp.id;
                        return (
                          <button
                            key={mp.id}
                            type="button"
                            onClick={() => patchAppearance({ motionPreset: mp.id })}
                            className="rounded-lg px-2 py-2 text-[11.5px] font-semibold transition-all cursor-pointer"
                            style={{
                              background: active ? "var(--fw-bg-surface)" : "transparent",
                              color: active
                                ? "var(--fw-accent-primary)"
                                : "var(--fw-text-secondary)",
                              border: active
                                ? "1px solid var(--fw-accent-primary)"
                                : "1px solid transparent",
                            }}
                          >
                            {mp.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex flex-col gap-2">
                    <div
                      className="text-[11px] font-semibold tracking-wider uppercase"
                      style={{ color: "var(--fw-text-muted)" }}
                    >
                      Estilo de Rolagem
                    </div>
                    <div
                      className="grid grid-cols-3 gap-1.5 rounded-xl p-1"
                      style={{
                        backgroundColor: "var(--fw-bg-elevated)",
                        border: "1px solid var(--fw-border-subtle)",
                      }}
                    >
                      {(
                        [
                          { id: "apple" as ScrollFeel, label: "Elástico Suave" },
                          { id: "ultra" as ScrollFeel, label: "Ultra Fluido" },
                          { id: "native" as ScrollFeel, label: "Nativo" },
                        ]
                      ).map((sf) => {
                        const active = appearance.scrollFeel === sf.id;
                        return (
                          <button
                            key={sf.id}
                            type="button"
                            onClick={() => patchAppearance({ scrollFeel: sf.id })}
                            className="rounded-lg px-2 py-2 text-[11.5px] font-semibold transition-all cursor-pointer"
                            style={{
                              background: active ? "var(--fw-bg-surface)" : "transparent",
                              color: active
                                ? "var(--fw-accent-primary)"
                                : "var(--fw-text-secondary)",
                              border: active
                                ? "1px solid var(--fw-accent-primary)"
                                : "1px solid transparent",
                            }}
                          >
                            {sf.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Progress bar + Zoom Controls */}
                <div
                  className="overflow-hidden rounded-xl"
                  style={{
                    backgroundColor: "var(--fw-bg-elevated)",
                    border: "1px solid var(--fw-border-subtle)",
                  }}
                >
                  <div className="flex items-center justify-between gap-4 px-4 py-3.5">
                    <div>
                      <div className="text-[13px] font-semibold">Barra de progresso de rolagem</div>
                      <div className="text-[11.5px]" style={{ color: "var(--fw-text-muted)" }}>
                        Linha fina no topo da janela indicando a posição da leitura
                      </div>
                    </div>
                    <ToggleSwitch
                      checked={appearance.scrollProgressBar}
                      onChange={(v) => patchAppearance({ scrollProgressBar: v })}
                    />
                  </div>

                  <div
                    className="flex flex-wrap items-center justify-between gap-4 px-4 py-3.5"
                    style={{ borderTop: "1px solid var(--fw-border-subtle)" }}
                  >
                    <div className="flex items-center gap-2.5">
                      <ZoomIn size={16} style={{ color: "var(--fw-accent-primary)" }} />
                      <div>
                        <div className="text-[13px] font-semibold">Zoom da Interface</div>
                        <div className="text-[11.5px]" style={{ color: "var(--fw-text-muted)" }}>
                          Atalhos rápidos: Ctrl + (aumentar), Ctrl - (diminuir) e Ctrl 0 (100%)
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={onZoomOut}
                        disabled={zoomPercent <= 75}
                        className="flex h-8 w-8 items-center justify-center rounded-lg transition-colors hover:brightness-115 disabled:opacity-40 cursor-pointer"
                        style={{
                          backgroundColor: "var(--fw-bg-surface)",
                          border: "1px solid var(--fw-border-default)",
                        }}
                      >
                        <Minus size={13} />
                      </button>
                      <span className="font-mono-num min-w-[52px] text-center text-[13px] font-bold">
                        {zoomPercent}%
                      </span>
                      <button
                        type="button"
                        onClick={onZoomIn}
                        disabled={zoomPercent >= 140}
                        className="flex h-8 w-8 items-center justify-center rounded-lg transition-colors hover:brightness-115 disabled:opacity-40 cursor-pointer"
                        style={{
                          backgroundColor: "var(--fw-bg-surface)",
                          border: "1px solid var(--fw-border-default)",
                        }}
                      >
                        <Plus size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={onZoomReset}
                        disabled={zoomPercent === 100}
                        className="fw-btn-secondary ml-1 inline-flex items-center gap-1 px-2.5 py-1.5 text-[11.5px] cursor-pointer disabled:opacity-40"
                      >
                        <RotateCcw size={11.5} />
                        <span>Redefinir</span>
                      </button>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* CATEGORY 3: PAGAMENTO PADRÃO */}
            {isSectionVisible("payment") && (
              <section className="fw-card flex flex-col gap-5 p-6">
                <div>
                  <h2 className="text-[16.5px] font-bold tracking-tight">
                    Método de Pagamento Padrão
                  </h2>
                  <p className="mt-0.5 text-[12px]" style={{ color: "var(--fw-text-secondary)" }}>
                    Defina a forma de pagamento, conta e cartão que já vêm selecionados ao abrir um
                    novo lançamento
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
                  {PAYMENT_METHODS.map((pm) => {
                    const active = paymentPreferences.default_payment_method === pm.id;
                    return (
                      <button
                        key={pm.id}
                        type="button"
                        onClick={() =>
                          onSavePaymentPreferences({
                            defaultPaymentMethod: active ? null : pm.id,
                            defaultAccountId: paymentPreferences.default_account_id,
                            defaultCardId: paymentPreferences.default_card_id,
                          })
                        }
                        className="flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-[12px] font-semibold transition-all cursor-pointer"
                        style={{
                          backgroundColor: active ? pm.bg : "var(--fw-bg-elevated)",
                          color: active ? pm.color : "var(--fw-text-secondary)",
                          border: active
                            ? `1.5px solid ${pm.color}`
                            : "1px solid var(--fw-border-subtle)",
                        }}
                      >
                        <PaymentMethodIcon
                          method={pm.id}
                          size={14}
                          color={active ? pm.color : undefined}
                        />
                        <span>{pm.shortLabel}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <label
                      className="mb-1.5 block text-[11.5px] font-semibold"
                      style={{ color: "var(--fw-text-secondary)" }}
                    >
                      Conta Padrão (PIX, Débito, Dinheiro, Boleto)
                    </label>
                    <select
                      value={paymentPreferences.default_account_id ?? ""}
                      onChange={(e) =>
                        onSavePaymentPreferences({
                          defaultPaymentMethod: paymentPreferences.default_payment_method,
                          defaultAccountId: e.target.value || null,
                          defaultCardId: paymentPreferences.default_card_id,
                        })
                      }
                      className="fw-input w-full px-3 py-2.5 text-[13px]"
                    >
                      <option value="">Primeira conta disponível</option>
                      {accounts.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      className="mb-1.5 block text-[11.5px] font-semibold"
                      style={{ color: "var(--fw-text-secondary)" }}
                    >
                      Cartão de Crédito Padrão (quando escolher Crédito)
                    </label>
                    <select
                      value={paymentPreferences.default_card_id ?? ""}
                      onChange={(e) =>
                        onSavePaymentPreferences({
                          defaultPaymentMethod: paymentPreferences.default_payment_method,
                          defaultAccountId: paymentPreferences.default_account_id,
                          defaultCardId: e.target.value || null,
                        })
                      }
                      className="fw-input w-full px-3 py-2.5 text-[13px]"
                    >
                      <option value="">Nenhum cartão padrão</option>
                      {cards.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.nickname}
                          {c.last4 ? ` •• ${c.last4}` : ""}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </section>
            )}

            {/* CATEGORY 4: PERFIS, GUIA RÁPIDO & BACKUP */}
            {isSectionVisible("profiles_data") && (
              <section className="fw-card flex flex-col gap-5 p-6">
                <div>
                  <h2 className="text-[16.5px] font-bold tracking-tight">
                    Perfis, Guia Rápido & Dados
                  </h2>
                  <p className="mt-0.5 text-[12px]" style={{ color: "var(--fw-text-secondary)" }}>
                    Perfil ativo: <strong>{profileName}</strong> · {profileCount}{" "}
                    {profileCount === 1 ? "perfil cadastrado" : "perfis cadastrados"} neste
                    computador
                  </p>
                </div>

                <input
                  ref={fileRef}
                  type="file"
                  accept=".json,application/json"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const text = await file.text();
                    await onImportJson(text);
                    e.target.value = "";
                  }}
                />

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {[
                    {
                      title: "Perfis & Senhas",
                      desc: "Criar, editar avatar ou proteger com senha",
                      icon: Users,
                      primary: true,
                      onClick: onOpenProfiles,
                    },
                    {
                      title: "Guia Rápido",
                      desc: "Rever o tutorial interativo passo a passo",
                      icon: BookOpen,
                      onClick: onOpenTutorial,
                    },
                    {
                      title: "Exportar Backup",
                      desc: "Baixar cópia completa em JSON",
                      icon: Download,
                      onClick: onExportJson,
                    },
                    {
                      title: "Restaurar Backup",
                      desc: "Importar um arquivo JSON salvo",
                      icon: Upload,
                      onClick: () => fileRef.current?.click(),
                    },
                    {
                      title: "Exportar Extrato CSV",
                      desc: "Planilha universal de lançamentos",
                      icon: Download,
                      onClick: onExportCsv,
                    },
                    {
                      title: "Dados de Exemplo",
                      desc: "Popular lançamentos para demonstração",
                      icon: Sparkles,
                      onClick: onSeedDemo,
                    },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.title}
                        type="button"
                        onClick={item.onClick}
                        className="flex items-start gap-3 rounded-xl p-3.5 text-left transition-all hover:brightness-110 cursor-pointer"
                        style={{
                          background: item.primary
                            ? "var(--fw-accent-gradient-soft)"
                            : "var(--fw-bg-elevated)",
                          border: item.primary
                            ? "1px solid var(--fw-accent-primary)"
                            : "1px solid var(--fw-border-subtle)",
                        }}
                      >
                        <div
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
                          style={{
                            backgroundColor: item.primary
                              ? "var(--fw-accent-primary-soft)"
                              : "var(--fw-bg-surface)",
                            color: item.primary
                              ? "var(--fw-accent-primary)"
                              : "var(--fw-text-secondary)",
                          }}
                        >
                          <Icon size={16} />
                        </div>
                        <div className="min-w-0">
                          <div className="text-[12.5px] font-bold">{item.title}</div>
                          <div
                            className="mt-0.5 text-[11px] leading-snug"
                            style={{ color: "var(--fw-text-muted)" }}
                          >
                            {item.desc}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {/* CATEGORY 5: ATUALIZAÇÕES */}
            {isSectionVisible("updates") && (
              <section className="fw-card flex flex-col gap-4 p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <h2 className="text-[16.5px] font-bold tracking-tight">
                        Atualizações do Aplicativo
                      </h2>
                      <span
                        className="font-mono-num rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                        style={{
                          backgroundColor: "var(--fw-bg-elevated)",
                          color: "var(--fw-text-secondary)",
                          border: "1px solid var(--fw-border-subtle)",
                        }}
                      >
                        Versão {updater.currentVersion}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[12px]" style={{ color: "var(--fw-text-secondary)" }}>
                      O FinWise verifica novas versões e correções automaticamente ao iniciar
                    </p>
                  </div>

                  <div className="flex items-center gap-2.5">
                    {updater.status === "available" && (
                      <button
                        type="button"
                        onClick={updater.downloadAndInstall}
                        className="fw-btn-primary flex items-center gap-1.5 px-4 py-2 text-[12px] cursor-pointer"
                      >
                        <Download size={14} />
                        <span>Instalar v{updater.availableVersion}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={
                        updater.status === "checking" ||
                        updater.status === "downloading" ||
                        updater.status === "installing"
                      }
                      onClick={() => updater.checkForUpdates(true)}
                      className="fw-btn-secondary flex items-center gap-1.5 px-3.5 py-2 text-[12px] cursor-pointer disabled:opacity-60"
                    >
                      <RefreshCw
                        size={14}
                        className={updater.status === "checking" ? "animate-spin" : ""}
                      />
                      <span>
                        {updater.status === "checking"
                          ? "Verificando..."
                          : "Verificar atualizações"}
                      </span>
                    </button>
                  </div>
                </div>

                {updater.status === "up-to-date" && (
                  <div
                    className="flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-[12px] font-medium"
                    style={{
                      backgroundColor: "var(--fw-status-income-bg)",
                      color: "var(--fw-status-income)",
                    }}
                  >
                    <CheckCircle2 size={15} />
                    <span>
                      Você já está usando a versão mais recente do FinWise (v{updater.currentVersion}
                      ).
                    </span>
                  </div>
                )}

                {updater.status === "available" && (
                  <div
                    className="flex flex-col gap-1 rounded-xl px-3.5 py-2.5 text-[12px]"
                    style={{
                      backgroundColor: "var(--fw-accent-primary-soft)",
                      border: "1px solid var(--fw-accent-primary)",
                    }}
                  >
                    <span className="font-semibold" style={{ color: "var(--fw-accent-primary)" }}>
                      {updater.isHotfix ? "Hotfix disponível" : "Nova versão disponível"}: v
                      {updater.availableVersion}
                    </span>
                    {updater.releaseNotes && (
                      <span
                        className="text-[11px] whitespace-pre-line"
                        style={{ color: "var(--fw-text-secondary)" }}
                      >
                        {updater.releaseNotes}
                      </span>
                    )}
                  </div>
                )}

                {(updater.status === "downloading" || updater.status === "installing") && (
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between text-[12px]">
                      <span style={{ color: "var(--fw-text-secondary)" }}>
                        {updater.status === "installing"
                          ? "Instalando atualização e reiniciando..."
                          : "Baixando atualização..."}
                      </span>
                      <span className="font-mono-num font-semibold">{updater.progress}%</span>
                    </div>
                    <div
                      className="h-2 w-full overflow-hidden rounded-full"
                      style={{ backgroundColor: "var(--fw-bg-elevated)" }}
                    >
                      <div
                        className="h-full rounded-full transition-all duration-200"
                        style={{
                          width: `${Math.max(6, updater.progress)}%`,
                          background: "var(--fw-accent-gradient)",
                        }}
                      />
                    </div>
                  </div>
                )}

                {updater.status === "error" && updater.errorMessage && (
                  <div
                    className="flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-[12px]"
                    style={{
                      backgroundColor: "var(--fw-status-expense-bg)",
                      color: "var(--fw-status-expense)",
                    }}
                  >
                    <AlertCircle size={15} />
                    <span>{updater.errorMessage}</span>
                  </div>
                )}
              </section>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
