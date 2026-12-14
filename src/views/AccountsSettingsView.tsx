import { useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  Plus,
  Trash2,
  Download,
  Upload,
  Users,
  Sparkles,
  Sun,
  Moon,
  Contrast,
  Printer,
  BookOpen,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import type { Account, CreditCard, PaymentPreferences, ThemeMode } from "../types";
import type { AutoUpdaterState } from "../hooks/useAutoUpdater";
import { formatBRL, parseBRLToCents } from "../lib/format";
import { PAYMENT_METHODS, PaymentMethodIcon } from "../components/PaymentMethodBadge";

interface AccountsSettingsViewProps {
  mode: "accounts" | "settings";
  accounts: Account[];
  cards: CreditCard[];
  profileName: string;
  profileCount: number;
  theme: ThemeMode;
  paymentPreferences: PaymentPreferences;
  onSavePaymentPreferences: (prefs: {
    defaultPaymentMethod: string | null;
    defaultAccountId: string | null;
    defaultCardId: string | null;
  }) => Promise<void>;
  updater: AutoUpdaterState;
  onChangeTheme: (t: ThemeMode) => void;
  onCreateAccount: (params: {
    name: string;
    accountType: string;
    initialBalanceCents: number;
  }) => Promise<void>;
  onDeleteAccount: (id: string) => Promise<void>;
  onOpenProfiles: () => void;
  onOpenTutorial: () => void;
  onPrint: () => void;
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

export function AccountsSettingsView({
  mode,
  accounts,
  cards,
  profileName,
  profileCount,
  theme,
  paymentPreferences,
  onSavePaymentPreferences,
  updater,
  onChangeTheme,
  onCreateAccount,
  onDeleteAccount,
  onOpenProfiles,
  onOpenTutorial,
  onPrint,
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

  const totalBalance = accounts.reduce((s, a) => s + a.current_balance_cents, 0);

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-[22px] font-bold tracking-tight leading-tight">
          {mode === "accounts" ? "Contas & Carteiras" : "Configurações"}
        </h1>
        <p className="text-[12px]" style={{ color: "var(--fw-text-secondary)" }}>
          {mode === "accounts"
            ? "Gerencie contas bancárias, reserva e dinheiro em espécie deste perfil"
            : "Aparência do aplicativo, perfis, guia de uso, impressão e backups"}
        </p>
      </div>

      {/* Accounts Management Section */}
      {mode === "accounts" && (
        <>
          <div className="fw-card flex items-center justify-between px-5 py-4">
            <div>
              <div
                className="text-[10px] font-semibold tracking-wider"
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
            <div className="text-right text-[12px]" style={{ color: "var(--fw-text-secondary)" }}>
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
                placeholder="Ex: Conta Nubank, Caixinha CDB..."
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
                  <div className="mt-0.5 text-[11px]" style={{ color: "var(--fw-text-muted)" }}>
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
                        className="rounded px-2 py-1 text-[10px] font-semibold cursor-pointer"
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

      {/* Settings Section */}
      {mode === "settings" && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Theme Selection */}
          <div className="fw-card flex flex-col gap-4 p-5 lg:col-span-6">
            <div>
              <h2 className="text-[15px] font-bold">Aparência & Tema</h2>
              <p className="text-[12px]" style={{ color: "var(--fw-text-secondary)" }}>
                Alterne entre Light, Dark padrão ou Blackout OLED
              </p>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {(
                [
                  { id: "light", label: "Light", sub: "Claro & diurno", icon: Sun },
                  { id: "dark", label: "Dark", sub: "Escuro padrão", icon: Moon },
                  { id: "blackout", label: "Blackout", sub: "Preto puro OLED", icon: Contrast },
                ] as const
              ).map((t) => {
                const Icon = t.icon;
                const active = theme === t.id;
                return (
                  <motion.button
                    key={t.id}
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.98 }}
                    type="button"
                    onClick={() => onChangeTheme(t.id)}
                    className="flex flex-col items-start gap-2 rounded-xl p-4 text-left transition-all cursor-pointer"
                    style={{
                      backgroundColor: active
                        ? "var(--fw-accent-primary-soft)"
                        : "var(--fw-bg-elevated)",
                      border: active
                        ? "1.5px solid var(--fw-accent-primary)"
                        : "1px solid var(--fw-border-subtle)",
                    }}
                  >
                    <Icon
                      size={18}
                      style={{
                        color: active
                          ? "var(--fw-accent-primary)"
                          : "var(--fw-text-secondary)",
                      }}
                    />
                    <div>
                      <div className="text-[13px] font-bold">{t.label}</div>
                      <div className="text-[10px]" style={{ color: "var(--fw-text-muted)" }}>
                        {t.sub}
                      </div>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </div>

          {/* Profiles, Tutorial & Backup */}
          <div className="fw-card flex flex-col gap-4 p-5 lg:col-span-6">
            <div>
              <h2 className="text-[15px] font-bold">Perfis, Impressão & Backup</h2>
              <p className="text-[12px]" style={{ color: "var(--fw-text-secondary)" }}>
                Perfil ativo: <strong>{profileName}</strong> · {profileCount}{" "}
                {profileCount === 1 ? "perfil cadastrado" : "perfis cadastrados"} neste computador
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

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={onOpenProfiles}
                className="fw-btn-primary flex items-center gap-1.5 px-3.5 py-2 text-[12px] cursor-pointer"
              >
                <Users size={14} />
                <span>Gerenciar Perfis & Senhas</span>
              </button>
              <button
                type="button"
                onClick={onOpenTutorial}
                className="fw-btn-secondary flex items-center gap-1.5 px-3.5 py-2 text-[12px] cursor-pointer"
              >
                <BookOpen size={14} />
                <span>Rever Tutorial Guiado</span>
              </button>
              <button
                type="button"
                onClick={onPrint}
                className="fw-btn-secondary flex items-center gap-1.5 px-3.5 py-2 text-[12px] cursor-pointer"
              >
                <Printer size={14} />
                <span>Imprimir Relatório / PDF</span>
              </button>
              <button
                type="button"
                onClick={onExportJson}
                className="fw-btn-secondary flex items-center gap-1.5 px-3.5 py-2 text-[12px] cursor-pointer"
              >
                <Download size={14} />
                <span>Exportar Backup</span>
              </button>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="fw-btn-secondary flex items-center gap-1.5 px-3.5 py-2 text-[12px] cursor-pointer"
              >
                <Upload size={14} />
                <span>Restaurar Backup</span>
              </button>
              <button
                type="button"
                onClick={onExportCsv}
                className="fw-btn-secondary flex items-center gap-1.5 px-3.5 py-2 text-[12px] cursor-pointer"
              >
                <Download size={14} />
                <span>Exportar CSV</span>
              </button>
              <button
                type="button"
                onClick={onSeedDemo}
                className="fw-btn-secondary flex items-center gap-1.5 px-3.5 py-2 text-[12px] cursor-pointer"
              >
                <Sparkles size={14} />
                <span>Carregar Dados de Exemplo</span>
              </button>
            </div>
          </div>

          {/* Default Payment Method Preferences */}
          <div className="fw-card flex flex-col gap-4 p-5 lg:col-span-12">
            <div>
              <h2 className="text-[15px] font-bold">Método de Pagamento Padrão</h2>
              <p className="text-[12px]" style={{ color: "var(--fw-text-secondary)" }}>
                Escolha a forma de pagamento, conta e cartão que já vêm selecionados ao abrir um
                novo lançamento
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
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
                    className="inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-[12px] font-semibold transition-all cursor-pointer"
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
                    <span>{pm.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div>
                <label
                  className="mb-1 block text-[11px] font-semibold"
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
                  className="fw-input w-full px-3 py-2 text-[13px]"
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
                  className="mb-1 block text-[11px] font-semibold"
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
                  className="fw-input w-full px-3 py-2 text-[13px]"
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
          </div>

          {/* App Updates Card */}
          <div className="fw-card flex flex-col gap-4 p-5 lg:col-span-12">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2.5">
                  <h2 className="text-[15px] font-bold">Atualizações do Aplicativo</h2>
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
                    <span>
                      Instalar v{updater.availableVersion}
                    </span>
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
                <span>Você já está usando a versão mais recente do FinWise (v{updater.currentVersion}).</span>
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
                      backgroundColor: "var(--fw-accent-primary)",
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
          </div>
        </div>
      )}
    </div>
  );
}
