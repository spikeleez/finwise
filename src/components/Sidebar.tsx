import { motion } from "framer-motion";
import {
  LayoutDashboard,
  ArrowUpDown,
  CreditCard,
  Target,
  TrendingUp,
  Wallet,
  Settings,
  Plus,
  ChevronsUpDown,
  Lock,
  BookOpen,
} from "lucide-react";
import type { NavTab, ProfileSummary } from "../types";
import { ProfileAvatar } from "./ProfileAvatar";

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  activeProfile: ProfileSummary | null;
  profileCount: number;
  onOpenNewTx: () => void;
  onOpenProfiles: () => void;
  onOpenTutorial: () => void;
}

const PRIMARY_ITEMS: { id: NavTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: "dashboard", label: "Visão Geral", icon: LayoutDashboard },
  { id: "transactions", label: "Lançamentos", icon: ArrowUpDown },
  { id: "cards", label: "Cartões & Faturas", icon: CreditCard },
  { id: "budgets", label: "Orçamentos & Metas", icon: Target },
  { id: "reports", label: "Relatórios", icon: TrendingUp },
];

const SYSTEM_ITEMS: { id: NavTab; label: string; icon: typeof Wallet }[] = [
  { id: "accounts", label: "Contas & Carteiras", icon: Wallet },
  { id: "settings", label: "Configurações", icon: Settings },
];

export function Sidebar({
  activeTab,
  onSelectTab,
  activeProfile,
  profileCount,
  onOpenNewTx,
  onOpenProfiles,
  onOpenTutorial,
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
        className="relative flex w-full items-center gap-3 rounded-lg px-3 py-2 text-[13px] transition-colors cursor-pointer"
        style={{
          color: active ? "var(--fw-accent-primary)" : "var(--fw-text-secondary)",
          fontWeight: active ? 600 : 500,
        }}
      >
        {active && (
          <motion.span
            layoutId="sidebar-active-pill"
            transition={{ type: "spring", stiffness: 450, damping: 34 }}
            className="absolute inset-0 rounded-lg"
            style={{
              backgroundColor: "var(--fw-accent-primary-soft)",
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
      className="flex h-full w-[240px] shrink-0 flex-col justify-between px-3.5 py-4 select-none"
      style={{
        backgroundColor: "var(--fw-bg-sidebar)",
        borderRight: "1px solid var(--fw-border-subtle)",
      }}
    >
      <div className="flex flex-col gap-3.5">
        {/* Brand */}
        <div className="flex items-center gap-2.5 px-1">
          <div
            className="flex h-8 w-8 items-center justify-center rounded-lg"
            style={{ backgroundColor: "var(--fw-accent-primary)" }}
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
              className="text-[10px] leading-tight"
              style={{ color: "var(--fw-text-muted)" }}
            >
              Finanças Pessoais
            </div>
          </div>
        </div>

        {/* Multi-Profile Switcher with custom Avatar */}
        <motion.button
          whileHover={{ y: -1 }}
          whileTap={{ scale: 0.985 }}
          type="button"
          onClick={onOpenProfiles}
          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors cursor-pointer"
          style={{
            backgroundColor: "var(--fw-bg-surface)",
            border: "1px solid var(--fw-border-default)",
          }}
          title="Trocar, personalizar avatar ou criar perfil"
        >
          <ProfileAvatar
            pattern={activeProfile?.avatar_pattern ?? "starburst"}
            color={activeProfile?.color ?? "#6C63B8"}
            size={34}
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1 text-[12px] font-semibold leading-tight">
              <span className="truncate">{activeProfile?.name ?? "Meu Perfil"}</span>
              {activeProfile?.has_password && (
                <Lock size={10} style={{ color: "var(--fw-text-muted)" }} />
              )}
            </div>
            <div
              className="truncate text-[10px] leading-tight"
              style={{ color: "var(--fw-text-muted)" }}
            >
              {profileCount} {profileCount === 1 ? "perfil" : "perfis"} · Trocar
            </div>
          </div>
          <ChevronsUpDown size={14} style={{ color: "var(--fw-text-secondary)" }} />
        </motion.button>

        {/* Primary CTA */}
        <motion.button
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.98 }}
          type="button"
          onClick={onOpenNewTx}
          className="fw-btn-primary flex w-full items-center justify-center gap-2 px-3 py-2.5 text-[13px] cursor-pointer"
        >
          <Plus size={16} strokeWidth={2.4} />
          <span>Novo Lançamento</span>
        </motion.button>

        {/* Principal Nav */}
        <div className="mt-0.5 flex flex-col gap-1">
          <div
            className="px-2.5 pb-1 text-[10px] font-semibold tracking-wider"
            style={{ color: "var(--fw-text-muted)" }}
          >
            PRINCIPAL
          </div>
          {PRIMARY_ITEMS.map(renderNavItem)}
        </div>

        {/* System Nav */}
        <div className="mt-0.5 flex flex-col gap-1">
          <div
            className="px-2.5 pb-1 text-[10px] font-semibold tracking-wider"
            style={{ color: "var(--fw-text-muted)" }}
          >
            GESTÃO
          </div>
          {SYSTEM_ITEMS.map(renderNavItem)}
        </div>
      </div>

      {/* Clean Quick Help / Tutorial Button */}
      <button
        type="button"
        onClick={onOpenTutorial}
        className="flex items-center gap-2.5 rounded-lg p-3 text-left transition-colors cursor-pointer hover:brightness-110"
        style={{
          backgroundColor: "var(--fw-bg-surface)",
          border: "1px solid var(--fw-border-subtle)",
        }}
      >
        <div
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md"
          style={{
            backgroundColor: "var(--fw-accent-primary-soft)",
            color: "var(--fw-accent-primary)",
          }}
        >
          <BookOpen size={14} />
        </div>
        <div>
          <div className="text-[11px] font-semibold">Guia Rápido</div>
          <div className="text-[10px]" style={{ color: "var(--fw-text-muted)" }}>
            Rever o tutorial do app
          </div>
        </div>
      </button>
    </aside>
  );
}
