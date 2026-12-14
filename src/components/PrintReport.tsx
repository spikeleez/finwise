import type { DashboardSummary, TransactionView } from "../types";
import { formatBRL, formatDateShort, formatSignedBRL, MONTHS_PT } from "../lib/format";

interface PrintReportProps {
  profileName: string;
  year: number;
  month: number;
  dashboard: DashboardSummary | null;
  transactions: TransactionView[];
}

export function PrintReport({
  profileName,
  year,
  month,
  dashboard,
  transactions,
}: PrintReportProps) {
  if (!dashboard) return null;

  return (
    <div className="print-only hidden bg-white p-8 text-slate-900">
      <div className="mb-6 flex items-end justify-between border-b-2 border-slate-900 pb-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">FinWise — Relatório Financeiro</h1>
          <p className="text-sm text-slate-600">
            Perfil: <strong>{profileName}</strong> · Período:{" "}
            <strong>
              {MONTHS_PT[month - 1]} {year}
            </strong>
          </p>
        </div>
        <div className="text-right text-xs text-slate-500">
          Emitido em {new Date().toLocaleDateString("pt-BR")} às{" "}
          {new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
        </div>
      </div>

      {/* Summary Grid */}
      <div className="mb-6 grid grid-cols-4 gap-4">
        <div className="rounded-lg border border-slate-300 p-3">
          <div className="text-[10px] font-bold uppercase text-slate-500">Saldo Inicial</div>
          <div className="mt-1 text-lg font-bold">{formatBRL(dashboard.opening_balance_cents)}</div>
        </div>
        <div className="rounded-lg border border-slate-300 p-3">
          <div className="text-[10px] font-bold uppercase text-slate-500">Receitas Pagas</div>
          <div className="mt-1 text-lg font-bold text-emerald-700">
            + {formatBRL(dashboard.total_income_cents)}
          </div>
        </div>
        <div className="rounded-lg border border-slate-300 p-3">
          <div className="text-[10px] font-bold uppercase text-slate-500">Despesas Pagas</div>
          <div className="mt-1 text-lg font-bold text-rose-700">
            - {formatBRL(dashboard.total_expense_cents)}
          </div>
        </div>
        <div className="rounded-lg border border-slate-900 bg-slate-50 p-3">
          <div className="text-[10px] font-bold uppercase text-slate-600">Saldo Final</div>
          <div className="mt-1 text-lg font-extrabold">{formatBRL(dashboard.ending_balance_cents)}</div>
        </div>
      </div>

      {/* Category Breakdown */}
      {dashboard.category_spending.length > 0 && (
        <div className="mb-6">
          <h2 className="mb-2 text-sm font-bold uppercase tracking-wide text-slate-700">
            Gastos por Categoria
          </h2>
          <div className="grid grid-cols-2 gap-2">
            {dashboard.category_spending.map((c) => (
              <div
                key={c.category_id}
                className="flex items-center justify-between rounded border border-slate-200 px-3 py-1.5 text-xs"
              >
                <span className="font-medium">{c.name}</span>
                <span className="font-bold">
                  {formatBRL(c.spent_cents)} ({c.share_pct.toFixed(1)}%)
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Full Transactions Table */}
      <div>
        <h2 className="mb-2 text-sm font-bold uppercase tracking-wide text-slate-700">
          Extrato de Lançamentos ({transactions.length})
        </h2>
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-400 text-[10px] uppercase text-slate-600">
              <th className="py-2 pr-2">Data</th>
              <th className="py-2 pr-2">Descrição & Nota</th>
              <th className="py-2 pr-2">Categoria</th>
              <th className="py-2 pr-2">Conta / Cartão</th>
              <th className="py-2 pr-2">Status</th>
              <th className="py-2 text-right">Valor</th>
            </tr>
          </thead>
          <tbody>
            {transactions.map((t) => (
              <tr key={t.id} className="border-b border-slate-200">
                <td className="py-1.5 pr-2 font-mono">{formatDateShort(t.date)}</td>
                <td className="py-1.5 pr-2">
                  <div className="font-semibold">{t.description}</div>
                  {t.notes && <div className="text-[10px] text-slate-500">{t.notes}</div>}
                </td>
                <td className="py-1.5 pr-2">{t.category_name}</td>
                <td className="py-1.5 pr-2">{t.account_name}</td>
                <td className="py-1.5 pr-2">{t.status === "paid" ? "Pago" : "Pendente"}</td>
                <td className="py-1.5 text-right font-mono font-bold">
                  {formatSignedBRL(t.amount_cents, t.tx_type)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
