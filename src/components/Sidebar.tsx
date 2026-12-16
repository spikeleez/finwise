import { motion } from "framer-motion";
import {
  LayoutDashboard,
  ArrowUpDown,
  CreditCard,
  Target,
  TrendingUp,
  PiggyBank,
  Wallet,
  Settings,
  Plus,
  Sun,
  Moon,
  Contrast,
  Printer,
} from "lucide-react";
import type { NavTab, ThemeMode } from "../types";

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  theme: ThemeMode;
  onChangeTheme: (theme: ThemeMode, origin?: { x: number; y: number }) => void;
  onPrint: () => void;
  onOpenNewTx: () => void;
}

const PRIMARY_ITEMS: { id: NavTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: "dashboard", label: "Visão Geral", icon: LayoutDashboard },
  { id: "transactions", label: "Lançamentos", icon: ArrowUpDown },
  { id: "cards", label: "Cartões & Faturas", icon: CreditCard },
  { id: "wealth", label: "Salário & Caixinhas", icon: PiggyBank },
  { id: "budgets", label: "Orçamentos & Metas", icon: Target },
  { id: "reports", label: "Relatórios & Previsões", icon: TrendingUp },
];

const SYSTEM_ITEMS: { id: NavTab; label: string; icon: typeof Wallet }[] = [
  { id: "accounts", label: "Contas & Carteiras", icon: Wallet },
  { id: "settings", label: "Configurações", icon: Settings },
];

const THEMES: { id: ThemeMode; title: string; icon: typeof Sun }[] = [
  { id: "light", title: "Tema Claro", icon: Sun },
  { id: "dark", title: "Tema Escuro (Cinza Grafite)", icon: Moon },
  { id: "blackout", title: "Tema Blackout (OLED)", icon: Contrast },
];

export function Sidebar({
  activeTab,
  onSelectTab,
  theme,
  onChangeTheme,
  onPrint,
  onOpenNewTx,
}: SidebarProps) {
  const renderNavItem = (item: {
    id: NavTab;
    label: string;
    icon: typeof LayoutDashboard;
  }) => {
    const Icon = item.icon;
    const active = activeTab === item.id;
    return (
      <button
        key={item.id}
        type="button"
        onClick={() => onSelectTab(item.id)}
        className="relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] transition-colors cursor-pointer"
        style={{
          color: active ? "var(--fw-accent-primary)" : "var(--fw-text-secondary)",
          fontWeight: active ? 600 : 500,
        }}
      >
        {active && (
          <motion.span
            layoutId="sidebar-active-pill"
            transition={{ type: "spring", stiffness: 450, damping: 34 }}
            className="absolute inset-0 rounded-xl"
            style={{
              background: "var(--fw-accent-gradient-soft)",
              border: "1px solid var(--fw-accent-primary)",
            }}
          />
        )}
        <Icon size={17} className="relative z-10" />
        <span className="relative z-10">{item.label}</span>
      </button>
    );
  };

  return (
    <aside
      className="relative z-20 flex h-full w-[240px] shrink-0 flex-col justify-between px-3.5 py-4 select-none"
      style={{
        backgroundColor: "var(--fw-bg-sidebar)",
        borderRight: "1px solid var(--fw-border-subtle)",
      }}
    >
      <div className="flex flex-col gap-4">
        {/* Brand */}
        <div className="flex items-center gap-2.5 px-1.5">
          <div
            className="fw-accent-bg flex h-8 w-8 items-center justify-center rounded-lg"
            style={{ boxShadow: "var(--fw-accent-glow-shadow)" }}
          >
            <TrendingUp
              size={17}
              strokeWidth={2.5}
              style={{ color: "var(--fw-text-on-accent)" }}
            />
          </div>
          <div>
            <div className="text-[16px] font-extrabold leading-tight tracking-tight">
              FinWise
            </div>
            <div
              className="text-[10.5px] leading-tight"
              style={{ color: "var(--fw-text-muted)" }}
            >
              Finanças Pessoais
            </div>
          </div>
        </div>

        {/* Primary CTA */}
        <motion.button
          whileHover={{ scale: 1.015 }}
          whileTap={{ scale: 0.98 }}
          type="button"
          onClick={onOpenNewTx}
          className="fw-btn-primary flex w-full items-center justify-center gap-2 px-3 py-2.5 text-[13px] cursor-pointer"
        >
          <Plus size={16} strokeWidth={2.4} />
          <span>Novo Lançamento</span>
        </motion.button>

        {/* Principal Nav */}
        <div className="flex flex-col gap-1">
          <div
            className="px-2.5 pb-1 text-[10px] font-semibold tracking-wider"
            style={{ color: "var(--fw-text-muted)" }}
          >
            PRINCIPAL
          </div>
          {PRIMARY_ITEMS.map(renderNavItem)}
        </div>

        {/* System Nav */}
        <div className="flex flex-col gap-1">
          <div
            className="px-2.5 pb-1 text-[10px] font-semibold tracking-wider"
            style={{ color: "var(--fw-text-muted)" }}
          >
            GESTÃO
          </div>
          {SYSTEM_ITEMS.map(renderNavItem)}
        </div>
      </div>

      {/* Bottom-Left Utility Dock: Icon-Only Theme Switcher + Print */}
      <div
        className="flex items-center justify-between gap-2 rounded-xl p-1.5"
        style={{
          backgroundColor: "var(--fw-bg-surface)",
          border: "1px solid var(--fw-border-subtle)",
        }}
      >
        <div
          className="flex items-center gap-0.5 rounded-lg p-0.5"
          style={{ backgroundColor: "var(--fw-bg-elevated)" }}
          role="group"
          aria-label="Alternar tema"
        >
          {THEMES.map((t) => {
            const Icon = t.icon;
            const active = theme === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  onChangeTheme(t.id, {
                    x: rect.left + rect.width / 2,
                    y: rect.top + rect.height / 2,
                  });
                }}
                title={t.title}
                aria-label={t.title}
                className="relative flex h-7 w-8 items-center justify-center rounded-md transition-colors cursor-pointer"
                style={{
                  color: active ? "var(--fw-accent-primary)" : "var(--fw-text-muted)",
                }}
              >
                {active && (
                  <motion.span
                    layoutId="sidebar-theme-pill"
                    transition={{ type: "spring", stiffness: 480, damping: 32 }}
                    className="absolute inset-0 rounded-md"
                    style={{
                      backgroundColor: "var(--fw-bg-surface)",
                      border: "1px solid var(--fw-border-default)",
                    }}
                  />
                )}
                <Icon size={14} className="relative z-10" />
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onPrint}
          title="Imprimir relatório mensal / Salvar PDF"
          className="flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg text-[11.5px] font-medium transition-colors hover:brightness-110 cursor-pointer"
          style={{
            backgroundColor: "var(--fw-bg-elevated)",
            color: "var(--fw-text-secondary)",
          }}
        >
          <Printer size={13.5} />
          <span>Imprimir</span>
        </button>
      </div>
    </aside>
  );
}
