import { useEffect, useMemo, useState } from "react";
import {
  Search,
  Plus,
  Download,
  Trash2,
  CheckCircle2,
  Clock,
  Pencil,
  StickyNote,
  ArrowUpDown,
  Filter,
  RotateCcw,
} from "lucide-react";
import type { Account, Category, CreditCard, TransactionView } from "../types";
import { BrandBadge, KNOWN_BRANDS, resolveBrand } from "../components/BrandIcon";
import { PAYMENT_METHODS, PaymentMethodBadge } from "../components/PaymentMethodBadge";
import {
  formatBRL,
  formatDateShort,
  formatSignedBRL,
  MONTHS_PT,
  parseBRLToCents,
} from "../lib/format";

type SortOption =
  | "date_desc"
  | "date_asc"
  | "amount_desc"
  | "amount_asc"
  | "service_asc"
  | "category_asc"
  | "description_asc";

interface TransactionsViewProps {
  transactions: TransactionView[];
  categories: Category[];
  accounts: Account[];
  cards: CreditCard[];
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
}

const SORT_STORAGE_KEY = "finwise.transactions.sortBy.v1";
const VALID_SORTS: SortOption[] = [
  "date_desc",
  "date_asc",
  "amount_desc",
  "amount_asc",
  "service_asc",
  "category_asc",
  "description_asc",
];

function loadSavedSort(): SortOption {
  try {
    const saved = localStorage.getItem(SORT_STORAGE_KEY) as SortOption | null;
    if (saved && VALID_SORTS.includes(saved)) return saved;
  } catch {
    // ignore
  }
  return "date_desc";
}

