import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { api } from "./lib/api";
import { downloadTextFile } from "./lib/format";
import { generateSmartInsights } from "./lib/insights";
import type {
  Account,
  BudgetsAndGoalsView,
  CardInvoiceView,
  Category,
  DashboardSummary,
  NavTab,
  PaymentPreferences,
  ProfileSummary,
  ReportsSummary,
  ThemeMode,
  TransactionView,
} from "./types";
import { Sidebar } from "./components/Sidebar";
import { Topbar } from "./components/Topbar";
import { TransactionModal } from "./components/TransactionModal";
import { ProfilesModal } from "./components/ProfilesModal";
import { OnboardingFlow } from "./components/OnboardingFlow";
import { TutorialOverlay } from "./components/TutorialOverlay";
import { ProfileLockScreen } from "./components/ProfileLockScreen";
import { PrintReport } from "./components/PrintReport";
import { ToastStack, type ToastItem } from "./components/Toast";
import { UpdateBanner } from "./components/UpdateBanner";
import { useAutoUpdater } from "./hooks/useAutoUpdater";
import { DashboardView } from "./views/DashboardView";
import { TransactionsView } from "./views/TransactionsView";
import { CardsView } from "./views/CardsView";
import { BudgetsView } from "./views/BudgetsView";
import { ReportsView } from "./views/ReportsView";
import { AccountsSettingsView } from "./views/AccountsSettingsView";

