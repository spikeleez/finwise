import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Plus, Lock, Check, Trash2, CreditCard as CardIcon } from "lucide-react";
import type { Account, CardInvoiceView, TransactionView } from "../types";
import { BrandBadge } from "../components/BrandIcon";
import { PaymentMethodBadge } from "../components/PaymentMethodBadge";
import { formatBRL, formatDateShort, MONTHS_PT, parseBRLToCents } from "../lib/format";

interface CardsViewProps {
  cards: CardInvoiceView[];
  accounts: Account[];
  year: number;
  month: number;
  onCreateCard: (params: {
    nickname: string;
    last4?: string | null;
    limitCents: number;
    closingDay: number;
    dueDay: number;
    color?: string;
  }) => Promise<void>;
  onDeleteCard: (id: string) => Promise<void>;
  onPayInvoice: (cardId: string, accountId: string | null) => Promise<void>;
  onOpenNewTxForCard: (cardId: string) => void;
  onEditTx?: (tx: TransactionView) => void;
}

const CARD_THEMES = [
  { label: "Roxo", hex: "#7C3AED", grad: "linear-gradient(135deg, #4C1D95 0%, #1E1B4B 100%)" },
  { label: "Obsidian", hex: "#1E293B", grad: "linear-gradient(135deg, #272E3F 0%, #0F172A 100%)" },
  { label: "Emerald", hex: "#059669", grad: "linear-gradient(135deg, #065F46 0%, #062C20 100%)" },
  { label: "Indigo", hex: "#4F46E5", grad: "linear-gradient(135deg, #3730A3 0%, #1E1B4B 100%)" },
  { label: "Rose", hex: "#BE123C", grad: "linear-gradient(135deg, #881337 0%, #331019 100%)" },
];

