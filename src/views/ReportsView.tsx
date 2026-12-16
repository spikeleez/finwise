import { motion } from "framer-motion";
import {
  Download,
  Briefcase,
  PiggyBank,
  TrendingUp,
  TrendingDown,
  Minus,
  Sparkles,
  MapPin,
  ArrowRight,
  CalendarClock,
} from "lucide-react";
import type { ReportsSummary } from "../types";
import { formatBRL, formatSignedBRL } from "../lib/format";

interface ReportsViewProps {
  reports: ReportsSummary | null;
  onExportJson: () => void;
  onExportCsv: () => void;
  onGoWealth: () => void;
}

export function ReportsView({
  reports,
  onExportJson,
  onExportCsv,
  onGoWealth,
}: ReportsViewProps) {
  if (!reports) {
    return (
      <div
        className="flex h-full items-center justify-center text-sm"
        style={{ color: "var(--fw-text-muted)" }}
      >
        Carregando relatórios e predições...
      </div>
    );
  }

  const maxNw = Math.max(
    100_000,
    ...reports.net_worth_history.map((p) => Math.max(0, p.ending_cents))
  );

  const maxForecastFlow = Math.max(
    100_000,
    ...reports.forecast_months.map((f) =>
      Math.max(f.predicted_income_cents, f.predicted_expense_cents)
    )
  );

  return (
    <div className="flex flex-col gap-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight leading-tight">
            Relatórios, Patrimônio & Previsões
          </h1>
          <p className="text-[12px]" style={{ color: "var(--fw-text-secondary)" }}>
            Atualizado automaticamente a cada lançamento, salário ou movimentação nas caixinhas
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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
            onClick={onExportCsv}
            className="fw-btn-primary flex items-center gap-1.5 px-3.5 py-2 text-[12px] cursor-pointer"
          >
            <Download size={14} />
            <span>Exportar CSV</span>
          </button>
        </div>
      </div>

      {/* TOP 4 CONSOLIDATED KPI CARDS (Contas + Caixinhas + Salário + Previsão do Mês) */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="fw-card flex flex-col gap-1 p-4">
          <span
            className="text-[10px] font-semibold tracking-wider uppercase"
            style={{ color: "var(--fw-text-muted)" }}
          >
            Patrimônio Consolidado
          </span>
          <div
            className="font-mono-num text-[21px] font-bold"
            style={{ color: "var(--fw-accent-primary)" }}
          >
            {formatBRL(reports.total_wealth_cents)}
          </div>
          <div className="text-[11px]" style={{ color: "var(--fw-text-secondary)" }}>
            Contas: <strong>{formatBRL(reports.current_balance_cents)}</strong> · Caixinhas:{" "}
            <strong>{formatBRL(reports.total_caixinhas_cents)}</strong>
          </div>
        </div>

        <div className="fw-card flex flex-col gap-1 p-4">
          <div className="flex items-center justify-between">
            <span
              className="text-[10px] font-semibold tracking-wider uppercase"
              style={{ color: "var(--fw-text-muted)" }}
            >
              Salário Fixo nas Previsões
            </span>
            <Briefcase size={14} style={{ color: "var(--fw-status-income)" }} />
          </div>
          <div
            className="font-mono-num text-[21px] font-bold"
            style={{ color: "var(--fw-status-income)" }}
          >
            {formatBRL(reports.active_salary_monthly_cents)}
          </div>
          <div className="flex items-center justify-between text-[11px]">
            <span style={{ color: "var(--fw-text-secondary)" }}>
              {reports.active_salaries_count > 0
                ? `${reports.salary_commitment_pct.toFixed(0)}% comprometido no mês`
                : "Cadastre seu salário fixo"}
            </span>
            <button
              type="button"
              onClick={onGoWealth}
              className="font-semibold hover:underline cursor-pointer"
              style={{ color: "var(--fw-accent-primary)" }}
            >
              Gerenciar →
            </button>
          </div>
        </div>

        <div className="fw-card flex flex-col gap-1 p-4">
          <div className="flex items-center justify-between">
            <span
              className="text-[10px] font-semibold tracking-wider uppercase"
              style={{ color: "var(--fw-text-muted)" }}
            >
              Previsão Fechamento ({reports.current_month_label})
            </span>
            <Sparkles size={14} style={{ color: "var(--fw-status-info)" }} />
          </div>
          <div className="font-mono-num text-[21px] font-bold">
            {formatBRL(reports.predicted_month_end_balance_cents)}
          </div>
          <div className="text-[11px]" style={{ color: "var(--fw-text-secondary)" }}>
            Prev. Entradas {formatBRL(reports.predicted_month_end_income_cents)} · Saídas{" "}
            {formatBRL(reports.predicted_month_end_expense_cents)}
          </div>
        </div>

        <div className="fw-card flex flex-col gap-1 p-4">
          <div className="flex items-center justify-between">
            <span
              className="text-[10px] font-semibold tracking-wider uppercase"
              style={{ color: "var(--fw-text-muted)" }}
            >
              Caixinhas no Mês
            </span>
            <PiggyBank size={14} style={{ color: "var(--fw-accent-primary)" }} />
          </div>
          <div className="font-mono-num text-[21px] font-bold">
            {formatBRL(reports.total_caixinhas_cents)}
          </div>
          <div className="flex items-center gap-2 text-[11px]">
            <span style={{ color: "var(--fw-status-income)" }}>
              + {formatBRL(reports.caixinhas_deposits_month_cents)}
            </span>
            <span style={{ color: "var(--fw-text-muted)" }}>·</span>
            <span style={{ color: "var(--fw-status-warning)" }}>
              − {formatBRL(reports.caixinhas_withdrawals_month_cents)}
            </span>
          </div>
        </div>
      </div>

      {/* 4-MONTH FUTURE FORECAST (Salary + Installments + Recurring + Historical Variable) */}
      <div className="fw-card flex flex-col gap-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <CalendarClock size={16} style={{ color: "var(--fw-accent-primary)" }} />
              <h2 className="text-[15px] font-bold">
                Previsão Financeira — Próximos 4 Meses
              </h2>
            </div>
            <p className="text-[11.5px]" style={{ color: "var(--fw-text-secondary)" }}>
              Combina seu salário fixo ativo, parcelas futuras já lançadas, assinaturas fixas e o
              ritmo real dos seus gastos recentes
            </p>
          </div>
          <div className="flex items-center gap-3 text-[11px]">
            <span
              className="rounded-full px-2.5 py-0.5 font-semibold"
              style={{
                backgroundColor:
                  reports.expense_trend_pct > 5
                    ? "var(--fw-status-expense-bg)"
                    : reports.expense_trend_pct < -5
                    ? "var(--fw-status-income-bg)"
                    : "var(--fw-bg-elevated)",
                color:
                  reports.expense_trend_pct > 5
                    ? "var(--fw-status-expense)"
                    : reports.expense_trend_pct < -5
                    ? "var(--fw-status-income)"
                    : "var(--fw-text-secondary)",
              }}
            >
              Ritmo de gastos:{" "}
              {reports.expense_trend_pct > 5
                ? `Subindo +${reports.expense_trend_pct.toFixed(0)}%`
                : reports.expense_trend_pct < -5
                ? `Caindo ${reports.expense_trend_pct.toFixed(0)}%`
                : "Estável"}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {reports.forecast_months.map((fm, idx) => {
            const incPct = Math.max(
              8,
              Math.round((fm.predicted_income_cents / maxForecastFlow) * 100)
            );
            const expPct = Math.max(
              8,
              Math.round((fm.predicted_expense_cents / maxForecastFlow) * 100)
            );
            const isPositive = fm.predicted_net_cents >= 0;

            return (
              <motion.div
                key={`${fm.year}-${fm.month}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
                className="flex flex-col gap-3.5 rounded-xl p-4"
                style={{
                  backgroundColor: "var(--fw-bg-elevated)",
                  border: "1px solid var(--fw-border-default)",
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[15px] font-bold">{fm.label}</span>
                  <span
                    className="font-mono-num rounded-full px-2.5 py-0.5 text-[11.5px] font-bold"
                    style={{
                      backgroundColor: isPositive
                        ? "var(--fw-status-income-bg)"
                        : "var(--fw-status-expense-bg)",
                      color: isPositive
                        ? "var(--fw-status-income)"
                        : "var(--fw-status-expense)",
                    }}
                  >
                    {formatSignedBRL(fm.predicted_net_cents)}
                  </span>
                </div>

                {/* High-contrast visual bars */}
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between text-[12.5px]">
                    <span className="font-medium" style={{ color: "var(--fw-text-secondary)" }}>
                      Ganhos prev.
                    </span>
                    <span
                      className="font-mono-num font-bold"
                      style={{ color: "var(--fw-status-income)" }}
                    >
                      {formatBRL(fm.predicted_income_cents)}
                    </span>
                  </div>
                  <div
                    className="h-2.5 w-full overflow-hidden rounded-full"
                    style={{ backgroundColor: "var(--fw-bg-surface)" }}
                  >
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${incPct}%`,
                        background: "linear-gradient(90deg, #10B981 0%, #34D399 100%)",
                      }}
                    />
                  </div>

                  <div className="mt-1 flex items-center justify-between text-[12.5px]">
                    <span className="font-medium" style={{ color: "var(--fw-text-secondary)" }}>
                      Gastos prev.
                    </span>
                    <span
                      className="font-mono-num font-bold"
                      style={{ color: "var(--fw-status-expense)" }}
                    >
                      {formatBRL(fm.predicted_expense_cents)}
                    </span>
                  </div>
                  <div
                    className="h-2.5 w-full overflow-hidden rounded-full"
                    style={{ backgroundColor: "var(--fw-bg-surface)" }}
                  >
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${expPct}%`,
                        background: "linear-gradient(90deg, #E11D48 0%, #FB7185 100%)",
                      }}
                    />
                  </div>
                </div>

                {/* Legible breakdown details */}
                <div
                  className="flex flex-col gap-1.5 pt-2.5 text-[12px]"
                  style={{
                    color: "var(--fw-text-secondary)",
                    borderTop: "1px solid var(--fw-border-subtle)",
                  }}
                >
                  <div className="flex items-center justify-between">
                    <span>Salário fixo</span>
                    <span
                      className="font-mono-num font-semibold"
                      style={{ color: "var(--fw-text-primary)" }}
                    >
                      {formatBRL(fm.salary_income_cents)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Parcelas agendadas</span>
                    <span
                      className="font-mono-num font-semibold"
                      style={{ color: "var(--fw-text-primary)" }}
                    >
                      {formatBRL(fm.scheduled_installments_cents)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Fixos + Variáveis</span>
                    <span
                      className="font-mono-num font-semibold"
                      style={{ color: "var(--fw-text-primary)" }}
                    >
                      {formatBRL(fm.recurring_expense_cents + fm.variable_expense_cents)}
                    </span>
                  </div>
                  <div
                    className="mt-1 flex items-center justify-between pt-2 text-[13px] font-bold"
                    style={{
                      color: "var(--fw-text-primary)",
                      borderTop: "1px dashed var(--fw-border-default)",
                    }}
                  >
                    <span>Patrimônio proj.</span>
                    <span
                      className="font-mono-num"
                      style={{ color: "var(--fw-accent-primary)" }}
                    >
                      {formatBRL(fm.projected_total_wealth_cents)}
                    </span>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* CATEGORY PRICE/SPENDING PREDICTIONS + CAIXINHAS IN REPORTS */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Category Price / Spend Trends */}
        <div className="fw-card flex flex-col gap-3.5 p-5 lg:col-span-7">
          <div>
            <h2 className="text-[15px] font-bold">
              Predição de Gastos & Tendência de Preços por Área
            </h2>
            <p className="text-[11px]" style={{ color: "var(--fw-text-secondary)" }}>
              Estimativa para o próximo mês com base no seu histórico recente de lançamentos
            </p>
          </div>

          {reports.category_forecasts.length === 0 ? (
            <div
              className="py-10 text-center text-[12px]"
              style={{ color: "var(--fw-text-muted)" }}
            >
              Registre alguns lançamentos para ver as tendências e predições por categoria.
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {reports.category_forecasts.map((cf) => {
                const isUp = cf.trend_direction === "up";
                const isDown = cf.trend_direction === "down";
                const badgeColor = isUp
                  ? "var(--fw-status-expense)"
                  : isDown
                  ? "var(--fw-status-income)"
                  : "var(--fw-text-secondary)";
                const badgeBg = isUp
                  ? "var(--fw-status-expense-bg)"
                  : isDown
                  ? "var(--fw-status-income-bg)"
                  : "var(--fw-bg-surface)";
                return (
                  <div
                    key={cf.category_id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg px-3.5 py-2.5"
                    style={{ backgroundColor: "var(--fw-bg-elevated)" }}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: cf.color }}
                      />
                      <div className="min-w-0">
                        <div className="truncate text-[12.5px] font-semibold">{cf.name}</div>
                        <div
                          className="font-mono-num text-[10px]"
                          style={{ color: "var(--fw-text-muted)" }}
                        >
                          Média: {formatBRL(cf.avg_monthly_cents)} · Este mês:{" "}
                          {formatBRL(cf.current_month_cents)}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <div className="text-right">
                        <div className="text-[9.5px]" style={{ color: "var(--fw-text-muted)" }}>
                          Próx. mês prev.
                        </div>
                        <div className="font-mono-num text-[12.5px] font-bold">
                          {formatBRL(cf.predicted_next_month_cents)}
                        </div>
                      </div>
                      <span
                        className="font-mono-num inline-flex min-w-[78px] items-center justify-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold"
                        style={{ backgroundColor: badgeBg, color: badgeColor }}
                      >
                        {isUp ? (
                          <TrendingUp size={11} />
                        ) : isDown ? (
                          <TrendingDown size={11} />
                        ) : (
                          <Minus size={11} />
                        )}
                        <span>
                          {isUp
                            ? `+${cf.trend_pct.toFixed(0)}%`
                            : isDown
                            ? `${cf.trend_pct.toFixed(0)}%`
                            : "Estável"}
                        </span>
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Caixinhas Accounted in Reports + Estimated Completion */}
        <div className="fw-card flex flex-col gap-3.5 p-5 lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-[15px] font-bold">Caixinhas no Patrimônio</h2>
              <p className="text-[11px]" style={{ color: "var(--fw-text-secondary)" }}>
                Onde seu dinheiro está guardado e previsão para atingir cada sonho
              </p>
            </div>
            <button
              type="button"
              onClick={onGoWealth}
              className="flex items-center gap-1 text-[11px] font-semibold hover:underline cursor-pointer"
              style={{ color: "var(--fw-accent-primary)" }}
            >
              <span>Abrir</span>
              <ArrowRight size={12} />
            </button>
          </div>

          {reports.goal_forecasts.length === 0 ? (
            <div
              className="flex flex-col items-center justify-center gap-2 py-8 text-center text-[12px]"
              style={{ color: "var(--fw-text-muted)" }}
            >
              <PiggyBank size={24} />
              <span>Nenhuma caixinha criada ainda.</span>
              <button
                type="button"
                onClick={onGoWealth}
                className="fw-btn-secondary mt-1 px-3 py-1.5 text-[11px] cursor-pointer"
              >
                Criar Caixinha de Investimento
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {reports.goal_forecasts.map((gf) => (
                <div
                  key={gf.goal_id}
                  className="flex flex-col gap-2 rounded-xl p-3.5"
                  style={{ backgroundColor: "var(--fw-bg-elevated)" }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-[12.5px] font-bold">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: gf.color }}
                        />
                        <span className="truncate">{gf.name}</span>
                      </div>
                      <div
                        className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px]"
                        style={{ color: "var(--fw-text-muted)" }}
                      >
                        <span>{gf.purpose}</span>
                        {gf.institution && (
                          <span className="inline-flex items-center gap-0.5">
                            · <MapPin size={9} /> {gf.institution}
                          </span>
                        )}
                      </div>
                    </div>
                    <span
                      className="font-mono-num shrink-0 text-[12.5px] font-bold"
                      style={{ color: gf.color }}
                    >
                      {formatBRL(gf.current_cents)}
                    </span>
                  </div>

                  <div
                    className="h-1.5 w-full overflow-hidden rounded-full"
                    style={{ backgroundColor: "var(--fw-bg-surface)" }}
                  >
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.min(100, gf.progress_pct)}%`,
                        backgroundColor: gf.color,
                      }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-[10px]">
                    <span style={{ color: "var(--fw-text-secondary)" }}>
                      {gf.progress_pct.toFixed(0)}% de {formatBRL(gf.target_cents)}
                    </span>
                    <span
                      className="font-semibold"
                      style={{ color: "var(--fw-accent-primary)" }}
                    >
                      {gf.estimated_months_to_goal === 0
                        ? "Concluída!"
                        : gf.estimated_completion_label
                        ? `Prev.: ${gf.estimated_completion_label} (~${gf.estimated_months_to_goal}m)`
                        : "Defina aportes mensais"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Net Worth Timeline (Last 6 Months) */}
      <div className="fw-card flex flex-col gap-5 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div
              className="text-[10px] font-semibold tracking-wider"
              style={{ color: "var(--fw-text-muted)" }}
            >
              EVOLUÇÃO DO SALDO EM CONTAS (ÚLTIMOS 6 MESES)
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-3">
              <span className="font-mono-num text-[21px] font-bold">
                {formatBRL(reports.start_balance_cents)} →{" "}
                {formatBRL(reports.current_balance_cents)}
              </span>
              <span
                className="font-mono-num rounded-full px-3 py-1 text-[11px] font-semibold"
                style={{
                  backgroundColor:
                    reports.total_growth_cents >= 0
                      ? "var(--fw-status-income-bg)"
                      : "var(--fw-status-expense-bg)",
                  color:
                    reports.total_growth_cents >= 0
                      ? "var(--fw-status-income)"
                      : "var(--fw-status-expense)",
                }}
              >
                {reports.total_growth_pct >= 0 ? "+" : ""}
                {reports.total_growth_pct.toFixed(1)}% ({formatSignedBRL(reports.total_growth_cents)})
              </span>
            </div>
          </div>
          <div className="font-mono-num text-[11px]" style={{ color: "var(--fw-text-secondary)" }}>
            {reports.first_month_label} → {reports.current_month_label}
          </div>
        </div>

        {/* Smooth Gradient SVG Area Chart for Net Worth History */}
        {(() => {
          const pts = reports.net_worth_history;
          const svgW = 920;
          const svgH = 210;
          const padL = 36;
          const padR = 36;
          const padT = 36;
          const padB = 34;
          const chartW = svgW - padL - padR;
          const chartH = svgH - padT - padB;
          const minNw = Math.min(0, ...pts.map((p) => p.ending_cents));
          const range = Math.max(100_000, maxNw - minNw);

          const coords = pts.map((p, i) => {
            const x =
              pts.length > 1 ? padL + (i / (pts.length - 1)) * chartW : padL + chartW / 2;
            const y = padT + chartH - ((p.ending_cents - minNw) / range) * chartH;
            return { x, y, pt: p, isLast: i === pts.length - 1 };
          });

          const buildSmoothPath = (list: typeof coords) => {
            if (list.length === 0) return "";
            if (list.length === 1) return `M ${list[0].x} ${list[0].y}`;
            let d = `M ${list[0].x} ${list[0].y}`;
            for (let i = 0; i < list.length - 1; i++) {
              const p0 = list[i];
              const p1 = list[i + 1];
              const cx = (p0.x + p1.x) / 2;
              d += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
            }
            return d;
          };

          const linePath = buildSmoothPath(coords);
          const areaPath =
            coords.length > 0
              ? `${linePath} L ${coords[coords.length - 1].x} ${padT + chartH} L ${coords[0].x} ${padT + chartH} Z`
              : "";

          return (
            <div className="w-full overflow-x-auto">
              <svg
                viewBox={`0 0 ${svgW} ${svgH}`}
                className="h-[215px] w-full min-w-[600px]"
                preserveAspectRatio="none"
              >
                <defs>
                  <linearGradient id="fw-nw-area" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--fw-accent-primary)" stopOpacity="0.34" />
                    <stop offset="100%" stopColor="var(--fw-accent-primary)" stopOpacity="0.01" />
                  </linearGradient>
                  <linearGradient id="fw-nw-stroke" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="var(--fw-accent-secondary)" />
                    <stop offset="100%" stopColor="var(--fw-accent-primary)" />
                  </linearGradient>
                </defs>

                {/* Horizontal Gridlines */}
                {[0, 0.5, 1].map((r) => {
                  const gy = padT + chartH * r;
                  return (
                    <line
                      key={r}
                      x1={padL}
                      y1={gy}
                      x2={svgW - padR}
                      y2={gy}
                      stroke="var(--fw-border-subtle)"
                      strokeDasharray={r === 1 ? undefined : "4 4"}
                      strokeWidth="1"
                    />
                  );
                })}

                {/* Area Fill */}
                {areaPath && <path d={areaPath} fill="url(#fw-nw-area)" />}

                {/* Smooth Curve Line */}
                {linePath && (
                  <path
                    d={linePath}
                    fill="none"
                    stroke="url(#fw-nw-stroke)"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                  />
                )}

                {/* Nodes + Value Labels + Month Labels */}
                {coords.map(({ x, y, pt, isLast }) => (
                  <g key={`${pt.year}-${pt.month}`}>
                    {isLast && (
                      <circle
                        cx={x}
                        cy={y}
                        r="11"
                        fill="var(--fw-accent-primary)"
                        opacity="0.22"
                      />
                    )}
                    <circle
                      cx={x}
                      cy={y}
                      r={isLast ? "5.5" : "4.2"}
                      fill="var(--fw-bg-surface)"
                      stroke="var(--fw-accent-primary)"
                      strokeWidth="2.8"
                    />
                    <text
                      x={x}
                      y={y - 13}
                      textAnchor="middle"
                      fontSize="12"
                      fontWeight={isLast ? "700" : "600"}
                      fill={isLast ? "var(--fw-accent-primary)" : "var(--fw-text-secondary)"}
                      style={{ fontVariantNumeric: "tabular-nums" }}
                    >
                      {formatBRL(pt.ending_cents)}
                    </text>
                    <text
                      x={x}
                      y={svgH - 8}
                      textAnchor="middle"
                      fontSize="12"
                      fontWeight={isLast ? "700" : "500"}
                      fill={isLast ? "var(--fw-text-primary)" : "var(--fw-text-secondary)"}
                    >
                      {pt.label}
                    </text>
                  </g>
                ))}
              </svg>
            </div>
          );
        })()}
      </div>

      {/* 50/30/20 + Income Sources */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="fw-card flex flex-col gap-4 p-5 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[14px] font-bold">Saúde Financeira — Regra 50 / 30 / 20</h2>
            <span
              className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
              style={{
                backgroundColor:
                  reports.savings_pct >= 20
                    ? "var(--fw-status-income-bg)"
                    : "var(--fw-status-warning-bg)",
                color:
                  reports.savings_pct >= 20
                    ? "var(--fw-status-income)"
                    : "var(--fw-status-warning)",
              }}
            >
              {reports.savings_pct >= 20
                ? "Saudável · Poupança acima de 20%"
                : "Atenção à taxa de poupança"}
            </span>
          </div>

          <div className="flex h-3 w-full gap-1 overflow-hidden rounded-full">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${Math.max(4, reports.needs_pct)}%` }}
              transition={{ duration: 0.5 }}
              className="h-full rounded-full"
              style={{ backgroundColor: "#6366F1" }}
            />
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${Math.max(4, reports.wants_pct)}%` }}
              transition={{ duration: 0.5, delay: 0.08 }}
              className="h-full rounded-full"
              style={{ backgroundColor: "#8B5CF6" }}
            />
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${Math.max(4, reports.savings_pct)}%` }}
              transition={{ duration: 0.5, delay: 0.16 }}
              className="h-full rounded-full"
              style={{ backgroundColor: "var(--fw-status-income)" }}
            />
          </div>

          <div className="flex flex-col gap-2.5 text-[12px]">
            {[
              {
                label: "Necessidades (Moradia, Alimentação, Saúde, Transporte)",
                val: reports.needs_cents,
                pct: reports.needs_pct,
                ideal: "Ideal ≤ 50%",
                color: "#6366F1",
              },
              {
                label: "Desejos & Estilo de Vida (Lazer, Compras, Assinaturas)",
                val: reports.wants_cents,
                pct: reports.wants_pct,
                ideal: "Ideal ≤ 30%",
                color: "#8B5CF6",
              },
              {
                label: "Poupança & Investimentos (Saldo economizado no mês)",
                val: reports.savings_cents,
                pct: reports.savings_pct,
                ideal: "Ideal ≥ 20%",
                color: "var(--fw-status-income)",
              },
            ].map((row) => (
              <div key={row.label} className="flex items-center justify-between gap-2">
                <span className="flex min-w-0 items-center gap-2 font-medium">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: row.color }}
                  />
                  <span className="truncate">{row.label}</span>
                </span>
                <span className="font-mono-num flex shrink-0 items-center gap-2.5">
                  <strong>{formatBRL(row.val)}</strong>
                  <span style={{ color: "var(--fw-text-secondary)" }}>
                    {row.pct.toFixed(1)}% ({row.ideal})
                  </span>
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="fw-card flex flex-col gap-3.5 p-5 lg:col-span-5">
          <h2 className="text-[14px] font-bold">De Onde Vêm os Ganhos</h2>
          {reports.income_sources.length === 0 ? (
            <div
              className="py-8 text-center text-[12px]"
              style={{ color: "var(--fw-text-muted)" }}
            >
              Nenhuma receita registrada neste mês.
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {reports.income_sources.map((src, idx) => (
                <div key={src.name} className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="font-medium">{src.name}</span>
                    <span
                      className="font-mono-num text-[11px] font-bold"
                      style={{ color: "var(--fw-status-income)" }}
                    >
                      {formatBRL(src.amount_cents)} ({src.share_pct.toFixed(1)}%)
                    </span>
                  </div>
                  <div
                    className="h-1.5 w-full overflow-hidden rounded-full"
                    style={{ backgroundColor: "var(--fw-bg-elevated)" }}
                  >
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.max(5, src.share_pct)}%` }}
                      transition={{ delay: idx * 0.05, duration: 0.45 }}
                      className="h-full rounded-full"
                      style={{ backgroundColor: src.color }}
                    />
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
