import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  X,
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  StickyNote,
  Layers,
  Star,
  Calendar,
  Info,
} from "lucide-react";
import type {
  Account,
  Category,
  CreditCard,
  PaymentPreferences,
  TransactionInput,
  TransactionView,
} from "../types";
import {
  formatBRL,
  formatDateShort,
  MONTHS_PT,
  parseBRLToCents,
  todayISO,
} from "../lib/format";
import { BrandBadge, detectBrandId, KNOWN_BRANDS } from "./BrandIcon";
import {
  PAYMENT_METHODS,
  PaymentMethodBadge,
  PaymentMethodIcon,
} from "./PaymentMethodBadge";

interface TransactionModalProps {
  open: boolean;
  editingTx: TransactionView | null;
  defaultCardId?: string | null;
  paymentPreferences: PaymentPreferences;
  onSaveDefaultPayment?: (prefs: {
    defaultPaymentMethod: string | null;
    defaultAccountId: string | null;
    defaultCardId: string | null;
  }) => Promise<void>;
  onClose: () => void;
  accounts: Account[];
  cards: CreditCard[];
  categories: Category[];
  onSubmit: (input: TransactionInput, editId?: string) => Promise<void>;
}

function addMonthsLabel(dateIso: string, addMonths: number): string {
  const parts = dateIso.split("-").map(Number);
  if (parts.length < 2 || Number.isNaN(parts[0]) || Number.isNaN(parts[1])) {
    return "";
  }
  const total = parts[0] * 12 + (parts[1] - 1) + addMonths;
  const y = Math.floor(total / 12);
  const m = ((total % 12) + 12) % 12;
  return `${MONTHS_PT[m].slice(0, 3)}/${y}`;
}