export default function App() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [activeTab, setActiveTab] = useState<NavTab>("dashboard");
  const [theme, setTheme] = useState<ThemeMode>("dark");

  // Bootstrap & security gates
  const [bootstrapped, setBootstrapped] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const [tutorialStep, setTutorialStep] = useState(0);

  // Core state
  const [profiles, setProfiles] = useState<ProfileSummary[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [dashboard, setDashboard] = useState<DashboardSummary | null>(null);
  const [transactions, setTransactions] = useState<TransactionView[]>([]);
  const [cards, setCards] = useState<CardInvoiceView[]>([]);
  const [budgets, setBudgets] = useState<BudgetsAndGoalsView | null>(null);
  const [reports, setReports] = useState<ReportsSummary | null>(null);
  const [paymentPrefs, setPaymentPrefs] = useState<PaymentPreferences>({
    default_payment_method: "pix",
    default_account_id: null,
    default_card_id: null,
  });

  // Filters, Modals & Toasts
  const [txTypeFilter, setTxTypeFilter] = useState("all");
  const [txCatFilter, setTxCatFilter] = useState("");
  const [txAccFilter, setTxAccFilter] = useState("");
  const [search, setSearch] = useState("");
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<TransactionView | null>(null);
  const [defaultCardId, setDefaultCardId] = useState<string | null>(null);
  const [profilesModalOpen, setProfilesModalOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const activeProfile = profiles.find((p) => p.is_active) ?? profiles[0] ?? null;
  const updater = useAutoUpdater(bootstrapped && !showOnboarding && !isLocked);

  const smartInsights = useMemo(
    () => generateSmartInsights({ dashboard, budgets, cards, reports }),
    [dashboard, budgets, cards, reports]
  );

  const pushToast = useCallback((tone: ToastItem["tone"], message: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, tone, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  // Initial bootstrap (theme, onboarding check, lock screen check)
  useEffect(() => {
    (async () => {
      try {
        const boot = await api.getBootstrap();
        setTheme(boot.theme);
        if (!boot.onboarding_completed) {
          setShowOnboarding(true);
        } else if (boot.active_profile_has_password) {
          setIsLocked(true);
        }
      } catch {
        // fallback if bootstrap fails
      } finally {
        setBootstrapped(true);
      }
    })();
  }, []);

  const loadAll = useCallback(async () => {
    try {
      const [profs, accs, cats, dash, crds, buds, reps, prefs] = await Promise.all([
        api.listProfiles(),
        api.listAccounts(),
        api.listCategories(),
        api.getDashboardSummary(year, month),
        api.listCardsWithInvoices(year, month),
        api.getBudgetsAndGoals(year, month),
        api.getReportsSummary(year, month),
        api.getPaymentPreferences(),
      ]);
      setProfiles(profs);
      setAccounts(accs);
      setCategories(cats);
      setDashboard(dash);
      setCards(crds);
      setBudgets(buds);
      setReports(reps);
      setPaymentPrefs(prefs);
    } catch (err) {
      pushToast("error", `Erro ao carregar dados: ${String(err)}`);
    }
  }, [year, month, pushToast]);

  const loadTransactions = useCallback(async () => {
    try {
      const txs = await api.listTransactions({
        year,
        month,
        tx_type: txTypeFilter === "all" ? undefined : txTypeFilter,
        category_id: txCatFilter || undefined,
        account_id: txAccFilter || undefined,
        search: search || undefined,
      });
      setTransactions(txs);
    } catch (err) {
      pushToast("error", `Erro ao listar lançamentos: ${String(err)}`);
    }
  }, [year, month, txTypeFilter, txCatFilter, txAccFilter, search, pushToast]);

  useEffect(() => {
    if (bootstrapped) {
      loadAll();
    }
  }, [bootstrapped, loadAll]);

  useEffect(() => {
    if (bootstrapped) {
      loadTransactions();
    }
  }, [bootstrapped, loadTransactions]);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showOnboarding || isLocked) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "n") {
        e.preventDefault();
        setEditingTx(null);
        setDefaultCardId(null);
        setTxModalOpen(true);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        document.getElementById("fw-global-search")?.focus();
      } else if (e.key === "Escape") {
        setTxModalOpen(false);
        setProfilesModalOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showOnboarding, isLocked]);

  const shiftMonth = (delta: number) => {
    const total = year * 12 + (month - 1) + delta;
    setYear(Math.floor(total / 12));
    setMonth(((total % 12) + 12) % 12 + 1);
  };

  const handleThemeChange = async (next: ThemeMode) => {
    setTheme(next);
    try {
      await api.setTheme(next);
    } catch {
      // ignore
    }
  };

  const refreshEverything = async () => {
    await Promise.all([loadAll(), loadTransactions()]);
  };

  const handleExportCsv = async () => {
    try {
      const csv = await api.exportTransactionsCsv(year, month);
      downloadTextFile(
        `finwise-${year}-${String(month).padStart(2, "0")}.csv`,
        csv,
        "text/csv;charset=utf-8"
      );
      pushToast("success", "Extrato CSV exportado!");
    } catch (err) {
      pushToast("error", `Erro ao exportar CSV: ${String(err)}`);
    }
  };

  const handleExportJson = async () => {
    try {
      const json = await api.exportProfileJson();
      const slug = (activeProfile?.name ?? "perfil").toLowerCase().replace(/\s+/g, "_");
      downloadTextFile(
        `finwise-backup-${slug}.json`,
        json,
        "application/json;charset=utf-8"
      );
      pushToast("success", "Backup salvo com sucesso!");
    } catch (err) {
      pushToast("error", `Erro ao exportar backup: ${String(err)}`);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleSavePaymentPreferences = async (prefs: {
    defaultPaymentMethod: string | null;
    defaultAccountId: string | null;
    defaultCardId: string | null;
  }) => {
    try {
      const saved = await api.setPaymentPreferences(prefs);
      setPaymentPrefs(saved);
      pushToast("success", "Método de pagamento padrão atualizado!");
    } catch (err) {
      pushToast("error", String(err));
    }
  };

  const openNewTx = (cardId: string | null = null) => {
    setEditingTx(null);
    setDefaultCardId(cardId);
    setTxModalOpen(true);
  };

  const startTutorial = () => {
    setTutorialStep(0);
    setActiveTab("dashboard");
    setTutorialOpen(true);
  };

  if (!bootstrapped) {
    return (
      <div
        className="flex h-screen w-screen items-center justify-center text-sm"
        style={{ backgroundColor: "var(--fw-bg-canvas)", color: "var(--fw-text-muted)" }}
      >
        Carregando FinWise...
      </div>
    );
  }

  // First-time Welcome + Profile Creator
  if (showOnboarding) {
    return (
      <OnboardingFlow
        theme={theme}
        onChangeTheme={handleThemeChange}
        onFinish={async (params) => {
          const current = activeProfile;
          if (current) {
            await api.updateProfile({
              profileId: current.id,
              name: params.name,
              color: params.color,
              avatarPattern: params.avatarPattern,
              password: params.password,
              initialBalanceCents: params.initialBalanceCents,
            });
          } else {
            await api.createProfile({
              name: params.name,
              color: params.color,
              avatarPattern: params.avatarPattern,
              password: params.password,
              initialBalanceCents: params.initialBalanceCents,
              switchNow: true,
            });
          }
          if (params.loadDemo) {
            await api.seedDemoData();
          }
          await api.completeOnboarding();
          await refreshEverything();
          setShowOnboarding(false);
          if (params.startTutorial) {
            startTutorial();
          }
        }}
      />
    );
  }

  // Password Lock Screen for protected active profile
  if (isLocked && activeProfile) {
    return (
      <ProfileLockScreen
        profile={activeProfile}
        otherProfiles={profiles.filter((p) => p.id !== activeProfile.id)}
        onUnlock={async (pw) => {
          const ok = await api.verifyProfilePassword(activeProfile.id, pw);
          if (ok) {
            setIsLocked(false);
          }
          return ok;
        }}
        onSwitchOther={async (pid) => {
          await api.switchProfile(pid, null);
          await refreshEverything();
          setIsLocked(false);
        }}
      />
    );
  }

  return (
    <>
      <div className="no-print flex h-screen w-screen flex-col overflow-hidden">
        <Topbar
          profileName={activeProfile?.name ?? "Meu Perfil"}
          year={year}
          month={month}
          onShiftMonth={shiftMonth}
          theme={theme}
          onChangeTheme={handleThemeChange}
          globalSearch={search}
          onGlobalSearchChange={setSearch}
          onSearchSubmit={() => setActiveTab("transactions")}
          onPrint={handlePrint}
        />

        <div className="flex min-h-0 flex-1 overflow-hidden">
          <Sidebar
            activeTab={activeTab}
            onSelectTab={setActiveTab}
            activeProfile={activeProfile}
            profileCount={profiles.length}
            onOpenNewTx={() => openNewTx(null)}
            onOpenProfiles={() => setProfilesModalOpen(true)}
            onOpenTutorial={startTutorial}
          />

          <main className="min-w-0 flex-1 overflow-y-auto px-7 py-6">
            <AnimatePresence mode="wait">
              <motion.div
                key={`${activeTab}-${activeProfile?.id ?? "init"}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.16, ease: "easeOut" }}
              >
                {activeTab === "dashboard" && (
                  <DashboardView
                    summary={dashboard}
                    insights={smartInsights}
                    year={year}
                    month={month}
                    onExportCsv={handleExportCsv}
                    onPrint={handlePrint}
                    onOpenNewTx={() => openNewTx(null)}
                    onEditTx={(tx) => {
                      setEditingTx(tx);
                      setDefaultCardId(null);
                      setTxModalOpen(true);
                    }}
                    onGoTransactions={() => setActiveTab("transactions")}
                    onSeedDemo={async () => {
                      try {
                        await api.seedDemoData();
                        await refreshEverything();
                        pushToast("success", "Dados de exemplo carregados!");
                      } catch (err) {
                        pushToast("error", String(err));
                      }
                    }}
                  />
                )}

                {activeTab === "transactions" && (
                  <TransactionsView
                    transactions={transactions}
                    categories={categories}
                    accounts={accounts}
                    cards={cards.map((c) => c.card)}
                    year={year}
                    month={month}
                    typeFilter={txTypeFilter}
                    onTypeFilterChange={setTxTypeFilter}
                    categoryFilter={txCatFilter}
                    onCategoryFilterChange={setTxCatFilter}
                    accountFilter={txAccFilter}
                    onAccountFilterChange={setTxAccFilter}
                    search={search}
                    onSearchChange={setSearch}
                    onToggleStatus={async (id) => {
                      try {
                        const next = await api.toggleTransactionStatus(id);
                        await refreshEverything();
                        pushToast(
                          "info",
                          next === "paid"
                            ? "Marcado como Pago — saldo e totais atualizados!"
                            : "Marcado como Pendente — saldo e totais atualizados!"
                        );
                      } catch (err) {
                        pushToast("error", String(err));
                      }
                    }}
                    onEdit={(tx) => {
                      setEditingTx(tx);
                      setDefaultCardId(null);
                      setTxModalOpen(true);
                    }}
                    onDelete={async (id) => {
                      try {
                        await api.deleteTransaction(id);
                        await refreshEverything();
                        pushToast("success", "Lançamento removido.");
                      } catch (err) {
                        pushToast("error", String(err));
                      }
                    }}
                    onOpenNewTx={() => openNewTx(null)}
                    onExportCsv={handleExportCsv}
                    onPrint={handlePrint}
                  />
                )}

                {activeTab === "cards" && (
                  <CardsView
                    cards={cards}
                    accounts={accounts}
                    year={year}
                    month={month}
                    onCreateCard={async (params) => {
                      await api.createCard(params);
                      await refreshEverything();
                      pushToast("success", `Cartão "${params.nickname}" adicionado!`);
                    }}
                    onDeleteCard={async (id) => {
                      try {
                        await api.deleteCard(id);
                        await refreshEverything();
                        pushToast("success", "Cartão removido.");
                      } catch (err) {
                        pushToast("error", String(err));
                      }
                    }}
                    onPayInvoice={async (cardId, accountId) => {
                      try {
                        const count = await api.payCardInvoice({
                          cardId,
                          year,
                          month,
                          accountId,
                        });
                        await refreshEverything();
                        pushToast("success", `Fatura paga (${count} lançamentos quitados)!`);
                      } catch (err) {
                        pushToast("error", String(err));
                      }
                    }}
                    onOpenNewTxForCard={(cardId) => openNewTx(cardId)}
                    onEditTx={(tx) => {
                      setEditingTx(tx);
                      setDefaultCardId(null);
                      setTxModalOpen(true);
                    }}
                  />
                )}

                {activeTab === "budgets" && (
                  <BudgetsView
                    data={budgets}
                    year={year}
                    month={month}
                    onUpdateBudget={async (catId, lim) => {
                      try {
                        await api.updateCategoryBudget(catId, lim);
                        await refreshEverything();
                        pushToast(
                          "success",
                          lim > 0 ? "Limite da área atualizado!" : "Área removida do orçamento."
                        );
                      } catch (err) {
                        pushToast("error", String(err));
                      }
                    }}
                    onCreateCategory={async (params) => {
                      try {
                        await api.createCategory(params);
                        await refreshEverything();
                        pushToast("success", `Área "${params.name}" criada!`);
                      } catch (err) {
                        pushToast("error", String(err));
                      }
                    }}
                    onCreateGoal={async (name, target, curr) => {
                      try {
                        await api.createGoal({
                          name,
                          targetCents: target,
                          currentCents: curr,
                        });
                        await refreshEverything();
                        pushToast("success", `Meta "${name}" criada!`);
                      } catch (err) {
                        pushToast("error", String(err));
                      }
                    }}
                    onContributeGoal={async (id, delta) => {
                      try {
                        await api.contributeGoal(id, delta);
                        await refreshEverything();
                        pushToast("success", "Aporte adicionado à meta!");
                      } catch (err) {
                        pushToast("error", String(err));
                      }
                    }}
                    onDeleteGoal={async (id) => {
                      try {
                        await api.deleteGoal(id);
                        await refreshEverything();
                        pushToast("success", "Meta removida.");
                      } catch (err) {
                        pushToast("error", String(err));
                      }
                    }}
                  />
                )}

                {activeTab === "reports" && (
                  <ReportsView
                    reports={reports}
                    onExportJson={handleExportJson}
                    onExportCsv={handleExportCsv}
                    onPrint={handlePrint}
                  />
                )}

                {(activeTab === "accounts" || activeTab === "settings") && (
                  <AccountsSettingsView
                    mode={activeTab}
                    accounts={accounts}
                    cards={cards.map((c) => c.card)}
                    profileName={activeProfile?.name ?? "Meu Perfil"}
                    profileCount={profiles.length}
                    theme={theme}
                    paymentPreferences={paymentPrefs}
                    onSavePaymentPreferences={handleSavePaymentPreferences}
                    updater={updater}
                    onChangeTheme={handleThemeChange}
                    onCreateAccount={async (params) => {
                      try {
                        await api.createAccount(params);
                        await refreshEverything();
                        pushToast("success", `Conta "${params.name}" criada!`);
                      } catch (err) {
                        pushToast("error", String(err));
                      }
                    }}
                    onDeleteAccount={async (id) => {
                      try {
                        await api.deleteAccount(id);
                        await refreshEverything();
                        pushToast("success", "Conta removida.");
                      } catch (err) {
                        pushToast("error", String(err));
                      }
                    }}
                    onOpenProfiles={() => setProfilesModalOpen(true)}
                    onOpenTutorial={startTutorial}
                    onPrint={handlePrint}
                    onExportJson={handleExportJson}
                    onImportJson={async (jsonStr) => {
                      try {
                        const count = await api.importProfileJson(jsonStr);
                        await refreshEverything();
                        pushToast(
                          "success",
                          `Backup restaurado (${count} lançamentos importados)!`
                        );
                      } catch (err) {
                        pushToast("error", String(err));
                      }
                    }}
                    onExportCsv={handleExportCsv}
                    onSeedDemo={async () => {
                      try {
                        await api.seedDemoData();
                        await refreshEverything();
                        pushToast("success", "Dados de exemplo carregados!");
                      } catch (err) {
                        pushToast("error", String(err));
                      }
                    }}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>

        {/* Modals & Guided Tutorial */}
        <TransactionModal
          open={txModalOpen}
          editingTx={editingTx}
          defaultCardId={defaultCardId}
          paymentPreferences={paymentPrefs}
          onSaveDefaultPayment={handleSavePaymentPreferences}
          onClose={() => {
            setTxModalOpen(false);
            setEditingTx(null);
            setDefaultCardId(null);
          }}
          accounts={accounts}
          cards={cards.map((c) => c.card)}
          categories={categories}
          onSubmit={async (input, editId) => {
            if (editId) {
              await api.updateTransaction(editId, input);
              pushToast("success", "Lançamento atualizado!");
            } else {
              await api.createTransaction(input);
              pushToast(
                "success",
                input.installments && input.installments > 1
                  ? `Compra parcelada em ${input.installments}x salva!`
                  : "Lançamento salvo!"
              );
            }
            await refreshEverything();
          }}
        />

        <ProfilesModal
          open={profilesModalOpen}
          onClose={() => setProfilesModalOpen(false)}
          profiles={profiles}
          onSwitch={async (pid, pw) => {
            await api.switchProfile(pid, pw);
            await refreshEverything();
            pushToast("info", "Perfil alternado!");
          }}
          onCreate={async (params) => {
            await api.createProfile({
              name: params.name,
              color: params.color,
              avatarPattern: params.avatarPattern,
              password: params.password,
              initialBalanceCents: params.initialBalanceCents,
              switchNow: true,
            });
            await refreshEverything();
            pushToast("success", `Perfil "${params.name}" criado!`);
          }}
          onUpdateProfile={async (params) => {
            await api.updateProfile(params);
            await refreshEverything();
            pushToast("success", "Perfil atualizado!");
          }}
          onDelete={async (pid) => {
            await api.deleteProfile(pid);
            await refreshEverything();
            pushToast("success", "Perfil removido.");
          }}
        />

        <TutorialOverlay
          open={tutorialOpen}
          stepIndex={tutorialStep}
          onChangeStep={(nextIdx, tab) => {
            setTutorialStep(nextIdx);
            setActiveTab(tab);
          }}
          onFinish={() => setTutorialOpen(false)}
        />

        <ToastStack
          toasts={toasts}
          onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
        />

        <UpdateBanner updater={updater} />
      </div>

      {/* Dedicated A4 Print Sheet (only visible when printing / saving PDF) */}
      <PrintReport
        profileName={activeProfile?.name ?? "Meu Perfil"}
        year={year}
        month={month}
        dashboard={dashboard}
        transactions={transactions}
      />
    </>
  );
}
