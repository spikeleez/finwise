import {
  Search,
  Plus,
  Download,
  Printer,
  Trash2,
  CheckCircle2,
  Clock,
  Pencil,
  StickyNote,
} from "lucide-react";
import type { Account, Category, TransactionView } from "../types";
import { BrandBadge } from "../components/BrandIcon";
import { formatBRL, formatDateShort, formatSignedBRL, MONTHS_PT } from "../lib/format";

interface TransactionsViewProps {
  transactions: TransactionView[];
  categories: Category[];
  accounts: Account[];
  year: number;
  month: number;
  typeFilter: string;
  onTypeFilterChange: (t: string) => void;
  categoryFilter: string;
  onCategoryFilterChange: (c: string) => void;
  accountFilter: string;
  onAccountFilterChange: (a: string) => void;
  search: string;
  onSearchChange: (s: string) => void;
  onToggleStatus: (id: string) => Promise<void>;
  onEdit: (tx: TransactionView) => void;
  onDelete: (id: string) => Promise<void>;
  onOpenNewTx: () => void;
  onExportCsv: () => void;
  onPrint: () => void;
}

export function TransactionsView({
  transactions,
  categories,
  accounts,
  year,
  month,
  typeFilter,
  onTypeFilterChange,
  categoryFilter,
  onCategoryFilterChange,
  accountFilter,
  onAccountFilterChange,
  search,
  onSearchChange,
  onToggleStatus,
  onEdit,
  onDelete,
  onOpenNewTx,
  onExportCsv,
  onPrint,
}: TransactionsViewProps) {
  const totalInPaid = transactions
    .filter((t) => t.tx_type === "income" && t.status === "paid")
    .reduce((acc, t) => acc + t.amount_cents, 0);
  const totalOutPaid = transactions
    .filter((t) => t.tx_type === "expense" && t.status === "paid")
    .reduce((acc, t) => acc + t.amount_cents, 0);
  const net = totalInPaid - totalOutPaid;

  return (
    <div className="flex flex-col gap-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight leading-tight">Lançamentos</h1>
          <p className="text-[12px]" style={{ color: "var(--fw-text-secondary)" }}>
            Extrato completo de {MONTHS_PT[month - 1]} {year} · Entradas, saídas, notas e cartões
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onPrint}
            className="fw-btn-secondary flex items-center gap-1.5 px-3 py-2 text-[12px] cursor-pointer"
          >
            <Printer size={14} />
            <span>Imprimir / PDF</span>
          </button>
          <button
            type="button"
            onClick={onExportCsv}
            className="fw-btn-secondary flex items-center gap-1.5 px-3 py-2 text-[12px] cursor-pointer"
          >
            <Download size={14} />
            <span>Exportar CSV</span>
          </button>
          <button
            type="button"
            onClick={onOpenNewTx}
            className="fw-btn-primary flex items-center gap-1.5 px-4 py-2 text-[12px] cursor-pointer"
          >
            <Plus size={15} />
            <span>Novo Lançamento</span>
          </button>
        </div>
      </div>

      {/* Filters Card */}
      <div className="fw-card flex flex-wrap items-center justify-between gap-3 p-3.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <div
            className="flex h-9 w-[260px] items-center gap-2 rounded-lg px-3"
            style={{
              backgroundColor: "var(--fw-bg-canvas)",
              border: "1px solid var(--fw-border-default)",
            }}
          >
            <Search size={14} style={{ color: "var(--fw-text-muted)" }} />
            <input
              type="text"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Buscar descrição, nota ou serviço..."
              className="w-full bg-transparent text-[12px] outline-none"
            />
          </div>

          <div
            className="flex items-center gap-1 rounded-lg p-1"
            style={{ backgroundColor: "var(--fw-bg-elevated)" }}
          >
            {[
              { id: "all", label: "Todos" },
              { id: "income", label: "Receitas" },
              { id: "expense", label: "Despesas" },
              { id: "transfer", label: "Transferências" },
            ].map((tab) => {
              const active = typeFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onTypeFilterChange(tab.id)}
                  className="rounded-md px-3 py-1 text-[11px] transition-colors cursor-pointer"
                  style={{
                    backgroundColor: active ? "var(--fw-bg-surface)" : "transparent",
                    border: active ? "1px solid var(--fw-border-default)" : "1px solid transparent",
                    color: active ? "var(--fw-text-primary)" : "var(--fw-text-secondary)",
                    fontWeight: active ? 600 : 500,
                  }}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={categoryFilter}
            onChange={(e) => onCategoryFilterChange(e.target.value)}
            className="fw-input px-2.5 py-1.5 text-[12px]"
          >
            <option value="">Categoria: Todas</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={accountFilter}
            onChange={(e) => onAccountFilterChange(e.target.value)}
            className="fw-input px-2.5 py-1.5 text-[12px]"
          >
            <option value="">Conta: Todas</option>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Filtered Summary Strip (Real-time Paid Totals) */}
      <div
        className="flex flex-wrap items-center justify-between gap-4 rounded-xl px-5 py-3"
        style={{
          backgroundColor: "var(--fw-bg-elevated)",
          border: "1px solid var(--fw-border-subtle)",
        }}
      >
        <div className="flex items-center gap-2">
          <span
            className="text-[10px] font-semibold tracking-wider"
            style={{ color: "var(--fw-text-muted)" }}
          >
            EXIBIDOS
          </span>
          <span className="font-mono-num text-[13px] font-bold">
            {transactions.length} registros
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span
            className="text-[10px] font-semibold tracking-wider"
            style={{ color: "var(--fw-text-muted)" }}
          >
            ENTRADAS PAGAS
          </span>
          <span
            className="font-mono-num text-[13px] font-bold"
            style={{ color: "var(--fw-status-income)" }}
          >
            + {formatBRL(totalInPaid)}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span
            className="text-[10px] font-semibold tracking-wider"
            style={{ color: "var(--fw-text-muted)" }}
          >
            SAÍDAS PAGAS
          </span>
          <span
            className="font-mono-num text-[13px] font-bold"
            style={{ color: "var(--fw-status-expense)" }}
          >
            - {formatBRL(totalOutPaid)}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span
            className="text-[10px] font-semibold tracking-wider"
            style={{ color: "var(--fw-text-muted)" }}
          >
            SALDO EFETIVADO
          </span>
          <span
            className="font-mono-num text-[13px] font-bold"
            style={{ color: net >= 0 ? "var(--fw-accent-primary)" : "var(--fw-status-expense)" }}
          >
            {formatSignedBRL(net)}
          </span>
        </div>
      </div>

      {/* Ledger Table */}
      <div className="fw-card overflow-x-auto p-4">
        <div className="min-w-[780px]">
          <div
            className="mb-2 grid grid-cols-12 gap-3 px-4 pb-2 text-[10px] font-semibold tracking-wider"
            style={{
              color: "var(--fw-text-muted)",
              borderBottom: "1px solid var(--fw-border-subtle)",
            }}
          >
            <div className="col-span-4">DESCRIÇÃO, NOTA & DATA</div>
            <div className="col-span-2">CATEGORIA</div>
            <div className="col-span-2">CONTA / CARTÃO</div>
            <div className="col-span-2">STATUS</div>
            <div className="col-span-2 text-right">VALOR & AÇÕES</div>
          </div>

          {transactions.length === 0 ? (
            <div
              className="py-14 text-center text-[13px]"
              style={{ color: "var(--fw-text-muted)" }}
            >
              Nenhum lançamento encontrado com os filtros selecionados.
            </div>
          ) : (
            <div className="flex flex-col gap-1.5">
              {transactions.map((tx) => {
                const isPaid = tx.status === "paid";
                return (
                  <div
                    key={tx.id}
                    className="grid grid-cols-12 items-center gap-3 rounded-lg px-4 py-2.5 transition-colors hover:brightness-105"
                    style={{
                      backgroundColor: "var(--fw-bg-surface)",
                      border: "1px solid var(--fw-border-subtle)",
                    }}
                  >
                    <div className="col-span-4 flex min-w-0 items-center gap-3">
                      <BrandBadge
                        serviceIcon={tx.service_icon}
                        description={tx.description}
                        fallbackColor={
                          tx.tx_type === "income"
                            ? "#10B981"
                            : tx.tx_type === "expense"
                            ? "#F43F5E"
                            : "#6366F1"
                        }
                        size={34}
                      />
                      <div className="min-w-0">
                        <div className="truncate text-[13px] font-semibold">
                          {tx.description}
                          {tx.installment_total && tx.installment_total > 1 ? (
                            <span
                              className="font-mono-num ml-1.5 rounded px-1.5 py-0.5 text-[10px]"
                              style={{
                                backgroundColor: "var(--fw-status-info-bg)",
                                color: "var(--fw-status-info)",
                              }}
                            >
                              {tx.installment_number}/{tx.installment_total}
                            </span>
                          ) : null}
                        </div>
                        <div
                          className="font-mono-num flex items-center gap-1.5 truncate text-[11px]"
                          style={{ color: "var(--fw-text-muted)" }}
                        >
                          <span>{formatDateShort(tx.date)}</span>
                          {tx.is_recurring && <span>· Recorrente</span>}
                          {tx.notes && (
                            <span
                              className="inline-flex items-center gap-1 truncate"
                              style={{ color: "var(--fw-text-secondary)" }}
                              title={tx.notes}
                            >
                              · <StickyNote size={10} /> {tx.notes}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="col-span-2">
                      <span
                        className="inline-flex max-w-full items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium"
                        style={{
                          backgroundColor: "var(--fw-bg-elevated)",
                          color: "var(--fw-text-secondary)",
                        }}
                      >
                        <span
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: tx.category_color }}
                        />
                        <span className="truncate">{tx.category_name}</span>
                      </span>
                    </div>

                    <div
                      className="col-span-2 truncate text-[12px]"
                      style={{ color: "var(--fw-text-secondary)" }}
                    >
                      {tx.account_name}
                    </div>

                    <div className="col-span-2">
                      <button
                        type="button"
                        onClick={() => onToggleStatus(tx.id)}
                        title="Clique para alternar Pago / Pendente e atualizar o saldo na hora"
                        className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-opacity hover:opacity-85 cursor-pointer"
                        style={{
                          backgroundColor: isPaid
                            ? "var(--fw-status-income-bg)"
                            : "var(--fw-status-warning-bg)",
                          color: isPaid
                            ? "var(--fw-status-income)"
                            : "var(--fw-status-warning)",
                        }}
                      >
                        {isPaid ? <CheckCircle2 size={12} /> : <Clock size={12} />}
                        <span>
                          {isPaid
                            ? tx.tx_type === "income"
                              ? "Recebido"
                              : "Pago"
                            : "Pendente"}
                        </span>
                      </button>
                    </div>

                    <div className="col-span-2 flex items-center justify-end gap-1.5">
                      <span
                        className="font-mono-num mr-1 text-[13px] font-bold"
                        style={{
                          color:
                            tx.tx_type === "income"
                              ? "var(--fw-status-income)"
                              : tx.tx_type === "expense"
                              ? "var(--fw-status-expense)"
                              : "var(--fw-status-info)",
                          opacity: isPaid ? 1 : 0.65,
                        }}
                      >
                        {formatSignedBRL(tx.amount_cents, tx.tx_type)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onEdit(tx)}
                        title="Editar lançamento"
                        className="rounded p-1 opacity-60 transition-opacity hover:opacity-100 cursor-pointer"
                        style={{ color: "var(--fw-text-secondary)" }}
                      >
                        <Pencil size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(tx.id)}
                        title="Excluir lançamento"
                        className="rounded p-1 opacity-60 transition-opacity hover:opacity-100 cursor-pointer"
                        style={{ color: "var(--fw-status-expense)" }}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