export function TransactionModal({
  open,
  editingTx,
  defaultCardId,
  paymentPreferences,
  onSaveDefaultPayment,
  onClose,
  accounts,
  cards,
  categories,
  onSubmit,
}: TransactionModalProps) {
  const [txType, setTxType] = useState<"expense" | "income" | "transfer">("expense");
  const [amountStr, setAmountStr] = useState("");
  const [amountMode, setAmountMode] = useState<"total" | "installment">("total");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(todayISO());
  const [categoryId, setCategoryId] = useState("");
  const [paymentSource, setPaymentSource] = useState("");
  const [targetAccountId, setTargetAccountId] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<string>("pix");
  const [status, setStatus] = useState<"paid" | "pending">("paid");
  const [isInstallment, setIsInstallment] = useState(false);
  const [installments, setInstallments] = useState(2);
  const [updateAllInstallments, setUpdateAllInstallments] = useState(false);
  const [isRecurring, setIsRecurring] = useState(false);
  const [notes, setNotes] = useState("");
  const [serviceIcon, setServiceIcon] = useState<string>("auto");
  const [saving, setSaving] = useState(false);
  const [savingDefault, setSavingDefault] = useState(false);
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
      const hasInst = Boolean(editingTx.installment_total && editingTx.installment_total > 1);
      setIsInstallment(hasInst);
      setInstallments(editingTx.installment_total && editingTx.installment_total > 1 ? editingTx.installment_total : 2);
      setUpdateAllInstallments(false);
      // When editing a single installment by default, show that installment's amount
      setAmountMode(hasInst ? "installment" : "total");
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
      setPaymentMethod(
        editingTx.payment_method ??
          (editingTx.card_id ? "credit" : editingTx.tx_type === "transfer" ? "transfer" : "")
      );
      setStatus(editingTx.status === "pending" ? "pending" : "paid");
      setIsRecurring(editingTx.is_recurring);
      setNotes(editingTx.notes ?? "");
      setServiceIcon(editingTx.service_icon ?? "auto");
    } else {
      setTxType("expense");
      setAmountStr("");
      setAmountMode("total");
      setDescription("");
      setDate(todayISO());

      // Respect explicit card first, then user's saved default payment preferences
      const prefCard =
        defaultCardId ??
        (paymentPreferences.default_card_id &&
        cards.some((c) => c.id === paymentPreferences.default_card_id)
          ? paymentPreferences.default_card_id
          : null);
      const prefAcc =
        paymentPreferences.default_account_id &&
        accounts.some((a) => a.id === paymentPreferences.default_account_id)
          ? paymentPreferences.default_account_id
          : accounts[0]?.id ?? null;

      if (defaultCardId) {
        setPaymentSource(`card:${defaultCardId}`);
        setPaymentMethod("credit");
        setStatus("pending");
      } else if (
        paymentPreferences.default_payment_method === "credit" &&
        prefCard
      ) {
        setPaymentSource(`card:${prefCard}`);
        setPaymentMethod("credit");
        setStatus("pending");
      } else {
        setPaymentSource(prefAcc ? `acc:${prefAcc}` : "");
        setPaymentMethod(paymentPreferences.default_payment_method ?? "pix");
        setStatus("paid");
      }

      setTargetAccountId(accounts[1]?.id ?? accounts[0]?.id ?? "");
      setIsInstallment(false);
      setInstallments(2);
      setUpdateAllInstallments(false);
      setIsRecurring(false);
      setNotes("");
      setServiceIcon("auto");
    }
  }, [open, editingTx, defaultCardId, accounts, cards, paymentPreferences]);

  useEffect(() => {
    if (!open) return;
    if (filteredCats.length > 0 && !filteredCats.some((c) => c.id === categoryId)) {
      setCategoryId(filteredCats[0].id);
    }
  }, [txType, open, categories, categoryId, filteredCats]);

  const isCardSource = paymentSource.startsWith("card:");
  const rawCents = parseBRLToCents(amountStr);
  const effectiveInstallments =
    txType === "expense" && isInstallment ? Math.max(2, Math.min(48, installments)) : 1;

  // Real total value vs per-installment value
  const totalPurchaseCents =
    effectiveInstallments > 1
      ? amountMode === "installment"
        ? rawCents * effectiveInstallments
        : rawCents
      : rawCents;

  const perInstallmentCents =
    effectiveInstallments > 1
      ? amountMode === "installment"
        ? rawCents
        : Math.round(rawCents / effectiveInstallments)
      : rawCents;

  const oldTotalInstallments =
    editingTx?.installment_total && editingTx.installment_total > 1
      ? editingTx.installment_total
      : 1;
  const installmentCountChanged =
    Boolean(editingTx) && effectiveInstallments !== oldTotalInstallments;

  const willRebuildGroup =
    Boolean(editingTx) &&
    (installmentCountChanged || (updateAllInstallments && oldTotalInstallments > 1));

  const autoDetectedBrand = detectBrandId(description);
  const resolvedIcon =
    serviceIcon === "auto"
      ? autoDetectedBrand
      : serviceIcon === "none"
      ? null
      : serviceIcon;

  const isCurrentMethodDefault =
    paymentMethod !== "" && paymentPreferences.default_payment_method === paymentMethod;

  const handleSetAsDefault = async () => {
    if (!onSaveDefaultPayment) return;
    setSavingDefault(true);
    try {
      await onSaveDefaultPayment({
        defaultPaymentMethod: paymentMethod || null,
        defaultAccountId: paymentSource.startsWith("acc:")
          ? paymentSource.slice(4)
          : paymentPreferences.default_account_id,
        defaultCardId: paymentSource.startsWith("card:")
          ? paymentSource.slice(5)
          : paymentMethod === "credit"
          ? paymentPreferences.default_card_id
          : null,
      });
    } finally {
      setSavingDefault(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (rawCents <= 0) {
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

    // Amount sent to backend:
    // - Creating (single or installment): always send totalPurchaseCents (backend divides by installments)
    // - Editing with group rebuild (changing installment count or updating all installments): send totalPurchaseCents
    // - Editing only this single installment (no count change, updateAllInstallments=false): send perInstallmentCents
    const amountToSend = !editingTx
      ? totalPurchaseCents
      : willRebuildGroup
      ? totalPurchaseCents
      : perInstallmentCents;

    setSaving(true);
    try {
      await onSubmit(
        {
          tx_type: txType,
          amount_cents: amountToSend,
          description: description.trim(),
          date,
          category_id: txType === "transfer" ? null : categoryId || null,
          account_id: cardId ? null : accountId,
          target_account_id: txType === "transfer" ? targetAccountId : null,
          card_id: cardId,
          status,
          installments: txType === "expense" ? effectiveInstallments : 1,
          is_recurring: isRecurring,
          notes: notes.trim() || null,
          service_icon: resolvedIcon,
          payment_method: paymentMethod || null,
          update_all_installments: willRebuildGroup,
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
            className="w-full max-w-[650px] max-h-[92vh] overflow-y-auto rounded-2xl p-6"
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
                  {editingTx ? "Personalizar & Detalhes do Lançamento" : "Novo Lançamento"}
                </h2>
                <p className="text-[12px]" style={{ color: "var(--fw-text-secondary)" }}>
                  {editingTx
                    ? "Veja informações completas, edite parcelas, selo de pagamento e notas"
                    : "Registre entradas, despesas parceladas, selos (PIX, Crédito...) e marcas"}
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

            {/* Rich Info Summary Banner when editing/personalizing */}
            {editingTx && (
              <div
                className="mb-4 rounded-xl p-3.5"
                style={{
                  backgroundColor: "var(--fw-bg-elevated)",
                  border: "1px solid var(--fw-border-subtle)",
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <BrandBadge
                      serviceIcon={editingTx.service_icon}
                      description={editingTx.description}
                      fallbackColor={editingTx.category_color}
                      size={36}
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5 text-[13px] font-bold">
                        <span>{editingTx.description}</span>
                        <PaymentMethodBadge method={editingTx.payment_method} compact />
                      </div>
                      <div
                        className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px]"
                        style={{ color: "var(--fw-text-muted)" }}
                      >
                        <span className="inline-flex items-center gap-1">
                          <Calendar size={11} /> {formatDateShort(editingTx.date)}
                        </span>
                        <span>· {editingTx.account_name}</span>
                        {editingTx.created_at && (
                          <span>· Criado em {editingTx.created_at.slice(0, 10)}</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {editingTx.installment_total && editingTx.installment_total > 1 && (
                    <div className="text-right">
                      <div
                        className="text-[10px] font-semibold tracking-wider uppercase"
                        style={{ color: "var(--fw-text-muted)" }}
                      >
                        Compra Parcelada ({editingTx.installment_number}/
                        {editingTx.installment_total})
                      </div>
                      <div className="font-mono-num text-[13px] font-bold">
                        Total real:{" "}
                        <span style={{ color: "var(--fw-status-expense)" }}>
                          {formatBRL(
                            editingTx.installment_group_total_cents ??
                              editingTx.amount_cents * editingTx.installment_total
                          )}
                        </span>
                      </div>
                      <div className="text-[10px]" style={{ color: "var(--fw-text-secondary)" }}>
                        {editingTx.installment_group_paid_count ?? 0} paga(s) ·{" "}
                        {Math.max(
                          0,
                          editingTx.installment_total -
                            (editingTx.installment_group_paid_count ?? 0)
                        )}{" "}
                        restante(s)
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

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

              {/* Prominent Amount Box + Total vs Installment Mode Toggle */}
              <div
                className="rounded-xl px-4 py-3"
                style={{
                  backgroundColor: "var(--fw-bg-elevated)",
                  border: "1px solid var(--fw-border-default)",
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label
                    className="block text-[10px] font-semibold tracking-wider"
                    style={{ color: "var(--fw-text-muted)" }}
                  >
                    {effectiveInstallments > 1
                      ? amountMode === "total"
                        ? "VALOR TOTAL REAL DA COMPRA"
                        : "VALOR DE CADA PARCELA"
                      : "VALOR DO LANÇAMENTO"}
                  </label>

                  {txType === "expense" && isInstallment && (
                    <div
                      className="flex items-center gap-1 rounded-md p-0.5 text-[10px]"
                      style={{ backgroundColor: "var(--fw-bg-surface)" }}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          if (amountMode === "installment" && rawCents > 0) {
                            setAmountStr(
                              ((rawCents * effectiveInstallments) / 100)
                                .toFixed(2)
                                .replace(".", ",")
                            );
                          }
                          setAmountMode("total");
                        }}
                        className="rounded px-2 py-0.5 font-semibold cursor-pointer"
                        style={{
                          backgroundColor:
                            amountMode === "total"
                              ? "var(--fw-accent-primary-soft)"
                              : "transparent",
                          color:
                            amountMode === "total"
                              ? "var(--fw-accent-primary)"
                              : "var(--fw-text-muted)",
                        }}
                      >
                        Valor total
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (amountMode === "total" && rawCents > 0) {
                            setAmountStr(
                              (Math.round(rawCents / effectiveInstallments) / 100)
                                .toFixed(2)
                                .replace(".", ",")
                            );
                          }
                          setAmountMode("installment");
                        }}
                        className="rounded px-2 py-0.5 font-semibold cursor-pointer"
                        style={{
                          backgroundColor:
                            amountMode === "installment"
                              ? "var(--fw-accent-primary-soft)"
                              : "transparent",
                          color:
                            amountMode === "installment"
                              ? "var(--fw-accent-primary)"
                              : "var(--fw-text-muted)",
                        }}
                      >
                        Por parcela
                      </button>
                    </div>
                  )}
                </div>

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
                    autoFocus={!editingTx}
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

              {/* Payment Method Seals (PIX, Crédito, Débito, Dinheiro, Boleto, Transferência) */}
              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label
                    className="text-[11px] font-semibold"
                    style={{ color: "var(--fw-text-secondary)" }}
                  >
                    Forma / Selo de Pagamento
                  </label>
                  {onSaveDefaultPayment && paymentMethod && (
                    <button
                      type="button"
                      disabled={savingDefault || isCurrentMethodDefault}
                      onClick={handleSetAsDefault}
                      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold transition-opacity cursor-pointer disabled:opacity-70"
                      style={{
                        backgroundColor: isCurrentMethodDefault
                          ? "var(--fw-accent-primary-soft)"
                          : "var(--fw-bg-elevated)",
                        color: isCurrentMethodDefault
                          ? "var(--fw-accent-primary)"
                          : "var(--fw-text-muted)",
                      }}
                    >
                      <Star
                        size={10}
                        fill={isCurrentMethodDefault ? "currentColor" : "none"}
                      />
                      <span>
                        {isCurrentMethodDefault
                          ? "Método padrão ativo"
                          : savingDefault
                          ? "Salvando..."
                          : "Definir como padrão"}
                      </span>
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {PAYMENT_METHODS.map((pm) => {
                    const active = paymentMethod === pm.id;
                    return (
                      <button
                        key={pm.id}
                        type="button"
                        onClick={() => {
                          setPaymentMethod(active ? "" : pm.id);
                          if (!active && pm.id === "credit" && cards[0] && !isCardSource) {
                            setPaymentSource(`card:${cards[0].id}`);
                            if (!editingTx) setStatus("pending");
                          } else if (
                            !active &&
                            pm.id !== "credit" &&
                            isCardSource &&
                            accounts[0]
                          ) {
                            setPaymentSource(`acc:${accounts[0].id}`);
                          }
                        }}
                        className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold transition-all cursor-pointer"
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
                          size={12}
                          color={active ? pm.color : undefined}
                        />
                        <span>{pm.shortLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Description + Live Official Brand Preview */}
              <div className="grid grid-cols-12 gap-3">
                <div className="col-span-8">
                  <label
                    className="mb-1 block text-[11px] font-semibold"
                    style={{ color: "var(--fw-text-secondary)" }}
                  >
                    Descrição (detecta marcas oficiais automaticamente)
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
                      placeholder="Ex: Apple, Amazon, PlayStation, iFood, Netflix..."
                      className="fw-input w-full px-3 py-2 text-[13px]"
                    />
                  </div>
                </div>

                <div className="col-span-4">
                  <label
                    className="mb-1 block text-[11px] font-semibold"
                    style={{ color: "var(--fw-text-secondary)" }}
                  >
                    Serviço / Marca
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
                      if (e.target.value.startsWith("card:")) {
                        setPaymentMethod("credit");
                        if (!editingTx) setStatus("pending");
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

              {/* Enhanced Installment Panel (Available for BOTH Creating & Editing!) */}
              {txType === "expense" && (
                <div
                  className="rounded-xl p-3.5"
                  style={{
                    backgroundColor: "var(--fw-bg-elevated)",
                    border: isInstallment
                      ? "1px solid var(--fw-status-info)"
                      : "1px solid var(--fw-border-subtle)",
                  }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Layers
                        size={15}
                        style={{
                          color: isInstallment
                            ? "var(--fw-status-info)"
                            : "var(--fw-text-muted)",
                        }}
                      />
                      <div>
                        <div className="text-[12px] font-semibold">
                          {editingTx ? "Parcelamento desta compra" : "Parcelar compra"}
                        </div>
                        <div className="text-[10px]" style={{ color: "var(--fw-text-muted)" }}>
                          Veja o valor real total e o valor de cada parcela antes de salvar
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {isInstallment && (
                        <div className="flex items-center gap-1">
                          {[2, 3, 6, 10, 12].map((n) => (
                            <button
                              key={n}
                              type="button"
                              onClick={() => setInstallments(n)}
                              className="font-mono-num rounded px-2 py-0.5 text-[11px] font-semibold cursor-pointer"
                              style={{
                                backgroundColor:
                                  installments === n
                                    ? "var(--fw-status-info-bg)"
                                    : "var(--fw-bg-surface)",
                                color:
                                  installments === n
                                    ? "var(--fw-status-info)"
                                    : "var(--fw-text-secondary)",
                                border:
                                  installments === n
                                    ? "1px solid var(--fw-status-info)"
                                    : "1px solid var(--fw-border-subtle)",
                              }}
                            >
                              {n}x
                            </button>
                          ))}
                          <input
                            type="number"
                            min={2}
                            max={48}
                            value={installments}
                            onChange={(e) =>
                              setInstallments(
                                Math.max(2, Math.min(48, Number(e.target.value) || 2))
                              )
                            }
                            className="fw-input font-mono-num ml-1 w-14 px-2 py-0.5 text-center text-[12px]"
                          />
                        </div>
                      )}
                      <input
                        type="checkbox"
                        checked={isInstallment}
                        onChange={(e) => {
                          const next = e.target.checked;
                          setIsInstallment(next);
                          if (!next && amountMode === "installment" && rawCents > 0) {
                            setAmountMode("total");
                          }
                        }}
                        className="h-4 w-4 accent-emerald-500 cursor-pointer"
                      />
                    </div>
                  </div>

                  {/* Live Breakdown: Real Total vs Per-Installment Value */}
                  {isInstallment && (
                    <div className="mt-3 flex flex-col gap-2.5">
                      <div className="grid grid-cols-3 gap-2">
                        <div
                          className="rounded-lg px-3 py-2"
                          style={{
                            backgroundColor: "var(--fw-bg-surface)",
                            border: "1px solid var(--fw-border-subtle)",
                          }}
                        >
                          <div
                            className="text-[9.5px] font-semibold tracking-wider uppercase"
                            style={{ color: "var(--fw-text-muted)" }}
                          >
                            Valor Total Real
                          </div>
                          <div
                            className="font-mono-num mt-0.5 text-[15px] font-bold"
                            style={{ color: "var(--fw-status-expense)" }}
                          >
                            {formatBRL(totalPurchaseCents)}
                          </div>
                        </div>

                        <div
                          className="rounded-lg px-3 py-2"
                          style={{
                            backgroundColor: "var(--fw-bg-surface)",
                            border: "1px solid var(--fw-border-subtle)",
                          }}
                        >
                          <div
                            className="text-[9.5px] font-semibold tracking-wider uppercase"
                            style={{ color: "var(--fw-text-muted)" }}
                          >
                            Valor da Parcela ({effectiveInstallments}x)
                          </div>
                          <div
                            className="font-mono-num mt-0.5 text-[15px] font-bold"
                            style={{ color: "var(--fw-status-info)" }}
                          >
                            {formatBRL(perInstallmentCents)}
                          </div>
                        </div>

                        <div
                          className="rounded-lg px-3 py-2"
                          style={{
                            backgroundColor: "var(--fw-bg-surface)",
                            border: "1px solid var(--fw-border-subtle)",
                          }}
                        >
                          <div
                            className="text-[9.5px] font-semibold tracking-wider uppercase"
                            style={{ color: "var(--fw-text-muted)" }}
                          >
                            Período
                          </div>
                          <div className="font-mono-num mt-0.5 text-[12px] font-semibold">
                            {addMonthsLabel(date, 0)} →{" "}
                            {addMonthsLabel(date, effectiveInstallments - 1)}
                          </div>
                        </div>
                      </div>

                      {/* Scope choice when editing an existing installment group */}
                      {editingTx && oldTotalInstallments > 1 && !installmentCountChanged && (
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg px-3 py-2 text-[11px]"
                          style={{
                            backgroundColor: "var(--fw-bg-surface)",
                            border: "1px solid var(--fw-border-subtle)",
                          }}
                        >
                          <span className="flex items-center gap-1.5 font-medium" style={{ color: "var(--fw-text-secondary)" }}>
                            <Info size={12} /> Aplicar alterações em:
                          </span>
                          <div className="flex items-center gap-3">
                            <label className="flex items-center gap-1.5 cursor-pointer">
                              <input
                                type="radio"
                                name="inst-scope"
                                checked={!updateAllInstallments}
                                onChange={() => setUpdateAllInstallments(false)}
                                className="accent-emerald-500"
                              />
                              <span>Apenas parcela {editingTx.installment_number}/{editingTx.installment_total}</span>
                            </label>
                            <label className="flex items-center gap-1.5 cursor-pointer">
                              <input
                                type="radio"
                                name="inst-scope"
                                checked={updateAllInstallments}
                                onChange={() => setUpdateAllInstallments(true)}
                                className="accent-emerald-500"
                              />
                              <span>Todas as {editingTx.installment_total} parcelas</span>
                            </label>
                          </div>
                        </div>
                      )}

                      {installmentCountChanged && (
                        <div
                          className="rounded-lg px-3 py-2 text-[11px]"
                          style={{
                            backgroundColor: "var(--fw-status-info-bg)",
                            color: "var(--fw-status-info)",
                          }}
                        >
                          As parcelas serão recalculadas automaticamente para{" "}
                          <strong>
                            {effectiveInstallments}x de {formatBRL(perInstallmentCents)}
                          </strong>{" "}
                          (total real {formatBRL(totalPurchaseCents)}), preservando as parcelas já
                          pagas.
                        </div>
                      )}
                    </div>
                  )}

                  {editingTx && !isInstallment && oldTotalInstallments > 1 && (
                    <div
                      className="mt-2.5 rounded-lg px-3 py-2 text-[11px]"
                      style={{
                        backgroundColor: "var(--fw-status-warning-bg)",
                        color: "var(--fw-status-warning)",
                      }}
                    >
                      Ao desmarcar o parcelamento, o grupo de {oldTotalInstallments} parcelas será
                      unificado em 1 lançamento à vista de{" "}
                      <strong>{formatBRL(totalPurchaseCents)}</strong>.
                    </div>
                  )}
                </div>
              )}

              {/* Notes + Recurring */}
              <div className="grid grid-cols-12 items-end gap-3">
                <div className={txType === "expense" ? "col-span-8" : "col-span-12"}>
                  <label
                    className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold"
                    style={{ color: "var(--fw-text-secondary)" }}
                  >
                    <StickyNote size={12} />
                    <span>Nota / Observação (incluída na busca)</span>
                  </label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Ex: Comprado no PIX, dividido com amigos, pedido #482..."
                    className="fw-input w-full px-3 py-2 text-[13px]"
                  />
                </div>

                {txType === "expense" && (
                  <div
                    className="col-span-4 flex h-[38px] items-center justify-between rounded-lg px-3"
                    style={{
                      backgroundColor: "var(--fw-bg-elevated)",
                      border: "1px solid var(--fw-border-subtle)",
                    }}
                  >
                    <span className="text-[11px] font-semibold">Recorrente</span>
                    <input
                      type="checkbox"
                      checked={isRecurring}
                      onChange={(e) => setIsRecurring(e.target.checked)}
                      className="h-4 w-4 accent-emerald-500 cursor-pointer"
                    />
                  </div>
                )}
              </div>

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
