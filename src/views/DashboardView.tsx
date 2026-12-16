import { useMemo } from "react";
import { motion } from "framer-motion";
import {
  Download,
  Sparkles,
  Plus,
  ArrowRight,
  Lightbulb,
  AlertTriangle,
  CheckCircle2,
  PiggyBank,
  HeartHandshake,
} from "lucide-react";
import type { DashboardSummary, TransactionView } from "../types";
import type { SmartInsight } from "../lib/insights";
import { pickWelcomeMessage } from "../lib/welcomeMessages";
import { BrandBadge } from "../components/BrandIcon";
import { PaymentMethodBadge } from "../components/PaymentMethodBadge";
import {
  formatBRL,
  formatDateShort,
  formatSignedBRL,
  MONTHS_PT,
  MONTHS_SHORT_PT,
} from "../lib/format";

interface DashboardViewProps {
  profileName: string;
  totalCaixinhasCents: number;
  welcomeSeed: number;
  summary: DashboardSummary | null;
  insights: SmartInsight[];
  year: number;
  month: number;
  onExportCsv: () => void;
  onOpenNewTx: () => void;
  onEditTx?: (tx: TransactionView) => void;
  onGoTransactions: () => void;
  onSeedDemo: () => Promise<void>;
}

export function DashboardView({
  profileName,
  totalCaixinhasCents,
  welcomeSeed,
  summary,
  insights,
  year,
  month,
  onExportCsv,
  onOpenNewTx,
  onEditTx,
  onGoTransactions,
  onSeedDemo,
}: DashboardViewProps) {
  const welcome = useMemo(
    () => pickWelcomeMessage(profileName, summary, totalCaixinhasCents, welcomeSeed),
    [profileName, summary, totalCaixinhasCents, welcomeSeed]
  );

  if (!summary) {
    return (
      <div
        className="flex h-full items-center justify-center text-sm"
        style={{ color: "var(--fw-text-muted)" }}
      >
        Carregando resumo financeiro...
      </div>
    );
  }

  const monthName = MONTHS_PT[month - 1] ?? "";
  const monthShort = MONTHS_SHORT_PT[month - 1] ?? "";
  const maxFlow = Math.max(
    100_000,
    ...summary.cash_flow_6m.flatMap((m) => [m.income_cents, m.expense_cents])
  );
  const budgetPct =
    summary.total_budget_cents > 0
      ? Math.round((summary.total_expense_cents / summary.total_budget_cents) * 100)
      : 0;

  const welcomeBadgeColors =
    welcome.tone === "positive"
      ? { bg: "var(--fw-status-income-bg)", fg: "var(--fw-status-income)" }
      : welcome.tone === "focus"
      ? { bg: "var(--fw-status-warning-bg)", fg: "var(--fw-status-warning)" }
      : { bg: "var(--fw-accent-primary-soft)", fg: "var(--fw-accent-primary)" };

  // Donut SVG geometry for Category Spending
  const donutSize = 132;
  const donutRadius = 48;
  const donutCircumference = 2 * Math.PI * donutRadius;
  const topCats = summary.category_spending.slice(0, 5);
  let donutAccum = 0;

  return (
    <div className="flex flex-col gap-5">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight leading-tight">Visão Geral</h1>
          <p className="text-[12.5px]" style={{ color: "var(--fw-text-secondary)" }}>
            Acompanhe seu saldo do início ao fim de {monthName} {year}, entradas, saídas e faturas
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onExportCsv}
            className="fw-btn-secondary flex items-center gap-1.5 px-3.5 py-2 text-[12px] cursor-pointer"
          >
            <Download size={14} />
            <span>Exportar CSV</span>
          </button>
        </div>
      </div>

      {/* Dedicated Dynamic Motivational Welcome Card (Randomized on each app open based on account health) */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="fw-card relative overflow-hidden p-5"
        style={{
          background: "var(--fw-accent-gradient-soft)",
          borderColor: "var(--fw-border-strong)",
        }}
      >
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 flex-1 items-start gap-3.5">
            <div
              className="fw-accent-bg mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
              style={{ color: "var(--fw-text-on-accent)" }}
            >
              <HeartHandshake size={20} />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[15px] font-extrabold tracking-tight">
                  {welcome.greeting}
                </span>
                <span
                  className="rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold"
                  style={{
                    backgroundColor: welcomeBadgeColors.bg,
                    color: welcomeBadgeColors.fg,
                  }}
                >
                  {welcome.badge}
                </span>
              </div>
              <div className="mt-1 text-[13.5px] font-semibold leading-snug">
                {welcome.headline}
              </div>
              <p
                className="mt-1 text-[12.5px] leading-relaxed"
                style={{ color: "var(--fw-text-secondary)" }}
              >
                {welcome.tip}
              </p>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Empty state quick-start banner */}
      {!summary.has_any_transactions && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-wrap items-center justify-between gap-4 rounded-xl px-5 py-4"
          style={{
            backgroundColor: "var(--fw-accent-primary-soft)",
            border: "1px solid var(--fw-accent-primary)",
          }}
        >
          <div className="flex items-center gap-3">
            <Sparkles size={20} style={{ color: "var(--fw-accent-primary)" }} />
            <div>
              <div className="text-[14px] font-bold">Tudo pronto para começar!</div>
              <div className="text-[12px]" style={{ color: "var(--fw-text-secondary)" }}>
                Registre seu primeiro lançamento ou carregue 6 meses de dados de demonstração para testar os gráficos e faturas.
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onSeedDemo}
              className="fw-btn-secondary px-3.5 py-2 text-[12px] cursor-pointer"
            >
              Carregar Dados de Exemplo
            </button>
            <button
              type="button"
              onClick={onOpenNewTx}
              className="fw-btn-primary flex items-center gap-1.5 px-3.5 py-2 text-[12px] cursor-pointer"
            >
              <Plus size={14} />
              <span>Primeiro Lançamento</span>
            </button>
          </div>
        </motion.div>
      )}

      {/* EVOLUÇÃO DO MÊS STRIP */}
      <div className="fw-card flex flex-wrap items-center justify-between gap-4 px-5 py-4">
        <div>
          <div
            className="text-[10px] font-semibold tracking-wider"
            style={{ color: "var(--fw-text-muted)" }}
          >
            SALDO EM 01 {monthShort.toUpperCase()}
          </div>
          <div className="font-mono-num mt-0.5 text-[17px] font-bold">
            {formatBRL(summary.opening_balance_cents)}
          </div>
          <div className="text-[11px]" style={{ color: "var(--fw-text-secondary)" }}>
            Início do mês
          </div>
        </div>

        <span
          className="font-mono-num flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold"
          style={{ backgroundColor: "var(--fw-bg-elevated)", color: "var(--fw-text-secondary)" }}
        >
          +
        </span>

        <div>
          <div
            className="text-[10px] font-semibold tracking-wider"
            style={{ color: "var(--fw-text-muted)" }}
          >
            ENTRADAS RECEBIDAS
          </div>
          <div
            className="font-mono-num mt-0.5 text-[17px] font-bold"
            style={{ color: "var(--fw-status-income)" }}
          >
            {formatBRL(summary.total_income_cents)}
          </div>
          <div className="text-[11px]" style={{ color: "var(--fw-text-secondary)" }}>
            {summary.pending_income_cents > 0
              ? `+ ${formatBRL(summary.pending_income_cents)} pendente`
              : `${summary.income_count} ${summary.income_count === 1 ? "receita" : "receitas"}`}
          </div>
        </div>

        <span
          className="font-mono-num flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold"
          style={{ backgroundColor: "var(--fw-bg-elevated)", color: "var(--fw-text-secondary)" }}
        >
          −
        </span>

        <div>
          <div
            className="text-[10px] font-semibold tracking-wider"
            style={{ color: "var(--fw-text-muted)" }}
          >
            SAÍDAS PAGAS
          </div>
          <div
            className="font-mono-num mt-0.5 text-[17px] font-bold"
            style={{ color: "var(--fw-status-expense)" }}
          >
            {formatBRL(summary.total_expense_cents)}
          </div>
          <div className="text-[11px]" style={{ color: "var(--fw-text-secondary)" }}>
            {summary.pending_expense_cents > 0
              ? `+ ${formatBRL(summary.pending_expense_cents)} a pagar`
              : `${summary.expense_count} ${summary.expense_count === 1 ? "despesa" : "despesas"}`}
          </div>
        </div>

        <span
          className="font-mono-num flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold"
          style={{ backgroundColor: "var(--fw-bg-elevated)", color: "var(--fw-text-secondary)" }}
        >
          =
        </span>

        <div>
          <div
            className="text-[10px] font-semibold tracking-wider"
            style={{ color: "var(--fw-text-muted)" }}
          >
            SALDO ATUAL DO MÊS
          </div>
          <div
            className="font-mono-num mt-0.5 text-[17px] font-bold"
            style={{ color: "var(--fw-accent-primary)" }}
          >
            {formatBRL(summary.ending_balance_cents)}
          </div>
          <div className="text-[11px]" style={{ color: "var(--fw-text-secondary)" }}>
            Atualizado em tempo real
          </div>
        </div>

        <div
          className="font-mono-num rounded-full px-3 py-1.5 text-[11px] font-semibold"
          style={{
            backgroundColor:
              summary.net_month_cents >= 0
                ? "var(--fw-status-income-bg)"
                : "var(--fw-status-expense-bg)",
            color:
              summary.net_month_cents >= 0
                ? "var(--fw-status-income)"
                : "var(--fw-status-expense)",
          }}
        >
          {summary.balance_growth_pct >= 0 ? "+" : ""}
          {summary.balance_growth_pct.toFixed(1)}% · Poupança {summary.savings_rate_pct.toFixed(1)}%
        </div>
      </div>

      {/* 4 KPI CARDS */}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {[
          {
            label: "SALDO CONSOLIDADO",
            pill: formatSignedBRL(summary.net_month_cents),
            pillBg: "var(--fw-status-info-bg)",
            pillFg: "var(--fw-status-info)",
            value: formatBRL(summary.ending_balance_cents),
            valColor: "var(--fw-text-primary)",
            sub: `${summary.account_count} ${summary.account_count === 1 ? "conta ativa" : "contas ativas"}`,
          },
          {
            label: "RECEITAS RECEBIDAS",
            pill: `${summary.income_count}x`,
            pillBg: "var(--fw-status-income-bg)",
            pillFg: "var(--fw-status-income)",
            value: formatBRL(summary.total_income_cents),
            valColor: "var(--fw-status-income)",
            sub:
              summary.pending_income_cents > 0
                ? `A receber: ${formatBRL(summary.pending_income_cents)}`
                : `Confirmadas em ${monthName}`,
          },
          {
            label: "DESPESAS PAGAS",
            pill: summary.total_budget_cents > 0 ? `${budgetPct}% teto` : `${summary.expense_count}x`,
            pillBg: "var(--fw-status-expense-bg)",
            pillFg: "var(--fw-status-expense)",
            value: formatBRL(summary.total_expense_cents),
            valColor: "var(--fw-status-expense)",
            sub:
              summary.pending_expense_cents > 0
                ? `Pendentes: ${formatBRL(summary.pending_expense_cents)}`
                : summary.total_budget_cents > 0
                ? `Orçamento: ${formatBRL(summary.total_budget_cents)}`
                : `Pagas em ${monthName}`,
          },
          {
            label: "ECONOMIA LÍQUIDA",
            pill: `${summary.savings_rate_pct.toFixed(1)}%`,
            pillBg:
              summary.net_month_cents >= 0
                ? "var(--fw-status-income-bg)"
                : "var(--fw-status-expense-bg)",
            pillFg:
              summary.net_month_cents >= 0
                ? "var(--fw-status-income)"
                : "var(--fw-status-expense)",
            value: formatBRL(summary.net_month_cents),
            valColor: "var(--fw-text-primary)",
            sub:
              summary.net_month_cents >= 0
                ? "Saldo positivo no mês"
                : "Despesas acima das receitas",
          },
        ].map((kpi, idx) => (
          <motion.div
            key={kpi.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.04, duration: 0.22 }}
            whileHover={{ y: -2 }}
            className="fw-card flex flex-col gap-2.5 p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className="text-[11px] font-semibold tracking-wide"
                style={{ color: "var(--fw-text-secondary)" }}
              >
                {kpi.label}
              </span>
              <span
                className="font-mono-num shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold"
                style={{ backgroundColor: kpi.pillBg, color: kpi.pillFg }}
              >
                {kpi.pill}
              </span>
            </div>
            <div
              className="font-mono-num text-[22px] font-bold leading-tight"
              style={{ color: kpi.valColor }}
            >
              {kpi.value}
            </div>
            <div className="text-[11px]" style={{ color: "var(--fw-text-muted)" }}>
              {kpi.sub}
            </div>
          </motion.div>
        ))}
      </div>

      {/* SMART FINANCIAL SUGGESTIONS */}
      {insights.length > 0 && (
        <div className="fw-card flex flex-col gap-3 p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Lightbulb size={16} style={{ color: "var(--fw-accent-primary)" }} />
              <h2 className="text-[14px] font-bold">Sugestões Inteligentes para o seu Dinheiro</h2>
            </div>
            <span className="text-[11px]" style={{ color: "var(--fw-text-muted)" }}>
              Análise automática do mês
            </span>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {insights.map((tip) => {
              const Icon =
                tip.tone === "alert"
                  ? AlertTriangle
                  : tip.tone === "praise"
                  ? CheckCircle2
                  : tip.tone === "economy"
                  ? PiggyBank
                  : Lightbulb;
              const fg =
                tip.tone === "alert"
                  ? "var(--fw-status-expense)"
                  : tip.tone === "praise"
                  ? "var(--fw-status-income)"
                  : tip.tone === "economy"
                  ? "var(--fw-status-warning)"
                  : "var(--fw-status-info)";
              const bg =
                tip.tone === "alert"
                  ? "var(--fw-status-expense-bg)"
                  : tip.tone === "praise"
                  ? "var(--fw-status-income-bg)"
                  : tip.tone === "economy"
                  ? "var(--fw-status-warning-bg)"
                  : "var(--fw-status-info-bg)";
              return (
                <div
                  key={tip.id}
                  className="flex items-start gap-3 rounded-xl p-3.5"
                  style={{
                    backgroundColor: "var(--fw-bg-elevated)",
                    border: "1px solid var(--fw-border-subtle)",
                  }}
                >
                  <div
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                    style={{ backgroundColor: bg, color: fg }}
                  >
                    <Icon size={16} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[12px] font-bold leading-snug">{tip.title}</div>
                    <p
                      className="mt-1 text-[11px] leading-relaxed"
                      style={{ color: "var(--fw-text-secondary)" }}
                    >
                      {tip.detail}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ANALYTICS ROW */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="fw-card flex flex-col justify-between p-5 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-[14px] font-semibold">Fluxo de Caixa — Últimos 6 Meses</h2>
              <p className="text-[11px]" style={{ color: "var(--fw-text-muted)" }}>
                Comparativo mensal de Entradas vs. Saídas efetivadas
              </p>
            </div>
            <div
              className="flex items-center gap-4 text-[11px]"
              style={{ color: "var(--fw-text-secondary)" }}
            >
              <span className="flex items-center gap-1.5">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: "var(--fw-status-income)" }}
                />
                Entradas
              </span>
              <span className="flex items-center gap-1.5">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: "var(--fw-status-expense)" }}
                />
                Saídas
              </span>
            </div>
          </div>

          {/* Upgraded 6M Cash Flow Chart with Gridlines, Scale & Gradient Bars */}
          <div className="relative mt-1 flex h-[215px] flex-col justify-end pt-3">
            {/* Subtle horizontal reference gridlines */}
            <div className="pointer-events-none absolute inset-x-0 top-3 bottom-8 flex flex-col justify-between">
              {[1, 0.5, 0].map((ratio) => (
                <div key={ratio} className="flex items-center gap-2">
                  <span
                    className="font-mono-num w-14 shrink-0 text-right text-[10px]"
                    style={{ color: "var(--fw-text-muted)" }}
                  >
                    {ratio === 0 ? "R$ 0" : formatBRL(Math.round(maxFlow * ratio)).replace(",00", "")}
                  </span>
                  <div
                    className="h-px flex-1"
                    style={{
                      backgroundColor: "var(--fw-border-subtle)",
                      opacity: ratio === 0 ? 0.9 : 0.55,
                    }}
                  />
                </div>
              ))}
            </div>

            <div className="relative z-10 grid grid-cols-6 items-end gap-2 pl-16">
              {summary.cash_flow_6m.map((pt, idx) => {
                const isSelected = pt.year === year && pt.month === month;
                const incH = Math.max(6, Math.round((pt.income_cents / maxFlow) * 144));
                const expH = Math.max(6, Math.round((pt.expense_cents / maxFlow) * 144));
                return (
                  <div
                    key={`${pt.year}-${pt.month}`}
                    className="group flex flex-col items-center gap-2 rounded-xl px-1.5 py-1.5 transition-all"
                    style={{
                      backgroundColor: isSelected ? "var(--fw-bg-elevated)" : "transparent",
                      border: isSelected
                        ? "1px solid var(--fw-border-default)"
                        : "1px solid transparent",
                    }}
                    title={`${pt.label}/${pt.year}\nEntradas: ${formatBRL(pt.income_cents)}\nSaídas: ${formatBRL(pt.expense_cents)}\nLíquido: ${formatSignedBRL(pt.net_cents)}`}
                  >
                    <div className="flex h-[148px] items-end gap-1.5">
                      <motion.div
                        initial={{ height: 0 }}
                        animate={{ height: incH }}
                        transition={{ delay: idx * 0.05, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                        className="w-4 rounded-t-lg transition-all group-hover:brightness-115 xl:w-5"
                        style={{
                          background: "linear-gradient(180deg, #34D399 0%, #059669 100%)",
                          boxShadow: isSelected ? "0 0 12px rgba(52, 211, 153, 0.32)" : "none",
                        }}
                      />
                      <motion.div
                        initial={{ height: 0 }}
                        animate={{ height: expH }}
                        transition={{ delay: idx * 0.05 + 0.05, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                        className="w-4 rounded-t-lg transition-all group-hover:brightness-115 xl:w-5"
                        style={{
                          background: "linear-gradient(180deg, #FB7185 0%, #E11D48 100%)",
                          boxShadow: isSelected ? "0 0 12px rgba(251, 113, 133, 0.3)" : "none",
                        }}
                      />
                    </div>
                    <span
                      className="font-mono-num text-[11.5px]"
                      style={{
                        color: isSelected ? "var(--fw-text-primary)" : "var(--fw-text-secondary)",
                        fontWeight: isSelected ? 700 : 500,
                      }}
                    >
                      {pt.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Upgraded Category Spending with Animated SVG Donut + Breakdown */}
        <div className="fw-card flex flex-col gap-4 p-5 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="text-[14.5px] font-semibold">De Onde Sai o Dinheiro</h2>
            <span
              className="font-mono-num text-[12.5px] font-bold"
              style={{ color: "var(--fw-text-secondary)" }}
            >
              {formatBRL(summary.total_expense_cents)}
            </span>
          </div>

          {summary.category_spending.length === 0 ? (
            <div
              className="flex flex-1 items-center justify-center py-8 text-[12.5px]"
              style={{ color: "var(--fw-text-muted)" }}
            >
              Nenhuma despesa paga em {monthName}.
            </div>
          ) : (
            <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center">
              {/* SVG Donut Chart */}
              <div className="relative shrink-0" style={{ width: donutSize, height: donutSize }}>
                <svg width={donutSize} height={donutSize} viewBox={`0 0 ${donutSize} ${donutSize}`}>
                  <circle
                    cx={donutSize / 2}
                    cy={donutSize / 2}
                    r={donutRadius}
                    fill="none"
                    stroke="var(--fw-bg-elevated)"
                    strokeWidth="14"
                  />
                  {topCats.map((cat) => {
                    const frac = Math.max(0.01, cat.share_pct / 100);
                    const dash = frac * donutCircumference;
                    const offset = donutCircumference * (1 - donutAccum);
                    donutAccum += frac;
                    return (
                      <circle
                        key={cat.category_id}
                        cx={donutSize / 2}
                        cy={donutSize / 2}
                        r={donutRadius}
                        fill="none"
                        stroke={cat.color}
                        strokeWidth="14"
                        strokeDasharray={`${Math.max(2, dash - 2)} ${donutCircumference}`}
                        strokeDashoffset={offset}
                        strokeLinecap="round"
                        transform={`rotate(-90 ${donutSize / 2} ${donutSize / 2})`}
                      />
                    );
                  })}
                </svg>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-[9.5px] font-semibold uppercase" style={{ color: "var(--fw-text-muted)" }}>
                    Top {topCats.length}
                  </span>
                  <span className="font-mono-num text-[12px] font-extrabold">
                    {formatBRL(summary.total_expense_cents).replace(",00", "")}
                  </span>
                </div>
              </div>

              {/* Category Bars Legend */}
              <div className="flex min-w-0 flex-1 flex-col gap-2.5 w-full">
                {topCats.map((cat, idx) => (
                  <div key={cat.category_id} className="flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-2 text-[12px]">
                      <span className="flex min-w-0 items-center gap-2 font-medium">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: cat.color }}
                        />
                        <span className="truncate">{cat.name}</span>
                      </span>
                      <span className="font-mono-num flex shrink-0 items-center gap-1.5 text-[11.5px]">
                        <strong>{formatBRL(cat.spent_cents)}</strong>
                        <span style={{ color: "var(--fw-text-secondary)" }}>
                          {cat.share_pct.toFixed(0)}%
                        </span>
                      </span>
                    </div>
                    <div
                      className="h-2 w-full overflow-hidden rounded-full"
                      style={{ backgroundColor: "var(--fw-bg-elevated)" }}
                    >
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.max(4, Math.min(100, cat.share_pct))}%` }}
                        transition={{ delay: idx * 0.05, duration: 0.45, ease: "easeOut" }}
                        className="h-full rounded-full"
                        style={{ backgroundColor: cat.color }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* BOTTOM ROW */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="fw-card flex flex-col gap-3 p-5 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="text-[14px] font-semibold">Últimos Lançamentos</h2>
            <button
              type="button"
              onClick={onGoTransactions}
              className="flex items-center gap-1 text-[12px] font-semibold cursor-pointer hover:underline"
              style={{ color: "var(--fw-accent-primary)" }}
            >
              <span>Ver extrato completo</span>
              <ArrowRight size={13} />
            </button>
          </div>

          {summary.recent_transactions.length === 0 ? (
            <div
              className="py-8 text-center text-[12px]"
              style={{ color: "var(--fw-text-muted)" }}
            >
              Nenhum lançamento em {monthName} {year}.
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {summary.recent_transactions.map((tx) => {
                const isInst = Boolean(tx.installment_total && tx.installment_total > 1);
                const realTotal =
                  tx.installment_group_total_cents ??
                  (isInst && tx.installment_total ? tx.amount_cents * tx.installment_total : null);
                return (
                  <div
                    key={tx.id}
                    onClick={() => onEditTx?.(tx)}
                    className="flex items-center justify-between gap-3 rounded-lg px-3.5 py-2.5 transition-colors hover:brightness-105 cursor-pointer"
                    style={{ backgroundColor: "var(--fw-bg-elevated)" }}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <BrandBadge
                        serviceIcon={tx.service_icon}
                        description={tx.description}
                        fallbackColor={tx.category_color}
                        size={30}
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 text-[13px] font-semibold">
                          <span className="truncate">{tx.description}</span>
                          {isInst && (
                            <span
                              className="font-mono-num shrink-0 rounded px-1.5 py-0.5 text-[9.5px]"
                              style={{
                                backgroundColor: "var(--fw-status-info-bg)",
                                color: "var(--fw-status-info)",
                              }}
                            >
                              {tx.installment_number}/{tx.installment_total}
                            </span>
                          )}
                          <PaymentMethodBadge method={tx.payment_method} compact />
                        </div>
                        <div className="truncate text-[11px]" style={{ color: "var(--fw-text-muted)" }}>
                          {formatDateShort(tx.date)} · {tx.account_name}
                          {tx.notes ? ` · ${tx.notes}` : ""}
                        </div>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      <span
                        className="hidden rounded-full px-2.5 py-0.5 text-[10px] font-medium sm:inline-block"
                        style={{
                          backgroundColor: "var(--fw-bg-surface)",
                          border: "1px solid var(--fw-border-subtle)",
                          color: "var(--fw-text-secondary)",
                        }}
                      >
                        {tx.category_name}
                      </span>
                      <div className="min-w-[105px] text-right">
                        <div
                          className="font-mono-num text-[13px] font-bold"
                          style={{
                            color:
                              tx.tx_type === "income"
                                ? "var(--fw-status-income)"
                                : tx.tx_type === "expense"
                                ? "var(--fw-status-expense)"
                                : "var(--fw-status-info)",
                          }}
                        >
                          {formatSignedBRL(tx.amount_cents, tx.tx_type)}
                        </div>
                        {isInst && realTotal !== null && (
                          <div
                            className="font-mono-num text-[9.5px]"
                            style={{ color: "var(--fw-text-muted)" }}
                          >
                            Total: {formatBRL(realTotal)}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="fw-card flex flex-col gap-3 p-5 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="text-[14px] font-semibold">Próximas Faturas & Contas</h2>
            <span
              className="font-mono-num text-[11px] font-medium"
              style={{ color: "var(--fw-status-warning)" }}
            >
              {summary.upcoming_items.length}{" "}
              {summary.upcoming_items.length === 1 ? "pendente" : "pendentes"}
            </span>
          </div>

          {summary.upcoming_items.length === 0 ? (
            <div
              className="py-8 text-center text-[12px]"
              style={{ color: "var(--fw-text-muted)" }}
            >
              Tudo pago em {monthName}! Nenhuma pendência.
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {summary.upcoming_items.map((item) => (
                <div
                  key={`${item.kind}-${item.id}`}
                  className="flex items-center justify-between gap-3 rounded-lg px-3.5 py-2.5"
                  style={{ backgroundColor: "var(--fw-bg-elevated)" }}
                >
                  <div className="min-w-0">
                    <div className="truncate text-[12px] font-semibold">{item.title}</div>
                    <div className="text-[10px]" style={{ color: "var(--fw-text-muted)" }}>
                      {item.subtitle}
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="font-mono-num text-[12px] font-bold">
                      {formatBRL(item.amount_cents)}
                    </div>
                    <span
                      className="mt-0.5 inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold"
                      style={{
                        backgroundColor:
                          item.tone === "warning"
                            ? "var(--fw-status-warning-bg)"
                            : "var(--fw-bg-surface)",
                        color:
                          item.tone === "warning"
                            ? "var(--fw-status-warning)"
                            : "var(--fw-text-secondary)",
                      }}
                    >
                      {item.badge}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
