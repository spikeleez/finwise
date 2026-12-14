import { motion } from "framer-motion";
import { Search, ChevronLeft, ChevronRight, Calendar, Printer } from "lucide-react";
import type { ThemeMode } from "../types";
import { MONTHS_PT } from "../lib/format";

interface TopbarProps {
  profileName: string;
  year: number;
  month: number;
  onShiftMonth: (delta: number) => void;
  theme: ThemeMode;
  onChangeTheme: (theme: ThemeMode) => void;
  globalSearch: string;
  onGlobalSearchChange: (val: string) => void;
  onSearchSubmit: () => void;
  onPrint: () => void;
}

const THEMES: { id: ThemeMode; label: string }[] = [
  { id: "light", label: "Light" },
  { id: "dark", label: "Dark" },
  { id: "blackout", label: "Blackout" },
];

export function Topbar({
  profileName,
  year,
  month,
  onShiftMonth,
  theme,
  onChangeTheme,
  globalSearch,
  onGlobalSearchChange,
  onSearchSubmit,
  onPrint,
}: TopbarProps) {
  return (
    <header
      className="flex h-12 shrink-0 items-center justify-between gap-3 px-4 select-none"
      style={{
        backgroundColor: "var(--fw-bg-sidebar)",
        borderBottom: "1px solid var(--fw-border-subtle)",
      }}
    >
      {/* Left: Global Month Selector + Profile */}
      <div className="flex items-center gap-3">
        <div
          className="flex items-center gap-1.5 rounded-lg px-2 py-1"
          style={{
            backgroundColor: "var(--fw-bg-surface)",
            border: "1px solid var(--fw-border-default)",
          }}
        >
          <button
            type="button"
            onClick={() => onShiftMonth(-1)}
            className="rounded p-0.5 transition-colors hover:opacity-80 cursor-pointer"
            style={{ color: "var(--fw-text-secondary)" }}
            title="Mês anterior"
          >
            <ChevronLeft size={15} />
          </button>
          <Calendar size={13} style={{ color: "var(--fw-accent-primary)" }} />
          <span className="min-w-[114px] text-center text-[12px] font-semibold">
            {MONTHS_PT[month - 1]} {year}
          </span>
          <button
            type="button"
            onClick={() => onShiftMonth(1)}
            className="rounded p-0.5 transition-colors hover:opacity-80 cursor-pointer"
            style={{ color: "var(--fw-text-secondary)" }}
            title="Próximo mês"
          >
            <ChevronRight size={15} />
          </button>
        </div>

        <span
          className="hidden text-[12px] font-medium xl:inline"
          style={{ color: "var(--fw-text-secondary)" }}
        >
          <strong style={{ color: "var(--fw-text-primary)" }}>{profileName}</strong>
        </span>
      </div>

      {/* Quick Search (searches description, notes, services) */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSearchSubmit();
        }}
        className="flex h-8 w-[280px] items-center gap-2 rounded-lg px-3 lg:w-[340px]"
        style={{
          backgroundColor: "var(--fw-bg-elevated)",
          border: "1px solid var(--fw-border-subtle)",
        }}
      >
        <Search size={14} style={{ color: "var(--fw-text-muted)" }} />
        <input
          id="fw-global-search"
          type="text"
          value={globalSearch}
          onChange={(e) => onGlobalSearchChange(e.target.value)}
          placeholder="Buscar lançamentos, notas ou serviços..."
          className="w-full bg-transparent text-[12px] outline-none"
          style={{ color: "var(--fw-text-primary)" }}
        />
        <kbd
          className="font-mono-num shrink-0 rounded px-1.5 py-0.5 text-[10px]"
          style={{
            backgroundColor: "var(--fw-bg-surface)",
            border: "1px solid var(--fw-border-default)",
            color: "var(--fw-text-secondary)",
          }}
        >
          Ctrl K
        </kbd>
      </form>

      {/* Right: Print button + Animated Theme Switcher */}
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={onPrint}
          title="Imprimir relatório mensal / Salvar PDF"
          className="fw-btn-secondary hidden items-center gap-1.5 px-2.5 py-1 text-[11px] sm:flex cursor-pointer"
        >
          <Printer size={13} />
          <span>Imprimir</span>
        </button>

        <div
          className="flex items-center gap-0.5 rounded-lg p-1"
          style={{
            backgroundColor: "var(--fw-bg-elevated)",
            border: "1px solid var(--fw-border-subtle)",
          }}
        >
          {THEMES.map((t) => {
            const active = theme === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onChangeTheme(t.id)}
                className="relative rounded-md px-2.5 py-1 text-[11px] transition-colors cursor-pointer"
                style={{
                  color: active ? "var(--fw-text-primary)" : "var(--fw-text-secondary)",
                  fontWeight: active ? 600 : 500,
                }}
              >
                {active && (
                  <motion.span
                    layoutId="theme-active-pill"
                    transition={{ type: "spring", stiffness: 480, damping: 34 }}
                    className="absolute inset-0 rounded-md"
                    style={{
                      backgroundColor: "var(--fw-bg-surface)",
                      border: "1px solid var(--fw-border-default)",
                    }}
                  />
                )}
                <span className="relative z-10">{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
}
