import { useEffect, useRef, useState } from "react";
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
  Repeat,
  Tag,
  CheckCircle2,
  Clock,
  ChevronDown,
  Check,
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

interface SelectOption {
  value: string;
  label: string;
  group?: string;
  dotColor?: string;
}

const SMOOTH_DRAWER_TRANSITION = {
  duration: 0.2,
  ease: [0.22, 1, 0.36, 1] as [number, number, number, number],
};

function CustomSelect({
  value,
  options,
  placeholder = "Selecione...",
  onChange,
}: {
  value: string;
  options: SelectOption[];
  placeholder?: string;
  onChange: (next: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const selected = options.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDocClick);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // Group options preserving order
  const groups: { name: string | null; items: SelectOption[] }[] = [];
  for (const opt of options) {
    const gName = opt.group ?? null;
    const last = groups[groups.length - 1];
    if (last && last.name === gName) {
      last.items.push(opt);
    } else {
      groups.push({ name: gName, items: [opt] });
    }
  }

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex h-[44px] w-full items-center justify-between gap-2.5 rounded-[11px] px-3.5 text-left text-[13px] font-medium transition-all cursor-pointer"
        style={{
          backgroundColor: "var(--fw-bg-elevated)",
          border: open
            ? "1px solid var(--fw-accent-primary)"
            : "1px solid var(--fw-border-default)",
          boxShadow: open ? "0 0 0 3px var(--fw-accent-ring)" : "none",
          color: selected ? "var(--fw-text-primary)" : "var(--fw-text-muted)",
        }}
      >
        <span className="flex min-w-0 items-center gap-2 truncate">
          {selected?.dotColor && (
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: selected.dotColor }}
            />
          )}
          <span className="truncate">{selected?.label ?? placeholder}</span>
        </span>
        <ChevronDown
          size={15}
          className="shrink-0 transition-transform duration-150"
          style={{
            color: "var(--fw-text-muted)",
            transform: open ? "rotate(180deg)" : "rotate(0deg)",
          }}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 2, scale: 0.98 }}
            transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
            className="absolute top-[48px] right-0 left-0 z-50 max-h-[220px] overflow-y-auto rounded-xl p-1.5 shadow-2xl"
            style={{
              backgroundColor: "var(--fw-bg-surface)",
              border: "1px solid var(--fw-border-default)",
              boxShadow: "var(--fw-shadow-modal)",
            }}
          >
            {groups.map((grp, gIdx) => (
              <div key={`${grp.name ?? "default"}-${gIdx}`} className={gIdx > 0 ? "mt-1.5" : ""}>
                {grp.name && (
                  <div
                    className="px-2.5 py-1 text-[10px] font-semibold tracking-wider uppercase"
                    style={{ color: "var(--fw-text-muted)" }}
                  >
                    {grp.name}
                  </div>
                )}
                {grp.items.map((opt) => {
                  const active = opt.value === value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        onChange(opt.value);
                        setOpen(false);
                      }}
                      className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-[12.5px] font-medium transition-colors hover:brightness-115 cursor-pointer"
                      style={{
                        backgroundColor: active
                          ? "var(--fw-accent-primary-soft)"
                          : "transparent",
                        color: active ? "var(--fw-accent-primary)" : "var(--fw-text-primary)",
                      }}
                    >
                      <span className="flex min-w-0 items-center gap-2 truncate">
                        {opt.dotColor && (
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: opt.dotColor }}
                          />
                        )}
                        <span className="truncate">{opt.label}</span>
                      </span>
                      {active && <Check size={13} className="shrink-0" />}
                    </button>
                  );
                })}
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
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

  // Optional progressive drawers (Data & Status are always visible by default!)
  const [showNotePanel, setShowNotePanel] = useState(false);
  const [showBrandPicker, setShowBrandPicker] = useState(false);

  const [saving, setSaving] = useState(false);
  const [savingDefault, setSavingDefault] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filteredCats = categories.filter((c) =>
    txType === "income" ? c.kind === "income" : c.kind === "expense"
  );

  useEffect(() => {
    if (!open) return;
    setError(null);
    setShowBrandPicker(false);

    if (editingTx) {
      setTxType(
        editingTx.tx_type === "income" || editingTx.tx_type === "transfer"
          ? editingTx.tx_type
          : "expense"
      );
      const hasInst = Boolean(editingTx.installment_total && editingTx.installment_total > 1);
      setIsInstallment(hasInst);
      setInstallments(
        editingTx.installment_total && editingTx.installment_total > 1
          ? editingTx.installment_total
          : 2
      );
      setUpdateAllInstallments(false);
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
      setShowNotePanel(Boolean(editingTx.notes));
    } else {
      setTxType("expense");
      setAmountStr("");
      setAmountMode("total");
      setDescription("");
      setDate(todayISO());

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
      } else if (paymentPreferences.default_payment_method === "credit" && prefCard) {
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
      setShowNotePanel(false);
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

  const accentColor =
    txType === "income"
      ? "var(--fw-status-income)"
      : txType === "expense"
      ? "var(--fw-status-expense)"
      : "var(--fw-status-info)";

  const categoryOptions: SelectOption[] = filteredCats.map((c) => ({
    value: c.id,
    label: c.name,
    dotColor: c.color,
  }));

  const targetAccountOptions: SelectOption[] = accounts.map((a) => ({
    value: a.id,
    label: a.name,
  }));

  const sourceOptions: SelectOption[] = [
    ...accounts.map((a) => ({
      value: `acc:${a.id}`,
      label: a.name,
      group: "Contas",
    })),
    ...(txType === "expense"
      ? cards.map((c) => ({
          value: `card:${c.id}`,
          label: `${c.nickname}${c.last4 ? ` •• ${c.last4}` : ""}`,
          group: "Cartões de Crédito",
          dotColor: c.color,
        }))
      : []),
  ];

  const brandOptions: SelectOption[] = [
    {
      value: "auto",
      label: autoDetectedBrand
        ? `Automático (${KNOWN_BRANDS.find((b) => b.id === autoDetectedBrand)?.label ?? ""})`
        : "Automático (Inteligente)",
    },
    { value: "none", label: "Sem ícone de marca" },
    ...KNOWN_BRANDS.map((b) => ({
      value: b.id,
      label: b.label,
      dotColor: b.bg,
    })),
  ];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="no-print fixed inset-0 z-50 flex items-center justify-center p-5"
          style={{
            backgroundColor: "rgba(0,0,0,0.66)",
            backdropFilter: "blur(8px)",
            WebkitBackdropFilter: "blur(8px)",
          }}
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="w-full max-w-[610px] max-h-[92vh] overflow-y-auto rounded-[20px] px-7 py-6"
            style={{
              backgroundColor: "var(--fw-bg-surface)",
              border: "1px solid var(--fw-border-default)",
              boxShadow: "var(--fw-shadow-modal)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header (Exact Figma Screen 14 Proportions) */}
            <div className="mb-5 flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2.5">
                  <h2 className="text-[19px] font-bold tracking-tight leading-tight">
                    {editingTx ? "Detalhes & Edição" : "Novo Lançamento"}
                  </h2>
                  {editingTx && <PaymentMethodBadge method={editingTx.payment_method} compact />}
                </div>
                <p className="mt-1 text-[12px]" style={{ color: "var(--fw-text-muted)" }}>
                  {editingTx
                    ? "Altere valor, marca, selo de pagamento ou parcelas"
                    : "Rápido, direto e expansível apenas quando precisar"}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full opacity-75 transition-all hover:opacity-100 cursor-pointer"
                style={{
                  backgroundColor: "var(--fw-bg-elevated)",
                  color: "var(--fw-text-secondary)",
                }}
              >
                <X size={16} />
              </button>
            </div>

            {/* Editing Info Strip */}
            {editingTx && (
              <div
                className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl px-4 py-2.5 text-[11.5px]"
                style={{
                  backgroundColor: "var(--fw-bg-elevated)",
                  border: "1px solid var(--fw-border-subtle)",
                }}
              >
                <div style={{ color: "var(--fw-text-secondary)" }}>
                  Criado em{" "}
                  <strong className="font-mono-num" style={{ color: "var(--fw-text-primary)" }}>
                    {editingTx.created_at?.slice(0, 10) || formatDateShort(editingTx.date)}
                  </strong>{" "}
                  · {editingTx.account_name}
                </div>
                {editingTx.installment_total && editingTx.installment_total > 1 && (
                  <div className="font-mono-num font-semibold">
                    Parcela {editingTx.installment_number}/{editingTx.installment_total} · Total real:{" "}
                    <span style={{ color: "var(--fw-status-expense)" }}>
                      {formatBRL(
                        editingTx.installment_group_total_cents ??
                          editingTx.amount_cents * editingTx.installment_total
                      )}
                    </span>
                  </div>
                )}
              </div>
            )}

            <form onSubmit={handleSave} className="flex flex-col gap-[18px]">
              {/* 1. Segmented Type Switch */}
              <div
                className="grid grid-cols-3 gap-1.5 rounded-xl p-1"
                style={{
                  backgroundColor: "var(--fw-bg-elevated)",
                  border: "1px solid var(--fw-border-subtle)",
                }}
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
                      className="flex items-center justify-center gap-1.5 rounded-[9px] py-2.5 text-[12.5px] font-semibold transition-all cursor-pointer"
                      style={{
                        backgroundColor: active ? tab.bg : "transparent",
                        color: active ? tab.fg : "var(--fw-text-secondary)",
                        border: active ? `1px solid ${tab.fg}` : "1px solid transparent",
                      }}
                    >
                      <Icon size={14} />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* 2. Hero Amount Card */}
              <div
                className="flex flex-col items-center rounded-2xl px-6 py-5"
                style={{
                  background:
                    "linear-gradient(145deg, var(--fw-bg-elevated) 0%, var(--fw-accent-primary-soft) 100%)",
                  border: "1px solid var(--fw-border-default)",
                }}
              >
                <span
                  className="mb-1.5 text-[10.5px] font-semibold tracking-wider uppercase"
                  style={{ color: "var(--fw-text-muted)" }}
                >
                  Valor do lançamento
                </span>
                <div className="inline-flex items-baseline justify-center gap-2.5">
                  <span
                    className="font-mono-num text-[24px] font-bold select-none"
                    style={{ color: "var(--fw-text-muted)" }}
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
                    size={Math.max(4, Math.min(12, (amountStr || "0,00").length + 1))}
                    className="font-mono-num max-w-[280px] bg-transparent text-left text-[40px] leading-none font-extrabold outline-none"
                    style={{ color: accentColor }}
                  />
                </div>

                {txType === "expense" && isInstallment && (
                  <div className="mt-3 flex items-center gap-2 text-[11px]">
                    <button
                      type="button"
                      onClick={() => {
                        if (amountMode === "installment" && rawCents > 0) {
                          setAmountStr(
                            ((rawCents * effectiveInstallments) / 100).toFixed(2).replace(".", ",")
                          );
                        }
                        setAmountMode("total");
                      }}
                      className="rounded-full px-3 py-1 font-semibold transition-colors cursor-pointer"
                      style={{
                        backgroundColor:
                          amountMode === "total"
                            ? "var(--fw-accent-primary-soft)"
                            : "var(--fw-bg-surface)",
                        color:
                          amountMode === "total"
                            ? "var(--fw-accent-primary)"
                            : "var(--fw-text-muted)",
                        border:
                          amountMode === "total"
                            ? "1px solid var(--fw-accent-primary)"
                            : "1px solid var(--fw-border-subtle)",
                      }}
                    >
                      Valor total da compra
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
                      className="rounded-full px-3 py-1 font-semibold transition-colors cursor-pointer"
                      style={{
                        backgroundColor:
                          amountMode === "installment"
                            ? "var(--fw-accent-primary-soft)"
                            : "var(--fw-bg-surface)",
                        color:
                          amountMode === "installment"
                            ? "var(--fw-accent-primary)"
                            : "var(--fw-text-muted)",
                        border:
                          amountMode === "installment"
                            ? "1px solid var(--fw-accent-primary)"
                            : "1px solid var(--fw-border-subtle)",
                      }}
                    >
                      Valor por parcela
                    </button>
                  </div>
                )}
              </div>

              {/* 3. Description + Integrated Clickable Brand Icon */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <label
                    className="text-[12px] font-semibold"
                    style={{ color: "var(--fw-text-secondary)" }}
                  >
                    Descrição
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowBrandPicker((v) => !v)}
                    className="text-[11px] font-medium transition-opacity hover:opacity-80 cursor-pointer"
                    style={{ color: "var(--fw-accent-primary)" }}
                  >
                    {showBrandPicker ? "Fechar seletor de marca" : "Clique no ícone para trocar a marca"}
                  </button>
                </div>
                <div
                  className="flex h-[52px] items-center gap-3 rounded-[12px] px-3 transition-all focus-within:ring-2"
                  style={{
                    backgroundColor: "var(--fw-bg-elevated)",
                    border: "1px solid var(--fw-border-default)",
                    ["--tw-ring-color" as string]: "var(--fw-accent-ring)",
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setShowBrandPicker((v) => !v)}
                    title="Clique para trocar ou escolher o ícone da marca manualmente"
                    className="shrink-0 rounded-[9px] transition-transform hover:scale-105 cursor-pointer"
                  >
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
                      size={34}
                    />
                  </button>
                  <input
                    type="text"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Ex: Netflix, iFood, Mercado, Salário..."
                    className="h-full min-w-0 flex-1 bg-transparent text-[14px] font-medium outline-none"
                    style={{ color: "var(--fw-text-primary)" }}
                  />
                </div>

                {/* Smooth Non-Spring Brand Picker Drawer */}
                <AnimatePresence initial={false}>
                  {showBrandPicker && (
                    <motion.div
                      key="brand-picker"
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={SMOOTH_DRAWER_TRANSITION}
                      className="overflow-hidden"
                    >
                      <div
                        className="mt-1 flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5"
                        style={{
                          backgroundColor: "var(--fw-bg-elevated)",
                          border: "1px solid var(--fw-border-subtle)",
                        }}
                      >
                        <span
                          className="flex shrink-0 items-center gap-1.5 text-[11.5px] font-semibold"
                          style={{ color: "var(--fw-text-secondary)" }}
                        >
                          <Tag size={12.5} /> Ícone da Marca
                        </span>
                        <div className="w-[240px]">
                          <CustomSelect
                            value={serviceIcon}
                            options={brandOptions}
                            onChange={(val) => {
                              setServiceIcon(val);
                              setShowBrandPicker(false);
                            }}
                          />
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* 4. Category + Account/Card (Custom Sleek Dropdowns) */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label
                    className="mb-1.5 block text-[12px] font-semibold"
                    style={{ color: "var(--fw-text-secondary)" }}
                  >
                    {txType !== "transfer" ? "Categoria" : "Conta de Destino"}
                  </label>
                  {txType !== "transfer" ? (
                    <CustomSelect
                      value={categoryId}
                      options={categoryOptions}
                      onChange={setCategoryId}
                    />
                  ) : (
                    <CustomSelect
                      value={targetAccountId}
                      options={targetAccountOptions}
                      onChange={setTargetAccountId}
                    />
                  )}
                </div>

                <div>
                  <label
                    className="mb-1.5 block text-[12px] font-semibold"
                    style={{ color: "var(--fw-text-secondary)" }}
                  >
                    {txType === "expense" ? "Conta ou Cartão" : "Conta"}
                  </label>
                  <CustomSelect
                    value={paymentSource}
                    options={sourceOptions}
                    onChange={(next) => {
                      setPaymentSource(next);
                      if (next.startsWith("card:")) {
                        setPaymentMethod("credit");
                        if (!editingTx) setStatus("pending");
                      }
                    }}
                  />
                </div>
              </div>

              {/* 5. Date & Status (Visible by Default!) */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label
                    className="mb-1.5 flex items-center gap-1.5 text-[12px] font-semibold"
                    style={{ color: "var(--fw-text-secondary)" }}
                  >
                    <Calendar size={12.5} style={{ color: "var(--fw-text-muted)" }} />
                    <span>Data</span>
                  </label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="fw-input font-mono-num h-[44px] w-full px-3.5 text-[13px] font-medium"
                  />
                </div>

                <div>
                  <label
                    className="mb-1.5 flex items-center gap-1.5 text-[12px] font-semibold"
                    style={{ color: "var(--fw-text-secondary)" }}
                  >
                    {status === "paid" ? (
                      <CheckCircle2 size={12.5} style={{ color: "var(--fw-status-income)" }} />
                    ) : (
                      <Clock size={12.5} style={{ color: "var(--fw-status-warning)" }} />
                    )}
                    <span>Status</span>
                  </label>
                  <div
                    className="grid h-[44px] grid-cols-2 gap-1 rounded-[11px] p-1"
                    style={{
                      backgroundColor: "var(--fw-bg-elevated)",
                      border: "1px solid var(--fw-border-default)",
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => setStatus("paid")}
                      className="flex items-center justify-center gap-1.5 rounded-[8px] text-[12px] font-semibold transition-all cursor-pointer"
                      style={{
                        backgroundColor:
                          status === "paid" ? "var(--fw-status-income-bg)" : "transparent",
                        color:
                          status === "paid"
                            ? "var(--fw-status-income)"
                            : "var(--fw-text-secondary)",
                        border:
                          status === "paid"
                            ? "1px solid var(--fw-status-income)"
                            : "1px solid transparent",
                      }}
                    >
                      <CheckCircle2 size={12.5} />
                      <span>Pago</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setStatus("pending")}
                      className="flex items-center justify-center gap-1.5 rounded-[8px] text-[12px] font-semibold transition-all cursor-pointer"
                      style={{
                        backgroundColor:
                          status === "pending" ? "var(--fw-status-warning-bg)" : "transparent",
                        color:
                          status === "pending"
                            ? "var(--fw-status-warning)"
                            : "var(--fw-text-secondary)",
                        border:
                          status === "pending"
                            ? "1px solid var(--fw-status-warning)"
                            : "1px solid transparent",
                      }}
                    >
                      <Clock size={12.5} />
                      <span>Pendente</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* 6. Payment Seals Row */}
              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span
                    className="text-[12px] font-semibold"
                    style={{ color: "var(--fw-text-secondary)" }}
                  >
                    Forma de Pagamento
                  </span>
                  {isCurrentMethodDefault ? (
                    <span
                      className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold"
                      style={{
                        backgroundColor: "var(--fw-accent-primary-soft)",
                        color: "var(--fw-accent-primary)",
                        border: "1px solid var(--fw-accent-primary)",
                      }}
                    >
                      <Star size={10} fill="currentColor" />
                      <span>Padrão ativo</span>
                    </span>
                  ) : (
                    onSaveDefaultPayment &&
                    paymentMethod && (
                      <button
                        type="button"
                        disabled={savingDefault}
                        onClick={handleSetAsDefault}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold hover:underline cursor-pointer"
                        style={{ color: "var(--fw-accent-primary)" }}
                      >
                        <Star size={10.5} />
                        <span>{savingDefault ? "Salvando..." : "Usar como padrão"}</span>
                      </button>
                    )
                  )}
                </div>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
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
                        className="inline-flex h-[36px] items-center justify-center gap-1.5 rounded-[10px] px-2 text-[11.5px] font-semibold transition-all cursor-pointer"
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
                          size={12.5}
                          color={active ? pm.color : undefined}
                        />
                        <span className="truncate">{pm.shortLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 7. Progressive Disclosure Optional Pills (Smooth non-glitching expand!) */}
              <div className="flex flex-col gap-2">
                <span className="text-[11px] font-medium" style={{ color: "var(--fw-text-muted)" }}>
                  Opções adicionais (clique para expandir)
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  {txType === "expense" && (
                    <button
                      type="button"
                      onClick={() => {
                        const next = !isInstallment;
                        setIsInstallment(next);
                        if (!next && amountMode === "installment") setAmountMode("total");
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11.5px] font-semibold transition-colors cursor-pointer"
                      style={{
                        backgroundColor: isInstallment
                          ? "var(--fw-status-info-bg)"
                          : "var(--fw-bg-elevated)",
                        color: isInstallment
                          ? "var(--fw-status-info)"
                          : "var(--fw-text-secondary)",
                        border: isInstallment
                          ? "1px solid var(--fw-status-info)"
                          : "1px solid var(--fw-border-subtle)",
                      }}
                    >
                      <Layers size={12.5} />
                      <span>
                        {isInstallment ? `Parcelado (${effectiveInstallments}x)` : "+ Parcelar"}
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setShowNotePanel((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11.5px] font-semibold transition-colors cursor-pointer"
                    style={{
                      backgroundColor:
                        showNotePanel || notes
                          ? "var(--fw-accent-primary-soft)"
                          : "var(--fw-bg-elevated)",
                      color:
                        showNotePanel || notes
                          ? "var(--fw-accent-primary)"
                          : "var(--fw-text-secondary)",
                      border:
                        showNotePanel || notes
                          ? "1px solid var(--fw-accent-primary)"
                          : "1px solid var(--fw-border-subtle)",
                    }}
                  >
                    <StickyNote size={12.5} />
                    <span>{notes ? "Nota ativa" : "+ Nota"}</span>
                  </button>

                  {txType === "expense" && (
                    <button
                      type="button"
                      onClick={() => setIsRecurring((v) => !v)}
                      className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11.5px] font-semibold transition-colors cursor-pointer"
                      style={{
                        backgroundColor: isRecurring
                          ? "var(--fw-accent-primary-soft)"
                          : "var(--fw-bg-elevated)",
                        color: isRecurring
                          ? "var(--fw-accent-primary)"
                          : "var(--fw-text-secondary)",
                        border: isRecurring
                          ? "1px solid var(--fw-accent-primary)"
                          : "1px solid var(--fw-border-subtle)",
                      }}
                    >
                      <Repeat size={12.5} />
                      <span>Recorrente</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Optional Installments Breakdown Drawer (Zero-Glitch Tween Wrapper) */}
              <AnimatePresence initial={false}>
                {txType === "expense" && isInstallment && (
                  <motion.div
                    key="installments-drawer"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={SMOOTH_DRAWER_TRANSITION}
                    className="overflow-hidden"
                  >
                    <div
                      className="flex flex-col gap-3 rounded-xl p-4"
                      style={{
                        backgroundColor: "var(--fw-bg-elevated)",
                        border: "1px solid var(--fw-status-info)",
                      }}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[12px] font-bold">Número de parcelas</span>
                        <div className="flex items-center gap-1.5">
                          {[2, 3, 6, 10, 12].map((n) => (
                            <button
                              key={n}
                              type="button"
                              onClick={() => setInstallments(n)}
                              className="font-mono-num rounded-lg px-2.5 py-1 text-[11.5px] font-semibold transition-colors cursor-pointer"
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
                            className="fw-input font-mono-num ml-1 h-7 w-14 px-2 text-center text-[12px]"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2.5">
                        <div
                          className="rounded-lg px-3 py-2"
                          style={{ backgroundColor: "var(--fw-bg-surface)" }}
                        >
                          <div
                            className="text-[10px] font-semibold"
                            style={{ color: "var(--fw-text-muted)" }}
                          >
                            TOTAL REAL
                          </div>
                          <div
                            className="font-mono-num mt-0.5 text-[14px] font-bold"
                            style={{ color: "var(--fw-status-expense)" }}
                          >
                            {formatBRL(totalPurchaseCents)}
                          </div>
                        </div>
                        <div
                          className="rounded-lg px-3 py-2"
                          style={{ backgroundColor: "var(--fw-bg-surface)" }}
                        >
                          <div
                            className="text-[10px] font-semibold"
                            style={{ color: "var(--fw-text-muted)" }}
                          >
                            PARCELA ({effectiveInstallments}x)
                          </div>
                          <div
                            className="font-mono-num mt-0.5 text-[14px] font-bold"
                            style={{ color: "var(--fw-status-info)" }}
                          >
                            {formatBRL(perInstallmentCents)}
                          </div>
                        </div>
                        <div
                          className="rounded-lg px-3 py-2"
                          style={{ backgroundColor: "var(--fw-bg-surface)" }}
                        >
                          <div
                            className="text-[10px] font-semibold"
                            style={{ color: "var(--fw-text-muted)" }}
                          >
                            PERÍODO
                          </div>
                          <div className="font-mono-num mt-0.5 text-[11.5px] font-semibold">
                            {addMonthsLabel(date, 0)} →{" "}
                            {addMonthsLabel(date, effectiveInstallments - 1)}
                          </div>
                        </div>
                      </div>

                      {editingTx && oldTotalInstallments > 1 && !installmentCountChanged && (
                        <div
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg px-3 py-2 text-[11.5px]"
                          style={{ backgroundColor: "var(--fw-bg-surface)" }}
                        >
                          <span
                            className="flex items-center gap-1"
                            style={{ color: "var(--fw-text-secondary)" }}
                          >
                            <Info size={12} /> Aplicar em:
                          </span>
                          <div className="flex items-center gap-3">
                            <label className="flex items-center gap-1.5 cursor-pointer">
                              <input
                                type="radio"
                                name="inst-scope"
                                checked={!updateAllInstallments}
                                onChange={() => setUpdateAllInstallments(false)}
                              />
                              <span>
                                Parcela {editingTx.installment_number}/{editingTx.installment_total}
                              </span>
                            </label>
                            <label className="flex items-center gap-1.5 cursor-pointer">
                              <input
                                type="radio"
                                name="inst-scope"
                                checked={updateAllInstallments}
                                onChange={() => setUpdateAllInstallments(true)}
                              />
                              <span>Todas as {editingTx.installment_total}</span>
                            </label>
                          </div>
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Optional Note Drawer (Zero-Glitch Tween Wrapper) */}
              <AnimatePresence initial={false}>
                {showNotePanel && (
                  <motion.div
                    key="note-drawer"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={SMOOTH_DRAWER_TRANSITION}
                    className="overflow-hidden"
                  >
                    <div className="pt-0.5">
                      <input
                        type="text"
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Nota ou observação (incluída na busca global)..."
                        className="fw-input h-[44px] w-full px-3.5 text-[13px]"
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {error && (
                <div
                  className="rounded-xl px-3.5 py-2.5 text-[12px] font-medium"
                  style={{
                    backgroundColor: "var(--fw-status-expense-bg)",
                    color: "var(--fw-status-expense)",
                  }}
                >
                  {error}
                </div>
              )}

              {/* Footer Buttons */}
              <div className="flex items-center justify-end gap-3 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="fw-btn-secondary h-[42px] rounded-[11px] px-5 text-[13px] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="fw-btn-primary h-[42px] rounded-[11px] px-6 text-[13px] cursor-pointer disabled:opacity-60"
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
