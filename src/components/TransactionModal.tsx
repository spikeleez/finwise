import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X, ArrowDownLeft, ArrowUpRight, ArrowLeftRight, StickyNote } from "lucide-react";
import type {
  Account,
  Category,
  CreditCard,
  TransactionInput,
  TransactionView,
} from "../types";
import { parseBRLToCents, todayISO } from "../lib/format";
import { BrandBadge, detectBrandId, KNOWN_BRANDS } from "./BrandIcon";

interface TransactionModalProps {
  open: boolean;
  editingTx: TransactionView | null;
  defaultCardId?: string | null;
  onClose: () => void;
  accounts: Account[];
  cards: CreditCard[];
  categories: Category[];
  onSubmit: (input: TransactionInput, editId?: string) => Promise<void>;
}

export function TransactionModal({
  open,
  editingTx,
  defaultCardId,
  onClose,
  accounts,
  cards,
  categories,
  onSubmit,
}: TransactionModalProps) {
  const [txType, setTxType] = useState<"expense" | "income" | "transfer">("expense");
  const [amountStr, setAmountStr] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(todayISO());
  const [categoryId, setCategoryId] = useState("");
  const [paymentSource, setPaymentSource] = useState("");
  const [targetAccountId, setTargetAccountId] = useState("");
  const [status, setStatus] = useState<"paid" | "pending">("paid");
  const [isInstallment, setIsInstallment] = useState(false);
  const [installments, setInstallments] = useState(2);
  const [isRecurring, setIsRecurring] = useState(false);
  const [notes, setNotes] = useState("");
  const [serviceIcon, setServiceIcon] = useState<string>("auto");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filteredCats = categories.filter((c) =>
    txType === "income" ? c.kind === "income" : c.kind === "expense"
  );

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingTx) {
      setTxType(
        editingTx.tx_type === "income" || editingTx.tx_type === "transfer"
          ? editingTx.tx_type
          : "expense"
      );
      setAmountStr((editingTx.amount_cents / 100).toFixed(2).replace(".", ","));
      setDescription(editingTx.description);
      setDate(editingTx.date);
      setCategoryId(editingTx.category_id ?? "");
      if (editingTx.card_id) {
        setPaymentSource(`card:${editingTx.card_id}`);
      } else if (editingTx.account_id) {
        setPaymentSource(`acc:${editingTx.account_id}`);
      } else if (accounts[0]) {
        setPaymentSource(`acc:${accounts[0].id}`);
      }
      setTargetAccountId(editingTx.target_account_id ?? accounts[1]?.id ?? "");
      setStatus(editingTx.status === "pending" ? "pending" : "paid");
      setIsInstallment(false);
      setIsRecurring(editingTx.is_recurring);
      setNotes(editingTx.notes ?? "");
      setServiceIcon(editingTx.service_icon ?? "auto");
    } else {
      setTxType("expense");
      setAmountStr("");
      setDescription("");
      setDate(todayISO());
      setPaymentSource(
        defaultCardId
          ? `card:${defaultCardId}`
          : accounts[0]
          ? `acc:${accounts[0].id}`
          : ""
      );
      setTargetAccountId(accounts[1]?.id ?? accounts[0]?.id ?? "");
      setStatus(defaultCardId ? "pending" : "paid");
      setIsInstallment(false);
      setInstallments(2);
      setIsRecurring(false);
      setNotes("");
      setServiceIcon("auto");
    }
  }, [open, editingTx, defaultCardId, accounts]);

  useEffect(() => {
    if (!open) return;
    if (filteredCats.length > 0 && !filteredCats.some((c) => c.id === categoryId)) {
      setCategoryId(filteredCats[0].id);
    }
  }, [txType, open, categories, categoryId, filteredCats]);

  const isCardSource = paymentSource.startsWith("card:");
  const amountCents = parseBRLToCents(amountStr);
  const autoDetectedBrand = detectBrandId(description);
  const resolvedIcon =
    serviceIcon === "auto"
      ? autoDetectedBrand
      : serviceIcon === "none"
      ? null
      : serviceIcon;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (amountCents <= 0) {
      setError("Informe um valor maior que R$ 0,00.");
      return;
    }
    if (!description.trim()) {
      setError("Informe uma descrição.");
      return;
    }

    const accountId = paymentSource.startsWith("acc:")
      ? paymentSource.slice(4)
      : accounts[0]?.id ?? null;
    const cardId = txType === "expense" && isCardSource ? paymentSource.slice(5) : null;

    if (
      txType === "transfer" &&
      (!accountId || !targetAccountId || accountId === targetAccountId)
    ) {
      setError("Selecione duas contas diferentes para a transferência.");
      return;
    }

    setSaving(true);
    try {
      await onSubmit(
        {
          tx_type: txType,
          amount_cents: amountCents,
          description: description.trim(),
          date,
          category_id: txType === "transfer" ? null : categoryId || null,
          account_id: cardId ? null : accountId,
          target_account_id: txType === "transfer" ? targetAccountId : null,
          card_id: cardId,
          status,
          installments:
            !editingTx && txType === "expense" && isInstallment ? installments : 1,
          is_recurring: isRecurring,
          notes: notes.trim() || null,
          service_icon: resolvedIcon,
        },
        editingTx?.id
      );
      onClose();
    } catch (err) {
      setError(String(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: "rgba(0,0,0,0.65)", backdropFilter: "blur(5px)" }}
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ type: "spring", stiffness: 420, damping: 32 }}
            className="w-full max-w-[600px] max-h-[92vh] overflow-y-auto rounded-2xl p-6"
            style={{
              backgroundColor: "var(--fw-bg-surface)",
              border: "1px solid var(--fw-border-default)",
              boxShadow: "var(--fw-shadow-modal)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-[18px] font-bold">
                  {editingTx ? "Editar Lançamento" : "Novo Lançamento"}
                </h2>
                <p className="text-[12px]" style={{ color: "var(--fw-text-secondary)" }}>
                  Registre entradas, despesas no cartão ou conta e transferências
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1.5 cursor-pointer hover:opacity-80"
                style={{ color: "var(--fw-text-muted)" }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSave} className="flex flex-col gap-3.5">
              {/* Type Switch */}
              <div
                className="grid grid-cols-3 gap-1.5 rounded-lg p-1"
                style={{ backgroundColor: "var(--fw-bg-elevated)" }}
              >
                {(
                  [
                    {
                      id: "expense",
                      label: "Despesa",
                      icon: ArrowDownLeft,
                      fg: "var(--fw-status-expense)",
                      bg: "var(--fw-status-expense-bg)",
                    },
                    {
                      id: "income",
                      label: "Receita",
                      icon: ArrowUpRight,
                      fg: "var(--fw-status-income)",
                      bg: "var(--fw-status-income-bg)",
                    },
                    {
                      id: "transfer",
                      label: "Transferência",
                      icon: ArrowLeftRight,
                      fg: "var(--fw-status-info)",
                      bg: "var(--fw-status-info-bg)",
                    },
                  ] as const
                ).map((tab) => {
                  const Icon = tab.icon;
                  const active = txType === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setTxType(tab.id)}
                      className="flex items-center justify-center gap-1.5 rounded-md py-2 text-[13px] font-semibold transition-colors cursor-pointer"
                      style={{
                        backgroundColor: active ? tab.bg : "transparent",
                        border: active ? `1px solid ${tab.fg}` : "1px solid transparent",
                        color: active ? tab.fg : "var(--fw-text-secondary)",
                      }}
                    >
                      <Icon size={15} />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Prominent Amount Box */}
              <div
                className="rounded-xl px-4 py-3"
                style={{
                  backgroundColor: "var(--fw-bg-elevated)",
                  border: "1px solid var(--fw-border-default)",
                }}
              >
                <label
                  className="block text-[10px] font-semibold tracking-wider"
                  style={{ color: "var(--fw-text-muted)" }}
                >
                  VALOR DO LANÇAMENTO
                </label>
                <div className="mt-1 flex items-center gap-2">
                  <span
                    className="font-mono-num text-[22px] font-bold"
                    style={{ color: "var(--fw-text-secondary)" }}
                  >
                    R$
                  </span>
                  <input
                    type="text"
                    inputMode="decimal"
                    autoFocus
                    value={amountStr}
                    onChange={(e) => setAmountStr(e.target.value)}
                    placeholder="0,00"
                    className="font-mono-num w-full bg-transparent text-[28px] font-bold outline-none"
                    style={{
                      color:
                        txType === "income"
                          ? "var(--fw-status-income)"
                          : txType === "expense"
                          ? "var(--fw-status-expense)"
                          : "var(--fw-status-info)",
                    }}
                  />
                </div>
              </div>

              {/* Description + Live Smart Brand Preview */}
              <div className="grid grid-cols-12 gap-3">
                <div className="col-span-8">
                  <label
                    className="mb-1 block text-[11px] font-semibold"
                    style={{ color: "var(--fw-text-secondary)" }}
                  >
                    Descrição (detecta marcas automaticamente)
                  </label>
                  <div className="flex items-center gap-2">
                    <BrandBadge
                      serviceIcon={resolvedIcon}
                      description={description}
                      fallbackColor={
                        txType === "income"
                          ? "#10B981"
                          : txType === "expense"
                          ? "#F43F5E"
                          : "#6366F1"
                      }
                      size={36}
                    />
                    <input
                      type="text"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Ex: Netflix, Claude Pro, Mercado Livre, Uber..."
                      className="fw-input w-full px-3 py-2 text-[13px]"
                    />
                  </div>
                </div>

                <div className="col-span-4">
                  <label
                    className="mb-1 block text-[11px] font-semibold"
                    style={{ color: "var(--fw-text-secondary)" }}
                  >
                    Ícone do Serviço
                  </label>
                  <select
                    value={serviceIcon}
                    onChange={(e) => setServiceIcon(e.target.value)}
                    className="fw-input w-full px-2.5 py-2 text-[12px]"
                  >
                    <option value="auto">
                      {autoDetectedBrand
                        ? `Auto (${
                            KNOWN_BRANDS.find((b) => b.id === autoDetectedBrand)?.label ?? ""
                          })`
                        : "Auto (Inteligente)"}
                    </option>
                    <option value="none">Nenhum ícone</option>
                    {KNOWN_BRANDS.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Category + Account/Card */}
              <div className="grid grid-cols-2 gap-3">
                {txType !== "transfer" ? (
                  <div>
                    <label
                      className="mb-1 block text-[11px] font-semibold"
                      style={{ color: "var(--fw-text-secondary)" }}
                    >
                      Categoria
                    </label>
                    <select
                      value={categoryId}
                      onChange={(e) => setCategoryId(e.target.value)}
                      className="fw-input w-full px-3 py-2 text-[13px]"
                    >
                      {filteredCats.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div>
                    <label
                      className="mb-1 block text-[11px] font-semibold"
                      style={{ color: "var(--fw-text-secondary)" }}
                    >
                      Conta de Destino
                    </label>
                    <select
                      value={targetAccountId}
                      onChange={(e) => setTargetAccountId(e.target.value)}
                      className="fw-input w-full px-3 py-2 text-[13px]"
                    >
                      {accounts.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label
                    className="mb-1 block text-[11px] font-semibold"
                    style={{ color: "var(--fw-text-secondary)" }}
                  >
                    {txType === "expense" ? "Conta ou Cartão" : "Conta"}
                  </label>
                  <select
                    value={paymentSource}
                    onChange={(e) => {
                      setPaymentSource(e.target.value);
                      if (!editingTx && e.target.value.startsWith("card:")) {
                        setStatus("pending");
                      }
                    }}
                    className="fw-input w-full px-3 py-2 text-[13px]"
                  >
                    <optgroup label="Contas">
                      {accounts.map((a) => (
                        <option key={a.id} value={`acc:${a.id}`}>
                          {a.name}
                        </option>
                      ))}
                    </optgroup>
                    {txType === "expense" && cards.length > 0 && (
                      <optgroup label="Cartões de Crédito">
                        {cards.map((c) => (
                          <option key={c.id} value={`card:${c.id}`}>
                            {c.nickname}
                            {c.last4 ? ` •• ${c.last4}` : ""}
                          </option>
                        ))}
                      </optgroup>
                    )}
                  </select>
                </div>
              </div>

              {/* Date + Status */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    className="mb-1 block text-[11px] font-semibold"
                    style={{ color: "var(--fw-text-secondary)" }}
                  >
                    Data
                  </label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="fw-input font-mono-num w-full px-3 py-2 text-[13px]"
                  />
                </div>
                <div>
                  <label
                    className="mb-1 block text-[11px] font-semibold"
                    style={{ color: "var(--fw-text-secondary)" }}
                  >
                    Status do Pagamento
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as "paid" | "pending")}
                    className="fw-input w-full px-3 py-2 text-[13px]"
                  >
                    <option value="paid">Pago / Recebido (entra no saldo agora)</option>
                    <option value="pending">Pendente (aguardando pagamento)</option>
                  </select>
                </div>
              </div>

              {/* Notes field (searchable!) */}
              <div>
                <label
                  className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold"
                  style={{ color: "var(--fw-text-secondary)" }}
                >
                  <StickyNote size={12} />
                  <span>Nota / Observação (opcional — incluída na busca)</span>
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ex: Dividido com amigos, reembolso empresa, pedido #482..."
                  className="fw-input w-full px-3 py-2 text-[13px]"
                />
              </div>

              {/* Installments + Recurring Toggles */}
              {txType === "expense" && (
                <div className="grid grid-cols-2 gap-3">
                  {!editingTx && (
                    <div
                      className="flex items-center justify-between rounded-lg px-3 py-2.5"
                      style={{
                        backgroundColor: "var(--fw-bg-elevated)",
                        border: "1px solid var(--fw-border-subtle)",
                      }}
                    >
                      <div>
                        <div className="text-[12px] font-semibold">Parcelar compra</div>
                        <div className="text-[10px]" style={{ color: "var(--fw-text-muted)" }}>
                          {isInstallment
                            ? `${installments}x parcelas mensais`
                            : "Divide automaticamente nos meses"}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {isInstallment && (
                          <input
                            type="number"
                            min={2}
                            max={36}
                            value={installments}
                            onChange={(e) =>
                              setInstallments(Math.max(2, Number(e.target.value) || 2))
                            }
                            className="fw-input font-mono-num w-14 px-2 py-1 text-center text-[12px]"
                          />
                        )}
                        <input
                          type="checkbox"
                          checked={isInstallment}
                          onChange={(e) => setIsInstallment(e.target.checked)}
                          className="h-4 w-4 accent-emerald-500 cursor-pointer"
                        />
                      </div>
                    </div>
                  )}

                  <div
                    className={`flex items-center justify-between rounded-lg px-3 py-2.5 ${
                      editingTx ? "col-span-2" : ""
                    }`}
                    style={{
                      backgroundColor: "var(--fw-bg-elevated)",
                      border: "1px solid var(--fw-border-subtle)",
                    }}
                  >
                    <div>
                      <div className="text-[12px] font-semibold">Gasto recorrente</div>
                      <div className="text-[10px]" style={{ color: "var(--fw-text-muted)" }}>
                        Assinatura ou conta mensal fixa
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={isRecurring}
                      onChange={(e) => setIsRecurring(e.target.checked)}
                      className="h-4 w-4 accent-emerald-500 cursor-pointer"
                    />
                  </div>
                </div>
              )}

              {error && (
                <div
                  className="rounded-lg px-3 py-2 text-[12px] font-medium"
                  style={{
                    backgroundColor: "var(--fw-status-expense-bg)",
                    color: "var(--fw-status-expense)",
                  }}
                >
                  {error}
                </div>
              )}

              <div className="mt-1 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={onClose}
                  className="fw-btn-secondary px-4 py-2 text-[13px] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="fw-btn-primary px-5 py-2 text-[13px] cursor-pointer disabled:opacity-60"
                >
                  {saving
                    ? "Salvando..."
                    : editingTx
                    ? "Salvar Alterações"
                    : "Salvar Lançamento"}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
