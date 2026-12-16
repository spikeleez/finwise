import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Search,
  ChevronLeft,
  ChevronRight,
  Calendar,
  Lock,
  Settings,
  ArrowUpRight,
  ChevronDown,
  Check,
  UserPlus,
  Pencil,
  Users,
  KeyRound,
} from "lucide-react";
import type { ProfileSummary } from "../types";
import { MONTHS_PT } from "../lib/format";
import { ProfileAvatar } from "./ProfileAvatar";
import { searchSettings, type SettingsCategoryId } from "../lib/settingsSearch";

interface TopbarProps {
  activeProfile: ProfileSummary | null;
  profiles: ProfileSummary[];
  year: number;
  month: number;
  onShiftMonth: (delta: number) => void;
  onSwitchProfile: (profileId: string, password?: string | null) => Promise<void>;
  onOpenProfiles: (mode?: "list" | "create" | "edit") => void;
  globalSearch: string;
  onGlobalSearchChange: (val: string) => void;
  onSearchSubmit: () => void;
  onJumpToSetting: (category: SettingsCategoryId, query: string) => void;
}

export function Topbar({
  activeProfile,
  profiles,
  year,
  month,
  onShiftMonth,
  onSwitchProfile,
  onOpenProfiles,
  globalSearch,
  onGlobalSearchChange,
  onSearchSubmit,
  onJumpToSetting,
}: TopbarProps) {
  const [searchFocused, setSearchFocused] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [unlockingId, setUnlockingId] = useState<string | null>(null);
  const [unlockPassword, setUnlockPassword] = useState("");
  const [unlockError, setUnlockError] = useState<string | null>(null);
  const [switching, setSwitching] = useState(false);

  const searchWrapRef = useRef<HTMLDivElement | null>(null);
  const profileWrapRef = useRef<HTMLDivElement | null>(null);

  const settingsMatches = useMemo(() => searchSettings(globalSearch), [globalSearch]);
  const otherProfiles = useMemo(
    () => profiles.filter((p) => p.id !== activeProfile?.id),
    [profiles, activeProfile?.id]
  );

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
      if (profileWrapRef.current && !profileWrapRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
        setUnlockingId(null);
        setUnlockPassword("");
        setUnlockError(null);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSearchFocused(false);
        setProfileMenuOpen(false);
        setUnlockingId(null);
        setUnlockPassword("");
        setUnlockError(null);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    window.addEventListener("keydown", onEsc);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      window.removeEventListener("keydown", onEsc);
    };
  }, []);

  const showSearchDropdown = searchFocused && globalSearch.trim().length > 0;

  const handleQuickSwitch = async (profile: ProfileSummary) => {
    setUnlockError(null);
    if (profile.has_password) {
      setUnlockingId((prev) => (prev === profile.id ? null : profile.id));
      setUnlockPassword("");
      return;
    }
    setSwitching(true);
    try {
      await onSwitchProfile(profile.id, null);
      setProfileMenuOpen(false);
    } catch (err) {
      setUnlockError(String(err));
    } finally {
      setSwitching(false);
    }
  };

  const handleUnlockSubmit = async (e: React.FormEvent, profileId: string) => {
    e.preventDefault();
    setUnlockError(null);
    setSwitching(true);
    try {
      await onSwitchProfile(profileId, unlockPassword);
      setProfileMenuOpen(false);
      setUnlockingId(null);
      setUnlockPassword("");
    } catch (err) {
      setUnlockError(String(err).replace(/^Error:\s*/i, ""));
    } finally {
      setSwitching(false);
    }
  };

  return (
    <header
      className="relative z-30 flex h-13 shrink-0 items-center justify-between gap-4 px-4 select-none"
      style={{
        backgroundColor: "var(--fw-bg-sidebar)",
        borderBottom: "1px solid var(--fw-border-subtle)",
      }}
    >
      {/* Left: Global Month Selector */}
      <div className="flex shrink-0 items-center gap-3">
        <div
          className="flex items-center gap-1.5 rounded-xl px-2.5 py-1.5"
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
          <span className="min-w-[118px] text-center text-[12.5px] font-semibold">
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
      </div>

      {/* Center: Global Search (Transactions + Settings — spacious & never clipped!) */}
      <div ref={searchWrapRef} className="relative min-w-0 flex-1 max-w-[480px]">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setSearchFocused(false);
            onSearchSubmit();
          }}
          className="flex h-9 w-full items-center gap-2.5 rounded-xl px-3 transition-all"
          style={{
            backgroundColor: "var(--fw-bg-elevated)",
            border: searchFocused
              ? "1px solid var(--fw-accent-primary)"
              : "1px solid var(--fw-border-subtle)",
            boxShadow: searchFocused ? "0 0 0 3px var(--fw-accent-ring)" : "none",
          }}
        >
          <Search size={14} className="shrink-0" style={{ color: "var(--fw-text-muted)" }} />
          <input
            id="fw-global-search"
            type="text"
            value={globalSearch}
            onFocus={() => setSearchFocused(true)}
            onChange={(e) => onGlobalSearchChange(e.target.value)}
            placeholder="Buscar lançamentos ou configurações..."
            className="min-w-0 flex-1 bg-transparent text-[12.5px] outline-none"
            style={{ color: "var(--fw-text-primary)" }}
          />
          <kbd
            className="font-mono-num shrink-0 rounded-md px-1.5 py-0.5 text-[10px]"
            style={{
              backgroundColor: "var(--fw-bg-surface)",
              border: "1px solid var(--fw-border-default)",
              color: "var(--fw-text-secondary)",
            }}
          >
            Ctrl K
          </kbd>
        </form>

        {/* Smart Dropdown: Instant Settings Results + Quick Jump to Transactions */}
        <AnimatePresence>
          {showSearchDropdown && (
            <motion.div
              initial={{ opacity: 0, y: 6, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 4, scale: 0.98 }}
              transition={{ duration: 0.14 }}
              className="absolute top-11 right-0 left-0 z-50 overflow-hidden rounded-xl p-1.5 shadow-2xl"
              style={{
                backgroundColor: "var(--fw-bg-surface)",
                border: "1px solid var(--fw-border-default)",
                boxShadow: "var(--fw-shadow-modal)",
              }}
            >
              <button
                type="button"
                onClick={() => {
                  setSearchFocused(false);
                  onSearchSubmit();
                }}
                className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-[12px] transition-colors hover:brightness-110 cursor-pointer"
                style={{ backgroundColor: "var(--fw-bg-elevated)" }}
              >
                <span className="flex min-w-0 items-center gap-2 font-medium">
                  <Search size={13} className="shrink-0" style={{ color: "var(--fw-accent-primary)" }} />
                  <span className="truncate">
                    Buscar <strong>&ldquo;{globalSearch.trim()}&rdquo;</strong> nos Lançamentos
                  </span>
                </span>
                <ArrowUpRight size={13} className="shrink-0" style={{ color: "var(--fw-text-muted)" }} />
              </button>

              {settingsMatches.length > 0 && (
                <div className="mt-1.5 flex flex-col gap-0.5">
                  <div
                    className="px-2.5 py-1 text-[10px] font-semibold tracking-wider uppercase"
                    style={{ color: "var(--fw-text-muted)" }}
                  >
                    Configurações Encontradas
                  </div>
                  {settingsMatches.slice(0, 5).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSearchFocused(false);
                        onJumpToSetting(item.category, globalSearch.trim());
                      }}
                      className="flex w-full items-start justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition-colors hover:brightness-115 cursor-pointer"
                      style={{ backgroundColor: "transparent" }}
                    >
                      <div className="flex min-w-0 items-start gap-2">
                        <Settings
                          size={13}
                          className="mt-0.5 shrink-0"
                          style={{ color: "var(--fw-accent-primary)" }}
                        />
                        <div className="min-w-0">
                          <div className="truncate text-[12px] font-semibold">{item.title}</div>
                          <div
                            className="truncate text-[10.5px]"
                            style={{ color: "var(--fw-text-muted)" }}
                          >
                            {item.categoryLabel} · {item.description}
                          </div>
                        </div>
                      </div>
                      <ArrowUpRight
                        size={12}
                        className="mt-1 shrink-0"
                        style={{ color: "var(--fw-text-muted)" }}
                      />
                    </button>
                  ))}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Right: Anchored Profile Pill & Dropdown Menu */}
      <div ref={profileWrapRef} className="relative shrink-0">
        <button
          type="button"
          onClick={() => {
            setProfileMenuOpen((v) => !v);
            setUnlockingId(null);
            setUnlockError(null);
          }}
          title="Alternar perfil, editar ou criar nova conta"
          className="flex items-center gap-2.5 rounded-full py-1 pr-3 pl-1.5 transition-all hover:brightness-110 cursor-pointer"
          style={{
            backgroundColor: "var(--fw-bg-surface)",
            border: profileMenuOpen
              ? "1px solid var(--fw-accent-primary)"
              : "1px solid var(--fw-border-default)",
            boxShadow: profileMenuOpen ? "0 0 0 3px var(--fw-accent-ring)" : "none",
          }}
        >
          <ProfileAvatar
            pattern={activeProfile?.avatar_pattern ?? "starburst"}
            color={activeProfile?.color ?? "#3B82F6"}
            size={28}
          />
          <div className="flex items-center gap-1.5 text-left">
            <span className="max-w-[140px] truncate text-[12.5px] font-semibold">
              {activeProfile?.name ?? "Meu Perfil"}
            </span>
            {activeProfile?.has_password && (
              <Lock size={11} style={{ color: "var(--fw-text-muted)" }} />
            )}
            <ChevronDown
              size={13}
              className="transition-transform duration-200"
              style={{
                color: "var(--fw-text-muted)",
                transform: profileMenuOpen ? "rotate(180deg)" : "rotate(0deg)",
              }}
            />
          </div>
        </button>

        {/* Anchored Glass Popover Dropdown */}
        <AnimatePresence>
          {profileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: 6, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 4, scale: 0.96 }}
              transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
              className="absolute top-11 right-0 z-50 w-[304px] origin-top-right overflow-hidden rounded-2xl p-2 shadow-2xl"
              style={{
                backgroundColor: "var(--fw-bg-surface)",
                border: "1px solid var(--fw-border-default)",
                boxShadow: "var(--fw-shadow-modal)",
              }}
            >
              {/* Active Profile Header Card */}
              <div
                className="flex items-center justify-between gap-2.5 rounded-xl p-2.5"
                style={{
                  background: "var(--fw-accent-gradient-soft)",
                  border: "1px solid var(--fw-border-subtle)",
                }}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <ProfileAvatar
                    pattern={activeProfile?.avatar_pattern ?? "starburst"}
                    color={activeProfile?.color ?? "#3B82F6"}
                    size={38}
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-[13px] font-bold">
                        {activeProfile?.name ?? "Meu Perfil"}
                      </span>
                      {activeProfile?.has_password && (
                        <Lock size={11} style={{ color: "var(--fw-accent-primary)" }} />
                      )}
                    </div>
                    <div className="flex items-center gap-1 text-[11px]" style={{ color: "var(--fw-status-income)" }}>
                      <Check size={11} />
                      <span className="font-medium">Perfil ativo</span>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    onOpenProfiles("edit");
                  }}
                  title="Editar nome, avatar ou senha"
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors hover:brightness-115 cursor-pointer"
                  style={{
                    backgroundColor: "var(--fw-bg-surface)",
                    border: "1px solid var(--fw-border-default)",
                    color: "var(--fw-text-secondary)",
                  }}
                >
                  <Pencil size={12.5} />
                </button>
              </div>

              {/* Other Profiles List */}
              {otherProfiles.length > 0 && (
                <div className="mt-2">
                  <div
                    className="px-2 pb-1 text-[10px] font-semibold tracking-wider uppercase"
                    style={{ color: "var(--fw-text-muted)" }}
                  >
                    Alternar conta
                  </div>
                  <div className="flex max-h-[210px] flex-col gap-1 overflow-y-auto">
                    {otherProfiles.map((prof) => {
                      const isUnlocking = unlockingId === prof.id;
                      return (
                        <div key={prof.id} className="flex flex-col gap-1">
                          <button
                            type="button"
                            disabled={switching}
                            onClick={() => handleQuickSwitch(prof)}
                            className="flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left transition-colors hover:brightness-115 cursor-pointer disabled:opacity-60"
                            style={{
                              backgroundColor: isUnlocking
                                ? "var(--fw-bg-elevated)"
                                : "transparent",
                            }}
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              <ProfileAvatar
                                pattern={prof.avatar_pattern || "starburst"}
                                color={prof.color || "#3B82F6"}
                                size={28}
                              />
                              <span className="truncate text-[12.5px] font-semibold">
                                {prof.name}
                              </span>
                            </div>
                            {prof.has_password ? (
                              <span
                                className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium"
                                style={{
                                  backgroundColor: "var(--fw-bg-elevated)",
                                  color: "var(--fw-text-muted)",
                                }}
                              >
                                <Lock size={9.5} />
                                Senha
                              </span>
                            ) : (
                              <span
                                className="text-[10.5px] font-medium"
                                style={{ color: "var(--fw-text-muted)" }}
                              >
                                Trocar
                              </span>
                            )}
                          </button>

                          {/* Inline Password Unlock right inside the Dropdown (Zero-Glitch Tween) */}
                          <AnimatePresence initial={false}>
                            {isUnlocking && (
                              <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: "auto" }}
                                exit={{ opacity: 0, height: 0 }}
                                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                                className="overflow-hidden"
                              >
                                <form
                                  onSubmit={(e) => handleUnlockSubmit(e, prof.id)}
                                  className="flex flex-col gap-1.5 px-2 pb-1.5"
                                >
                                <div className="flex items-center gap-1.5">
                                  <div
                                    className="flex flex-1 items-center gap-1.5 rounded-lg px-2.5 py-1.5"
                                    style={{
                                      backgroundColor: "var(--fw-bg-elevated)",
                                      border: "1px solid var(--fw-border-default)",
                                    }}
                                  >
                                    <KeyRound size={12} style={{ color: "var(--fw-text-muted)" }} />
                                    <input
                                      type="password"
                                      autoFocus
                                      value={unlockPassword}
                                      onChange={(e) => setUnlockPassword(e.target.value)}
                                      placeholder="Digite a senha..."
                                      className="w-full bg-transparent text-[12px] outline-none"
                                    />
                                  </div>
                                  <button
                                    type="submit"
                                    disabled={switching}
                                    className="fw-btn-primary rounded-lg px-3 py-1.5 text-[11.5px] cursor-pointer disabled:opacity-60"
                                  >
                                    Entrar
                                  </button>
                                </div>
                                {unlockError && (
                                  <div
                                    className="px-1 text-[11px] font-medium"
                                    style={{ color: "var(--fw-status-expense)" }}
                                  >
                                    {unlockError}
                                  </div>
                                )}
                                </form>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Divider + Quick Actions */}
              <div
                className="mt-2 flex flex-col gap-1 pt-2"
                style={{ borderTop: "1px solid var(--fw-border-subtle)" }}
              >
                <button
                  type="button"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    onOpenProfiles("create");
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[12.5px] font-semibold transition-colors hover:brightness-115 cursor-pointer"
                  style={{
                    backgroundColor: "var(--fw-bg-elevated)",
                    color: "var(--fw-accent-primary)",
                  }}
                >
                  <UserPlus size={14} />
                  <span>Criar novo perfil</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    onOpenProfiles("list");
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[12px] font-medium transition-colors hover:brightness-115 cursor-pointer"
                  style={{ color: "var(--fw-text-secondary)" }}
                >
                  <Users size={14} />
                  <span>Gerenciar perfis e senhas</span>
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}