export function TransactionsView({
  transactions,
  categories,
  accounts,
  cards,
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
}: TransactionsViewProps) {
  const [serviceFilter, setServiceFilter] = useState<string>("");
  const [paymentFilter, setPaymentFilter] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [cardFilter, setCardFilter] = useState<string>("");
  const [installmentFilter, setInstallmentFilter] = useState<string>("");
  const [minValStr, setMinValStr] = useState<string>("");
  const [maxValStr, setMaxValStr] = useState<string>("");
  const [sortBy, setSortBy] = useState<SortOption>(() => loadSavedSort());
  const [showAdvanced, setShowAdvanced] = useState<boolean>(true);

  useEffect(() => {
    try {
      localStorage.setItem(SORT_STORAGE_KEY, sortBy);
    } catch {
      // ignore
    }
  }, [sortBy]);

  const displayedTransactions = useMemo(() => {
    const minCents = minValStr.trim() ? parseBRLToCents(minValStr) : null;
    const maxCents = maxValStr.trim() ? parseBRLToCents(maxValStr) : null;

    const filtered = transactions.filter((tx) => {
      const brand = resolveBrand(tx.service_icon, tx.description);
      if (serviceFilter === "__with_brand__" && !brand) return false;
      if (serviceFilter === "__no_brand__" && brand) return false;
      if (
        serviceFilter &&
        serviceFilter !== "__with_brand__" &&
        serviceFilter !== "__no_brand__" &&
        brand?.id !== serviceFilter
      ) {
        return false;
      }

      if (paymentFilter && (tx.payment_method ?? "") !== paymentFilter) {
        return false;
      }

      if (statusFilter && tx.status !== statusFilter) {
        return false;
      }

      if (cardFilter && tx.card_id !== cardFilter) {
        return false;
      }

      if (installmentFilter === "only" && !(tx.installment_total && tx.installment_total > 1)) {
        return false;
      }
      if (installmentFilter === "single" && tx.installment_total && tx.installment_total > 1) {
        return false;
      }

      if (minCents !== null && tx.amount_cents < minCents) return false;
      if (maxCents !== null && tx.amount_cents > maxCents) return false;

      return true;
    });

    const sorted = [...filtered];
    sorted.sort((a, b) => {
      switch (sortBy) {
        case "date_asc":
          return a.date.localeCompare(b.date);
        case "amount_desc":
          return b.amount_cents - a.amount_cents;
        case "amount_asc":
          return a.amount_cents - b.amount_cents;
        case "service_asc": {
          const ba = resolveBrand(a.service_icon, a.description)?.label ?? "zzz";
          const bb = resolveBrand(b.service_icon, b.description)?.label ?? "zzz";
          return ba.localeCompare(bb, "pt-BR") || a.description.localeCompare(b.description, "pt-BR");
        }
        case "category_asc":
          return (
            a.category_name.localeCompare(b.category_name, "pt-BR") ||
            b.amount_cents - a.amount_cents
          );
        case "description_asc":
          return a.description.localeCompare(b.description, "pt-BR");
        case "date_desc":
        default:
          return b.date.localeCompare(a.date);
      }
    });

    return sorted;
  }, [
    transactions,
    serviceFilter,
    paymentFilter,
    statusFilter,
    cardFilter,
    installmentFilter,
    minValStr,
    maxValStr,
    sortBy,
  ]);

  const activeFilterCount = [
    typeFilter !== "all",
    Boolean(categoryFilter),
    Boolean(accountFilter),
    Boolean(cardFilter),
    Boolean(serviceFilter),
    Boolean(paymentFilter),
    Boolean(statusFilter),
    Boolean(installmentFilter),
    Boolean(minValStr.trim()),
    Boolean(maxValStr.trim()),
    Boolean(search.trim()),
  ].filter(Boolean).length;

  const clearAllFilters = () => {
    onTypeFilterChange("all");
    onCategoryFilterChange("");
    onAccountFilterChange("");
    onSearchChange("");
    setServiceFilter("");
    setPaymentFilter("");
    setStatusFilter("");
    setCardFilter("");
    setInstallmentFilter("");
    setMinValStr("");
    setMaxValStr("");
    setSortBy("date_desc");
  };

  const totalInPaid = displayedTransactions
    .filter((t) => t.tx_type === "income" && t.status === "paid")
    .reduce((acc, t) => acc + t.amount_cents, 0);
  const totalOutPaid = displayedTransactions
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
            Extrato completo de {MONTHS_PT[month - 1]} {year} · Clique em qualquer item para
            personalizar, ver detalhes e ajustar parcelas
          </p>
        </div>

        <div className="flex items-center gap-2">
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

      {/* Filters & Sorting Card */}
      <div className="fw-card flex flex-col gap-3 p-3.5">
        {/* Row 1: Search + Type Tabs + Sort + Toggle Advanced */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <div
              className="flex h-9 w-[250px] items-center gap-2 rounded-lg px-3"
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
                placeholder="Buscar descrição, nota, PIX, marca..."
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
                    className="rounded-md px-2.5 py-1 text-[11px] transition-colors cursor-pointer"
                    style={{
                      backgroundColor: active ? "var(--fw-bg-surface)" : "transparent",
                      border: active
                        ? "1px solid var(--fw-border-default)"
                        : "1px solid transparent",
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

          <div className="flex flex-wrap items-center gap-2">
            {/* Sort Selector */}
            <div className="flex items-center gap-1.5">
              <ArrowUpDown size={13} style={{ color: "var(--fw-text-muted)" }} />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="fw-input px-2.5 py-1.5 text-[12px]"
                title="Organizar lançamentos por"
              >
                <option value="date_desc">Organizar: Mais recentes</option>
                <option value="date_asc">Organizar: Mais antigos</option>
                <option value="amount_desc">Organizar: Maior valor</option>
                <option value="amount_asc">Organizar: Menor valor</option>
                <option value="service_asc">Organizar: Serviço / Marca (A–Z)</option>
                <option value="category_asc">Organizar: Categoria (A–Z)</option>
                <option value="description_asc">Organizar: Descrição (A–Z)</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              className="fw-btn-secondary flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] cursor-pointer"
            >
              <Filter size={12} />
              <span>Filtros{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}</span>
            </button>

            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer"
                style={{
                  backgroundColor: "var(--fw-status-expense-bg)",
                  color: "var(--fw-status-expense)",
                }}
              >
                <RotateCcw size={11} />
                <span>Limpar</span>
              </button>
            )}
          </div>
        </div>

        {/* Row 2: Rich Filters (Service, Category, Payment Seal, Account/Card, Status, Installments, Value Range) */}
        {showAdvanced && (
          <div
            className="flex flex-wrap items-center gap-2 pt-2.5"
            style={{ borderTop: "1px solid var(--fw-border-subtle)" }}
          >
            <select
              value={serviceFilter}
              onChange={(e) => setServiceFilter(e.target.value)}
              className="fw-input px-2.5 py-1.5 text-[11.5px]"
            >
              <option value="">Serviço / Marca: Todos</option>
              <option value="__with_brand__">Apenas com marca oficial</option>
              <option value="__no_brand__">Sem marca associada</option>
              {KNOWN_BRANDS.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.label}
                </option>
              ))}
            </select>

            <select
              value={categoryFilter}
              onChange={(e) => onCategoryFilterChange(e.target.value)}
              className="fw-input px-2.5 py-1.5 text-[11.5px]"
            >
              <option value="">Categoria: Todas</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            <select
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value)}
              className="fw-input px-2.5 py-1.5 text-[11.5px]"
            >
              <option value="">Selo / Método: Todos</option>
              {PAYMENT_METHODS.map((pm) => (
                <option key={pm.id} value={pm.id}>
                  {pm.label}
                </option>
              ))}
            </select>

            <select
              value={accountFilter}
              onChange={(e) => onAccountFilterChange(e.target.value)}
              className="fw-input px-2.5 py-1.5 text-[11.5px]"
            >
              <option value="">Conta: Todas</option>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>

            {cards.length > 0 && (
              <select
                value={cardFilter}
                onChange={(e) => setCardFilter(e.target.value)}
                className="fw-input px-2.5 py-1.5 text-[11.5px]"
              >
                <option value="">Cartão: Todos</option>
                {cards.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nickname}
                    {c.last4 ? ` •• ${c.last4}` : ""}
                  </option>
                ))}
              </select>
            )}

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="fw-input px-2.5 py-1.5 text-[11.5px]"
            >
              <option value="">Status: Todos</option>
              <option value="paid">Pago / Recebido</option>
              <option value="pending">Pendente</option>
            </select>

            <select
              value={installmentFilter}
              onChange={(e) => setInstallmentFilter(e.target.value)}
              className="fw-input px-2.5 py-1.5 text-[11.5px]"
            >
              <option value="">Parcelas: Todas</option>
              <option value="only">Somente parcelados</option>
              <option value="single">Somente à vista</option>
            </select>

            <div className="flex items-center gap-1">
              <input
                type="text"
                inputMode="decimal"
                value={minValStr}
                onChange={(e) => setMinValStr(e.target.value)}
                placeholder="Mín. R$"
                className="fw-input font-mono-num w-[82px] px-2 py-1.5 text-[11.5px]"
              />
              <span className="text-[10px]" style={{ color: "var(--fw-text-muted)" }}>
                até
              </span>
              <input
                type="text"
                inputMode="decimal"
                value={maxValStr}
                onChange={(e) => setMaxValStr(e.target.value)}
                placeholder="Máx. R$"
                className="fw-input font-mono-num w-[82px] px-2 py-1.5 text-[11.5px]"
              />
            </div>
          </div>
        )}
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
            {displayedTransactions.length} registros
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
        <div className="min-w-[820px]">
          <div
            className="mb-2 grid grid-cols-12 gap-3 px-4 pb-2 text-[10px] font-semibold tracking-wider"
            style={{
              color: "var(--fw-text-muted)",
              borderBottom: "1px solid var(--fw-border-subtle)",
            }}
          >
            <div className="col-span-4">DESCRIÇÃO, SELO, NOTA & DATA</div>
            <div className="col-span-2">CATEGORIA</div>
            <div className="col-span-2">CONTA / CARTÃO</div>
            <div className="col-span-1">STATUS</div>
            <div className="col-span-3 text-right">VALOR (PARCELA / TOTAL) & AÇÕES</div>
          </div>

          {displayedTransactions.length === 0 ? (
            <div
              className="py-14 text-center text-[13px]"
              style={{ color: "var(--fw-text-muted)" }}
            >
              Nenhum lançamento encontrado com os filtros selecionados.
            </div>
          ) : (
            <div className="flex flex-col gap-1.5">
              {displayedTransactions.map((tx) => {
                const isPaid = tx.status === "paid";
                const isInst = Boolean(tx.installment_total && tx.installment_total > 1);
                const realTotal =
                  tx.installment_group_total_cents ??
                  (isInst && tx.installment_total
                    ? tx.amount_cents * tx.installment_total
                    : null);

                return (
                  <div
                    key={tx.id}
                    onClick={() => onEdit(tx)}
                    className="grid grid-cols-12 items-center gap-3 rounded-lg px-4 py-2.5 transition-colors hover:brightness-105 cursor-pointer"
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
                        <div className="flex flex-wrap items-center gap-1.5 text-[13px] font-semibold">
                          <span className="truncate">{tx.description}</span>
                          {isInst ? (
                            <span
                              className="font-mono-num shrink-0 rounded px-1.5 py-0.5 text-[10px]"
                              style={{
                                backgroundColor: "var(--fw-status-info-bg)",
                                color: "var(--fw-status-info)",
                              }}
                            >
                              {tx.installment_number}/{tx.installment_total}
                            </span>
                          ) : null}
                          <PaymentMethodBadge method={tx.payment_method} compact />
                        </div>
                        <div
                          className="font-mono-num mt-0.5 flex items-center gap-1.5 truncate text-[11px]"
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

                    <div className="col-span-1" onClick={(e) => e.stopPropagation()}>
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

                    <div
                      className="col-span-3 flex items-center justify-end gap-1.5"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="mr-1 text-right">
                        <div
                          className="font-mono-num text-[13px] font-bold"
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
                        </div>
                        {isInst && realTotal !== null && (
                          <div
                            className="font-mono-num text-[10px]"
                            style={{ color: "var(--fw-text-muted)" }}
                          >
                            Total real: {formatBRL(realTotal)}
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => onEdit(tx)}
                        title="Personalizar lançamento e parcelas"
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