export function CardsView({
  cards,
  accounts,
  year,
  month,
  onCreateCard,
  onDeleteCard,
  onPayInvoice,
  onOpenNewTxForCard,
  onEditTx,
}: CardsViewProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [payAccountId, setPayAccountId] = useState<string>("");

  const [nickname, setNickname] = useState("");
  const [last4, setLast4] = useState("");
  const [limitStr, setLimitStr] = useState("5.000,00");
  const [closingDay, setClosingDay] = useState(5);
  const [dueDay, setDueDay] = useState(15);
  const [color, setColor] = useState(CARD_THEMES[0].hex);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const activeCard =
    cards.find((c) => c.card.id === selectedId) ?? cards[0] ?? null;

  const totalMonthInvoices = cards.reduce((s, c) => s + c.current_invoice_cents, 0);
  const totalFuture = cards.reduce(
    (s, c) => s + c.future_projections.reduce((fs, fp) => fs + fp.total_cents, 0),
    0
  );
  const totalAvailable = cards.reduce((s, c) => s + c.available_limit_cents, 0);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!nickname.trim()) {
      setFormError("Informe um apelido para o cartão.");
      return;
    }
    setSaving(true);
    try {
      const digitsOnly = last4.replace(/\D/g, "").slice(-4);
      await onCreateCard({
        nickname: nickname.trim(),
        last4: digitsOnly || null,
        limitCents: parseBRLToCents(limitStr),
        closingDay: Math.max(1, Math.min(31, Number(closingDay) || 5)),
        dueDay: Math.max(1, Math.min(31, Number(dueDay) || 15)),
        color,
      });
      setNickname("");
      setLast4("");
      setLimitStr("5.000,00");
      setShowAdd(false);
    } catch (err) {
      setFormError(String(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight leading-tight">
            Cartões & Faturas
          </h1>
          <p className="text-[12px]" style={{ color: "var(--fw-text-secondary)" }}>
            Identifique seus cartões por apelido e últimos 4 dígitos — sem armazenar dados sensíveis
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setFormError(null);
            setShowAdd((v) => !v);
          }}
          className="fw-btn-primary flex items-center gap-1.5 px-4 py-2 text-[12px] cursor-pointer"
        >
          <Plus size={15} />
          <span>{showAdd ? "Fechar Formulário" : "Adicionar Cartão"}</span>
        </button>
      </div>

      {/* Add Card Form (Animated) */}
      <AnimatePresence>
        {showAdd && (
          <motion.form
            initial={{ opacity: 0, y: -10, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.99 }}
            transition={{ duration: 0.18 }}
            onSubmit={handleAdd}
            className="fw-card flex flex-col gap-4 p-5"
            style={{ borderColor: "var(--fw-accent-primary)" }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-[14px] font-bold">Novo Cartão (Cadastro Simplificado)</div>
              <span
                className="font-mono-num inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold"
                style={{
                  backgroundColor: "var(--fw-status-income-bg)",
                  color: "var(--fw-status-income)",
                }}
              >
                <Lock size={12} /> Sem número completo · Sem validade · Sem CVV
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-5">
              <div className="md:col-span-2">
                <label
                  className="mb-1 block text-[11px] font-semibold"
                  style={{ color: "var(--fw-text-secondary)" }}
                >
                  Apelido do Cartão
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  placeholder="Ex: Nubank Principal, Inter Viagens"
                  className="fw-input w-full px-3 py-2 text-[13px]"
                />
              </div>

              <div>
                <label
                  className="mb-1 block text-[11px] font-semibold"
                  style={{ color: "var(--fw-text-secondary)" }}
                >
                  Últimos 4 dígitos
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  value={last4}
                  onChange={(e) => setLast4(e.target.value.replace(/\D/g, "").slice(0, 4))}
                  placeholder="4821"
                  className="fw-input font-mono-num w-full px-3 py-2 text-[13px]"
                />
              </div>

              <div>
                <label
                  className="mb-1 block text-[11px] font-semibold"
                  style={{ color: "var(--fw-text-secondary)" }}
                >
                  Limite Total (R$)
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={limitStr}
                  onChange={(e) => setLimitStr(e.target.value)}
                  className="fw-input font-mono-num w-full px-3 py-2 text-[13px]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label
                    className="mb-1 block text-[11px] font-semibold"
                    style={{ color: "var(--fw-text-secondary)" }}
                  >
                    Fecha dia
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={31}
                    value={closingDay}
                    onChange={(e) => setClosingDay(Number(e.target.value) || 5)}
                    className="fw-input font-mono-num w-full px-2 py-2 text-[13px]"
                  />
                </div>
                <div>
                  <label
                    className="mb-1 block text-[11px] font-semibold"
                    style={{ color: "var(--fw-text-secondary)" }}
                  >
                    Vence dia
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={31}
                    value={dueDay}
                    onChange={(e) => setDueDay(Number(e.target.value) || 15)}
                    className="fw-input font-mono-num w-full px-2 py-2 text-[13px]"
                  />
                </div>
              </div>
            </div>

            {formError && (
              <div
                className="rounded-lg px-3 py-2 text-[12px] font-medium"
                style={{
                  backgroundColor: "var(--fw-status-expense-bg)",
                  color: "var(--fw-status-expense)",
                }}
              >
                {formError}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="text-[11px]" style={{ color: "var(--fw-text-muted)" }}>
                  Cor do cartão:
                </span>
                {CARD_THEMES.map((ct) => (
                  <button
                    key={ct.hex}
                    type="button"
                    onClick={() => setColor(ct.hex)}
                    className="h-6 w-6 rounded-full cursor-pointer transition-transform hover:scale-110"
                    style={{
                      background: ct.grad,
                      outline: color === ct.hex ? "2px solid var(--fw-accent-primary)" : "none",
                      outlineOffset: 2,
                    }}
                    title={ct.label}
                  />
                ))}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  className="fw-btn-secondary px-3.5 py-1.5 text-[12px] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="fw-btn-primary px-4 py-1.5 text-[12px] cursor-pointer disabled:opacity-60"
                >
                  {saving ? "Salvando..." : "Salvar Cartão"}
                </button>
              </div>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {/* Main Split */}
      {cards.length === 0 ? (
        <div className="fw-card flex flex-col items-center justify-center gap-3 py-16 text-center">
          <CardIcon size={36} style={{ color: "var(--fw-text-muted)" }} />
          <div className="text-[15px] font-bold">Nenhum cartão cadastrado neste perfil</div>
          <p className="max-w-md text-[12px]" style={{ color: "var(--fw-text-secondary)" }}>
            Cadastre seus cartões apenas com um apelido e os últimos 4 dígitos para controlar faturas mensais e compras parceladas com total segurança.
          </p>
          <button
            type="button"
            onClick={() => setShowAdd(true)}
            className="fw-btn-primary mt-1 px-4 py-2 text-[12px] cursor-pointer"
          >
            + Cadastrar Primeiro Cartão
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left Column: Cards Deck + Summary */}
          <div className="flex flex-col gap-3.5 lg:col-span-4">
            {cards.map((cv) => {
              const isSelected = activeCard?.card.id === cv.card.id;
              const pct =
                cv.card.limit_cents > 0
                  ? Math.min(100, (cv.total_unpaid_cents / cv.card.limit_cents) * 100)
                  : 0;
              const themeMatch =
                CARD_THEMES.find((t) => t.hex === cv.card.color) ?? CARD_THEMES[0];
              return (
                <motion.div
                  key={cv.card.id}
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.99 }}
                  onClick={() => {
                    setSelectedId(cv.card.id);
                    setConfirmDeleteId(null);
                  }}
                  className="flex flex-col gap-4 rounded-2xl p-5 text-white cursor-pointer"
                  style={{
                    background: themeMatch.grad,
                    border: isSelected
                      ? "2px solid var(--fw-accent-primary)"
                      : "1px solid rgba(255,255,255,0.14)",
                  }}
                >
                  <div className="flex items-center justify-between">
                    <div className="text-[15px] font-bold">{cv.card.nickname}</div>
                    <div className="h-5 w-7 rounded bg-amber-300/85" />
                  </div>

                  <div className="font-mono-num text-[14px] tracking-wider text-slate-200">
                    {cv.card.last4 ? `Final  •••• ${cv.card.last4}` : "Cartão sem final informado"}
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <div className="font-mono-num flex items-center justify-between text-[11px]">
                      <span className="font-bold">Usado: {formatBRL(cv.total_unpaid_cents)}</span>
                      <span className="text-slate-300">Lim: {formatBRL(cv.card.limit_cents)}</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/20">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{ duration: 0.4 }}
                        className="h-full rounded-full bg-emerald-400"
                      />
                    </div>
                  </div>
                </motion.div>
              );
            })}

            {/* Consolidated Summary */}
            <div className="fw-card flex flex-col gap-2.5 p-4">
              <div
                className="text-[10px] font-semibold tracking-wider"
                style={{ color: "var(--fw-text-muted)" }}
              >
                RESUMO DOS CARTÕES
              </div>
              <div className="flex items-center justify-between text-[12px]">
                <span style={{ color: "var(--fw-text-secondary)" }}>
                  Faturas de {MONTHS_PT[month - 1]}
                </span>
                <span
                  className="font-mono-num font-bold"
                  style={{ color: "var(--fw-status-expense)" }}
                >
                  {formatBRL(totalMonthInvoices)}
                </span>
              </div>
              <div className="flex items-center justify-between text-[12px]">
                <span style={{ color: "var(--fw-text-secondary)" }}>
                  Parcelas Futuras (3 meses)
                </span>
                <span
                  className="font-mono-num font-bold"
                  style={{ color: "var(--fw-status-warning)" }}
                >
                  {formatBRL(totalFuture)}
                </span>
              </div>
              <div className="flex items-center justify-between text-[12px]">
                <span style={{ color: "var(--fw-text-secondary)" }}>Limite Disponível Total</span>
                <span
                  className="font-mono-num font-bold"
                  style={{ color: "var(--fw-status-income)" }}
                >
                  {formatBRL(totalAvailable)}
                </span>
              </div>
            </div>
          </div>

          {/* Right Column: Active Card Invoice & Items */}
          {activeCard && (
            <div className="flex flex-col gap-4 lg:col-span-8">
              <div className="fw-card flex flex-col gap-4 p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="text-[16px] font-bold">
                        Fatura {MONTHS_PT[month - 1]} {year} — {activeCard.card.nickname}
                        {activeCard.card.last4 ? ` •• ${activeCard.card.last4}` : ""}
                      </h2>
                      <span
                        className="rounded-full px-2.5 py-0.5 text-[10px] font-semibold"
                        style={{
                          backgroundColor:
                            activeCard.invoice_status === "paid"
                              ? "var(--fw-status-income-bg)"
                              : activeCard.invoice_status === "closed"
                              ? "var(--fw-status-warning-bg)"
                              : "var(--fw-status-info-bg)",
                          color:
                            activeCard.invoice_status === "paid"
                              ? "var(--fw-status-income)"
                              : activeCard.invoice_status === "closed"
                              ? "var(--fw-status-warning)"
                              : "var(--fw-status-info)",
                        }}
                      >
                        {activeCard.invoice_status === "paid"
                          ? "Paga"
                          : activeCard.invoice_status === "closed"
                          ? `Fechada · Vence dia ${activeCard.card.due_day}`
                          : `Aberta · Fecha dia ${activeCard.card.closing_day}`}
                      </span>
                    </div>
                    <p className="mt-1 text-[12px]" style={{ color: "var(--fw-text-secondary)" }}>
                      Fechamento dia {activeCard.card.closing_day} · Vencimento dia{" "}
                      {activeCard.card.due_day} · Disponível:{" "}
                      <strong className="font-mono-num">
                        {formatBRL(activeCard.available_limit_cents)}
                      </strong>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenNewTxForCard(activeCard.card.id)}
                      className="fw-btn-secondary flex items-center gap-1.5 px-3 py-1.5 text-[12px] cursor-pointer"
                    >
                      <Plus size={14} />
                      <span>Lançar neste Cartão</span>
                    </button>

                    {activeCard.invoice_status !== "paid" &&
                      activeCard.current_invoice_cents > 0 && (
                        <div className="flex items-center gap-1.5">
                          {accounts.length > 1 && (
                            <select
                              value={payAccountId || accounts[0]?.id || ""}
                              onChange={(e) => setPayAccountId(e.target.value)}
                              className="fw-input px-2 py-1.5 text-[11px]"
                              title="Conta que pagará a fatura"
                            >
                              {accounts.map((a) => (
                                <option key={a.id} value={a.id}>
                                  {a.name}
                                </option>
                              ))}
                            </select>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              onPayInvoice(
                                activeCard.card.id,
                                payAccountId || accounts[0]?.id || null
                              )
                            }
                            className="fw-btn-primary flex items-center gap-1.5 px-3.5 py-1.5 text-[12px] cursor-pointer"
                          >
                            <Check size={14} />
                            <span>Pagar Fatura</span>
                          </button>
                        </div>
                      )}

                    {confirmDeleteId === activeCard.card.id ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={async () => {
                            await onDeleteCard(activeCard.card.id);
                            setConfirmDeleteId(null);
                            setSelectedId(null);
                          }}
                          className="rounded-lg px-3 py-1.5 text-[11px] font-semibold cursor-pointer"
                          style={{
                            backgroundColor: "var(--fw-status-expense-bg)",
                            border: "1px solid var(--fw-status-expense)",
                            color: "var(--fw-status-expense)",
                          }}
                        >
                          Confirmar exclusão
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="fw-btn-secondary px-2 py-1.5 text-[11px] cursor-pointer"
                        >
                          Cancelar
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(activeCard.card.id)}
                        title="Remover cartão"
                        className="fw-btn-secondary p-2 cursor-pointer"
                        style={{ color: "var(--fw-status-expense)" }}
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>

                {/* Current + Next 3 Months Projections */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div
                    className="rounded-xl p-3.5"
                    style={{
                      backgroundColor: "var(--fw-status-expense-bg)",
                      border: "1px solid var(--fw-status-expense)",
                    }}
                  >
                    <div
                      className="text-[10px] font-semibold tracking-wider"
                      style={{ color: "var(--fw-status-expense)" }}
                    >
                      FATURA ATUAL
                    </div>
                    <div className="font-mono-num mt-1 text-[18px] font-bold">
                      {formatBRL(activeCard.current_invoice_cents)}
                    </div>
                    <div className="text-[11px]" style={{ color: "var(--fw-text-secondary)" }}>
                      {activeCard.items.length}{" "}
                      {activeCard.items.length === 1 ? "lançamento" : "lançamentos"}
                    </div>
                  </div>

                  {activeCard.future_projections.map((fp) => (
                    <div
                      key={`${fp.year}-${fp.month}`}
                      className="rounded-xl p-3.5"
                      style={{
                        backgroundColor: "var(--fw-bg-elevated)",
                        border: "1px solid var(--fw-border-subtle)",
                      }}
                    >
                      <div
                        className="text-[10px] font-semibold tracking-wider"
                        style={{ color: "var(--fw-text-muted)" }}
                      >
                        {fp.label.toUpperCase()}
                      </div>
                      <div className="font-mono-num mt-1 text-[17px] font-bold">
                        {formatBRL(fp.total_cents)}
                      </div>
                      <div className="text-[11px]" style={{ color: "var(--fw-text-secondary)" }}>
                        {fp.item_count} {fp.item_count === 1 ? "lançamento" : "lançamentos"}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Invoice Line Items */}
              <div className="fw-card flex flex-col gap-2.5 p-5">
                <h3 className="text-[14px] font-semibold">
                  Detalhamento da Fatura — {MONTHS_PT[month - 1]} {year}
                </h3>
                {activeCard.items.length === 0 ? (
                  <div
                    className="py-10 text-center text-[12px]"
                    style={{ color: "var(--fw-text-muted)" }}
                  >
                    Nenhum lançamento neste cartão em {MONTHS_PT[month - 1]} {year}.
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    {activeCard.items.map((it) => {
                      const isInst = Boolean(it.installment_total && it.installment_total > 1);
                      const realTotal =
                        it.installment_group_total_cents ??
                        (isInst && it.installment_total
                          ? it.amount_cents * it.installment_total
                          : null);
                      return (
                        <div
                          key={it.id}
                          onClick={() => onEditTx?.(it)}
                          className="flex items-center justify-between gap-3 rounded-lg px-4 py-2.5 transition-colors hover:brightness-105 cursor-pointer"
                          style={{ backgroundColor: "var(--fw-bg-elevated)" }}
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <BrandBadge
                              serviceIcon={it.service_icon}
                              description={it.description}
                              fallbackColor={it.category_color}
                              size={30}
                            />
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5 text-[13px] font-semibold">
                                <span className="truncate">{it.description}</span>
                                <PaymentMethodBadge method={it.payment_method} compact />
                              </div>
                              <div
                                className="font-mono-num truncate text-[10px]"
                                style={{ color: "var(--fw-text-muted)" }}
                              >
                                {formatDateShort(it.date)}
                                {it.notes ? ` · ${it.notes}` : ""}
                              </div>
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-2.5">
                            <span
                              className="rounded-full px-2.5 py-0.5 text-[10px] font-medium"
                              style={{
                                backgroundColor: "var(--fw-bg-surface)",
                                color: "var(--fw-text-secondary)",
                              }}
                            >
                              {it.category_name}
                            </span>
                            <span
                              className="font-mono-num rounded-full px-2.5 py-0.5 text-[10px] font-medium"
                              style={{
                                backgroundColor: isInst
                                  ? "var(--fw-status-info-bg)"
                                  : "var(--fw-bg-surface)",
                                color: isInst
                                  ? "var(--fw-status-info)"
                                  : "var(--fw-text-muted)",
                              }}
                            >
                              {isInst
                                ? `Parcela ${it.installment_number}/${it.installment_total}`
                                : it.is_recurring
                                ? "Recorrente"
                                : "À vista"}
                            </span>
                            <div className="min-w-[100px] text-right">
                              <div className="font-mono-num text-[13px] font-bold">
                                {formatBRL(it.amount_cents)}
                              </div>
                              {isInst && realTotal !== null && (
                                <div
                                  className="font-mono-num text-[9.5px]"
                                  style={{ color: "var(--fw-text-muted)" }}
                                >
                                  Total real: {formatBRL(realTotal)}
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
            </div>
          )}
        </div>
      )}
    </div>
  );
}
