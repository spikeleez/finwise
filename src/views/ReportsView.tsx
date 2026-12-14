import { motion } from "framer-motion";
import { Download, Printer } from "lucide-react";
import type { ReportsSummary } from "../types";
import { formatBRL, formatSignedBRL } from "../lib/format";

interface ReportsViewProps {
  reports: ReportsSummary | null;
  onExportJson: () => void;
  onExportCsv: () => void;
  onPrint: () => void;
}

export function ReportsView({
  reports,
  onExportJson,
  onExportCsv,
  onPrint,
}: ReportsViewProps) {
  if (!reports) {
    return (
      <div
        className="flex h-full items-center justify-center text-sm"
        style={{ color: "var(--fw-text-muted)" }}
      >
        Carregando relatórios...
      </div>
    );
  }

  const maxNw = Math.max(
    100_000,
    ...reports.net_worth_history.map((p) => Math.max(0, p.ending_cents))
  );

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight leading-tight">
            Relatórios & Evolução Patrimonial
          </h1>
          <p className="text-[12px]" style={{ color: "var(--fw-text-secondary)" }}>
            Acompanhe sua evolução mês a mês desde o início, regra 50/30/20 e origem das receitas
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onPrint}
            className="fw-btn-secondary flex items-center gap-1.5 px-3.5 py-2 text-[12px] cursor-pointer"
          >
            <Printer size={14} />
            <span>Imprimir / PDF</span>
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
            onClick={onExportCsv}
            className="fw-btn-primary flex items-center gap-1.5 px-3.5 py-2 text-[12px] cursor-pointer"
          >
            <Download size={14} />
            <span>Exportar CSV</span>
          </button>
        </div>
      </div>

      {/* Net Worth Timeline */}
      <div className="fw-card flex flex-col gap-5 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div
              className="text-[10px] font-semibold tracking-wider"
              style={{ color: "var(--fw-text-muted)" }}
            >
              EVOLUÇÃO DO PATRIMÔNIO (ÚLTIMOS 6 MESES)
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

        <div className="grid h-[185px] grid-cols-6 items-end gap-3">
          {reports.net_worth_history.map((pt, idx) => {
            const isLast = idx === reports.net_worth_history.length - 1;
            const barH = Math.max(12, Math.round((Math.max(0, pt.ending_cents) / maxNw) * 120));
            return (
              <div
                key={`${pt.year}-${pt.month}`}
                className="flex flex-col items-center gap-2"
                title={`${pt.label}\nInício: ${formatBRL(pt.opening_cents)}\nFinal: ${formatBRL(pt.ending_cents)}`}
              >
                <span
                  className="font-mono-num text-[11px] font-semibold"
                  style={{
                    color: isLast ? "var(--fw-accent-primary)" : "var(--fw-text-secondary)",
                  }}
                >
                  {formatBRL(pt.ending_cents)}
                </span>
                <motion.div
                  initial={{ height: 0 }}
                  animate={{ height: barH }}
                  transition={{ delay: idx * 0.05, duration: 0.45, ease: "easeOut" }}
                  className="w-full rounded-t-lg"
                  style={{
                    backgroundColor: isLast
                      ? "var(--fw-accent-primary)"
                      : "var(--fw-status-info-bg)",
                    border: isLast
                      ? "1px solid var(--fw-accent-primary)"
                      : "1px solid var(--fw-status-info)",
                  }}
                />
                <span
                  className="text-[11px]"
                  style={{
                    color: isLast ? "var(--fw-text-primary)" : "var(--fw-text-muted)",
                    fontWeight: isLast ? 700 : 500,
                  }}
                >
                  {pt.label}
                </span>
              </div>
            );
          })}
        </div>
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
