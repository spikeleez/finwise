import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Plus, Trash2, Edit3, Check, Tag, SlidersHorizontal, X } from "lucide-react";
import type { BudgetsAndGoalsView } from "../types";
import { BrandBadge } from "../components/BrandIcon";
import { formatBRL, MONTHS_PT, parseBRLToCents } from "../lib/format";

interface BudgetsViewProps {
  data: BudgetsAndGoalsView | null;
  year: number;
  month: number;
  onUpdateBudget: (categoryId: string, limitCents: number) => Promise<void>;
  onCreateCategory: (params: {
    name: string;
    kind: string;
    color: string;
    budgetLimitCents: number;
    isEssential: boolean;
  }) => Promise<void>;
  onCreateGoal: (name: string, targetCents: number, currentCents: number) => Promise<void>;
  onContributeGoal: (id: string, deltaCents: number) => Promise<void>;
  onDeleteGoal: (id: string) => Promise<void>;
}

const CAT_COLORS = ["#10B981", "#6366F1", "#F59E0B", "#8B5CF6", "#06B6D4", "#F43F5E", "#EC4899"];

export function BudgetsView({
  data,
  year,
  month,
  onUpdateBudget,
  onCreateCategory,
  onCreateGoal,
  onContributeGoal,
  onDeleteGoal,
}: BudgetsViewProps) {
  const [editingCat, setEditingCat] = useState<string | null>(null);
  const [editVal, setEditVal] = useState("");
  const [showGoalForm, setShowGoalForm] = useState(false);
  const [showCatForm, setShowCatForm] = useState(false);
  const [showPlanBuilder, setShowPlanBuilder] = useState(false);

  // Plan builder state (pick an area and set its monthly spending goal!)
  const [planCatId, setPlanCatId] = useState("");
  const [planLimitStr, setPlanLimitStr] = useState("");

  const [goalName, setGoalName] = useState("");
  const [goalTarget, setGoalTarget] = useState("");
  const [goalCurrent, setGoalCurrent] = useState("");
  const [customDepositId, setCustomDepositId] = useState<string | null>(null);
  const [customDepositMode, setCustomDepositMode] = useState<"deposit" | "withdraw">("deposit");
  const [customDepositVal, setCustomDepositVal] = useState("");

  const [catName, setCatName] = useState("");
  const [catLimit, setCatLimit] = useState("500,00");
  const [catColor, setCatColor] = useState(CAT_COLORS[0]);
  const [catEssential, setCatEssential] = useState(true);

  if (!data) {
    return (
      <div
        className="flex h-full items-center justify-center text-sm"
        style={{ color: "var(--fw-text-muted)" }}
      >
        Carregando orçamentos e metas...
      </div>
    );
  }

  // Only show areas the user explicitly configured a limit for!
  const activeBudgetAreas = data.categories.filter((c) => c.budget_limit_cents > 0);
  const unconfiguredAreas = data.categories.filter((c) => c.budget_limit_cents === 0);

  const totalPct =
    data.total_budget_cents > 0
      ? Math.round((data.total_spent_cents / data.total_budget_cents) * 100)
      : 0;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight leading-tight">
            Orçamentos, Metas & Assinaturas
          </h1>
          <p className="text-[12px]" style={{ color: "var(--fw-text-secondary)" }}>
            Monte seu próprio plano de gastos em {MONTHS_PT[month - 1]} {year} escolhendo quanto deseja investir em cada área
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setShowPlanBuilder((v) => !v);
              setShowCatForm(false);
              setShowGoalForm(false);
              if (unconfiguredAreas[0]) setPlanCatId(unconfiguredAreas[0].category_id);
              else if (data.categories[0]) setPlanCatId(data.categories[0].category_id);
            }}
            className="fw-btn-secondary flex items-center gap-1.5 px-3.5 py-2 text-[12px] cursor-pointer"
          >
            <SlidersHorizontal size={14} />
            <span>Definir Limite por Área</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setShowCatForm((v) => !v);
              setShowPlanBuilder(false);
              setShowGoalForm(false);
            }}
            className="fw-btn-secondary flex items-center gap-1.5 px-3.5 py-2 text-[12px] cursor-pointer"
          >
            <Tag size={14} />
            <span>Nova Área / Categoria</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setShowGoalForm((v) => !v);
              setShowPlanBuilder(false);
              setShowCatForm(false);
            }}
            className="fw-btn-primary flex items-center gap-1.5 px-4 py-2 text-[12px] cursor-pointer"
          >
            <Plus size={15} />
            <span>Nova Meta / Caixinha</span>
          </button>
        </div>
      </div>

      {/* Top Summary Strip */}
      <div className="fw-card grid grid-cols-2 gap-4 px-5 py-4 lg:grid-cols-4">
        <div>
          <div
            className="text-[10px] font-semibold tracking-wider"
            style={{ color: "var(--fw-text-muted)" }}
          >
            SEU TETO MENSAL PLANEJADO
          </div>
          <div className="font-mono-num mt-0.5 text-[16px] font-bold">
            {formatBRL(data.total_budget_cents)}
          </div>
        </div>
        <div>
          <div
            className="text-[10px] font-semibold tracking-wider"
            style={{ color: "var(--fw-text-muted)" }}
          >
            GASTO NO MÊS {data.total_budget_cents > 0 ? `(${totalPct}%)` : ""}
          </div>
          <div
            className="font-mono-num mt-0.5 text-[16px] font-bold"
            style={{ color: "var(--fw-status-warning)" }}
          >
            {formatBRL(data.total_spent_cents)}
          </div>
        </div>
        <div>
          <div
            className="text-[10px] font-semibold tracking-wider"
            style={{ color: "var(--fw-text-muted)" }}
          >
            FOLGA DO ORÇAMENTO
          </div>
          <div
            className="font-mono-num mt-0.5 text-[16px] font-bold"
            style={{
              color:
                data.total_budget_cents === 0
                  ? "var(--fw-text-secondary)"
                  : data.remaining_cents >= 0
                  ? "var(--fw-status-income)"
                  : "var(--fw-status-expense)",
            }}
          >
            {data.total_budget_cents === 0 ? "Defina seus limites" : formatBRL(data.remaining_cents)}
          </div>
        </div>
        <div>
          <div
            className="text-[10px] font-semibold tracking-wider"
            style={{ color: "var(--fw-text-muted)" }}
          >
            ASSINATURAS & FIXOS
          </div>
          <div
            className="font-mono-num mt-0.5 text-[15px] font-bold"
            style={{ color: "var(--fw-status-info)" }}
          >
            {formatBRL(data.recurring_monthly_cents)}/mês
          </div>
        </div>
      </div>

      {/* User-Built Budget Area Picker */}
      <AnimatePresence>
        {showPlanBuilder && (
          <motion.form
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            onSubmit={async (e) => {
              e.preventDefault();
              const cents = parseBRLToCents(planLimitStr);
              if (!planCatId || cents <= 0) return;
              await onUpdateBudget(planCatId, cents);
              setPlanLimitStr("");
              setShowPlanBuilder(false);
            }}
            className="fw-card grid grid-cols-1 items-end gap-3 p-4 md:grid-cols-4"
            style={{ borderColor: "var(--fw-accent-primary)" }}
          >
            <div className="md:col-span-2">
              <label
                className="mb-1 block text-[11px] font-semibold"
                style={{ color: "var(--fw-text-secondary)" }}
              >
                Escolha a Área / Categoria
              </label>
              <select
                value={planCatId}
                onChange={(e) => setPlanCatId(e.target.value)}
                className="fw-input w-full px-3 py-2 text-[13px]"
              >
                {data.categories.map((c) => (
                  <option key={c.category_id} value={c.category_id}>
                    {c.name}
                    {c.budget_limit_cents > 0
                      ? ` (atual: ${formatBRL(c.budget_limit_cents)})`
                      : ""}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                className="mb-1 block text-[11px] font-semibold"
                style={{ color: "var(--fw-text-secondary)" }}
              >
                Quanto quer gastar por mês (R$)
              </label>
              <input
                type="text"
                required
                autoFocus
                value={planLimitStr}
                onChange={(e) => setPlanLimitStr(e.target.value)}
                placeholder="Ex: 800,00"
                className="fw-input font-mono-num w-full px-3 py-2 text-[13px]"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                className="fw-btn-primary flex-1 py-2 text-[12px] cursor-pointer"
              >
                Salvar Limite
              </button>
              <button
                type="button"
                onClick={() => setShowPlanBuilder(false)}
                className="fw-btn-secondary px-3 py-2 text-[12px] cursor-pointer"
              >
                ✕
              </button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {/* New Category Form */}
      <AnimatePresence>
        {showCatForm && (
          <motion.form
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            onSubmit={async (e) => {
              e.preventDefault();
              if (!catName.trim()) return;
              await onCreateCategory({
                name: catName.trim(),
                kind: "expense",
                color: catColor,
                budgetLimitCents: parseBRLToCents(catLimit),
                isEssential: catEssential,
              });
              setCatName("");
              setShowCatForm(false);
            }}
            className="fw-card flex flex-col gap-3 p-4"
            style={{ borderColor: "var(--fw-accent-primary)" }}
          >
            <div className="grid grid-cols-1 items-end gap-3 md:grid-cols-4">
              <div>
                <label
                  className="mb-1 block text-[11px] font-semibold"
                  style={{ color: "var(--fw-text-secondary)" }}
                >
                  Nome da Nova Área
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  placeholder="Ex: Pets, Viagens, Jogos..."
                  className="fw-input w-full px-3 py-2 text-[13px]"
                />
              </div>
              <div>
                <label
                  className="mb-1 block text-[11px] font-semibold"
                  style={{ color: "var(--fw-text-secondary)" }}
                >
                  Meta de Gasto Mensal (R$)
                </label>
                <input
                  type="text"
                  value={catLimit}
                  onChange={(e) => setCatLimit(e.target.value)}
                  className="fw-input font-mono-num w-full px-3 py-2 text-[13px]"
                />
              </div>
              <div className="flex items-center gap-2 pb-2">
                <input
                  id="cat-ess"
                  type="checkbox"
                  checked={catEssential}
                  onChange={(e) => setCatEssential(e.target.checked)}
                  className="h-4 w-4 accent-emerald-500 cursor-pointer"
                />
                <label htmlFor="cat-ess" className="text-[12px] cursor-pointer">
                  Gasto Essencial (Regra 50%)
                </label>
              </div>
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="fw-btn-primary flex-1 py-2 text-[12px] cursor-pointer"
                >
                  Criar Área
                </button>
                <button
                  type="button"
                  onClick={() => setShowCatForm(false)}
                  className="fw-btn-secondary px-3 py-2 text-[12px] cursor-pointer"
                >
                  ✕
                </button>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[11px]" style={{ color: "var(--fw-text-muted)" }}>
                Cor:
              </span>
              {CAT_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCatColor(c)}
                  className="h-5 w-5 rounded-full cursor-pointer"
                  style={{
                    backgroundColor: c,
                    outline: catColor === c ? "2px solid var(--fw-text-primary)" : "none",
                    outlineOffset: 2,
                  }}
                />
              ))}
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {/* New Goal Form */}
      <AnimatePresence>
        {showGoalForm && (
          <motion.form
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            onSubmit={async (e) => {
              e.preventDefault();
              if (!goalName.trim()) return;
              await onCreateGoal(
                goalName.trim(),
                parseBRLToCents(goalTarget),
                parseBRLToCents(goalCurrent)
              );
              setGoalName("");
              setGoalTarget("");
              setGoalCurrent("");
              setShowGoalForm(false);
            }}
            className="fw-card grid grid-cols-1 items-end gap-3 p-4 md:grid-cols-4"
            style={{ borderColor: "var(--fw-accent-primary)" }}
          >
            <div>
              <label
                className="mb-1 block text-[11px] font-semibold"
                style={{ color: "var(--fw-text-secondary)" }}
              >
                Nome da Meta / Caixinha
              </label>
              <input
                type="text"
                required
                autoFocus
                value={goalName}
                onChange={(e) => setGoalName(e.target.value)}
                placeholder="Ex: Reserva de Emergência"
                className="fw-input w-full px-3 py-2 text-[13px]"
              />
            </div>
            <div>
              <label
                className="mb-1 block text-[11px] font-semibold"
                style={{ color: "var(--fw-text-secondary)" }}
              >
                Valor Objetivo (R$)
              </label>
              <input
                type="text"
                required
                value={goalTarget}
                onChange={(e) => setGoalTarget(e.target.value)}
                placeholder="10.000,00"
                className="fw-input font-mono-num w-full px-3 py-2 text-[13px]"
              />
            </div>
            <div>
              <label
                className="mb-1 block text-[11px] font-semibold"
                style={{ color: "var(--fw-text-secondary)" }}
              >
                Já Guardado (R$)
              </label>
              <input
                type="text"
                value={goalCurrent}
                onChange={(e) => setGoalCurrent(e.target.value)}
                placeholder="0,00"
                className="fw-input font-mono-num w-full px-3 py-2 text-[13px]"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                className="fw-btn-primary flex-1 py-2 text-[12px] cursor-pointer"
              >
                Criar Meta
              </button>
              <button
                type="button"
                onClick={() => setShowGoalForm(false)}
                className="fw-btn-secondary px-3 py-2 text-[12px] cursor-pointer"
              >
                ✕
              </button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {/* User-Built Category Budgets Grid */}
      {activeBudgetAreas.length === 0 ? (
        <div className="fw-card flex flex-col items-center justify-center gap-3 py-10 text-center">
          <SlidersHorizontal size={28} style={{ color: "var(--fw-accent-primary)" }} />
          <div className="text-[15px] font-bold">Monte seu plano de gastos do seu jeito</div>
          <p className="max-w-md text-[12px]" style={{ color: "var(--fw-text-secondary)" }}>
            Escolha em quais áreas você quer controlar seus gastos (ex.: Alimentação, Lazer, Moradia) e defina quanto pretende gastar por mês em cada uma.
          </p>
          <button
            type="button"
            onClick={() => {
              setShowPlanBuilder(true);
              if (data.categories[0]) setPlanCatId(data.categories[0].category_id);
            }}
            className="fw-btn-primary mt-1 px-4 py-2 text-[12px] cursor-pointer"
          >
            + Definir Primeira Área de Orçamento
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {activeBudgetAreas.map((cat) => {
            const pct = cat.budget_limit_cents > 0 ? Math.round(cat.share_pct) : 0;
            const status = pct >= 100 ? "exceeded" : pct >= 80 ? "warning" : "healthy";
            const color =
              status === "exceeded"
                ? "var(--fw-status-expense)"
                : status === "warning"
                ? "var(--fw-status-warning)"
                : "var(--fw-status-income)";
            const bg =
              status === "exceeded"
                ? "var(--fw-status-expense-bg)"
                : status === "warning"
                ? "var(--fw-status-warning-bg)"
                : "var(--fw-status-income-bg)";
            const remaining = cat.budget_limit_cents - cat.spent_cents;
            const isEditing = editingCat === cat.category_id;

            return (
              <motion.div
                key={cat.category_id}
                whileHover={{ y: -2 }}
                className="fw-card flex flex-col gap-3 p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex min-w-0 items-center gap-2 text-[13px] font-semibold">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: cat.color }}
                    />
                    <span className="truncate">{cat.name}</span>
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span
                      className="font-mono-num shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold"
                      style={{ backgroundColor: bg, color }}
                    >
                      {pct}%
                    </span>
                    <button
                      type="button"
                      onClick={() => onUpdateBudget(cat.category_id, 0)}
                      title="Remover limite desta área"
                      className="rounded p-0.5 opacity-50 hover:opacity-100 cursor-pointer"
                      style={{ color: "var(--fw-text-muted)" }}
                    >
                      <X size={13} />
                    </button>
                  </div>
                </div>

                <div className="flex items-baseline justify-between gap-2">
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-mono-num text-[16px] font-bold">
                      {formatBRL(cat.spent_cents)}
                    </span>
                    {!isEditing && (
                      <span
                        className="text-[11px]"
                        style={{ color: "var(--fw-text-secondary)" }}
                      >
                        de {formatBRL(cat.budget_limit_cents)}
                      </span>
                    )}
                  </div>

                  {isEditing ? (
                    <div className="flex items-center gap-1">
                      <input
                        type="text"
                        value={editVal}
                        onChange={(e) => setEditVal(e.target.value)}
                        onKeyDown={async (e) => {
                          if (e.key === "Enter") {
                            await onUpdateBudget(cat.category_id, parseBRLToCents(editVal));
                            setEditingCat(null);
                          }
                        }}
                        className="fw-input font-mono-num w-24 px-2 py-0.5 text-[11px]"
                        autoFocus
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          await onUpdateBudget(cat.category_id, parseBRLToCents(editVal));
                          setEditingCat(null);
                        }}
                        className="rounded p-1 cursor-pointer"
                        style={{ color: "var(--fw-status-income)" }}
                      >
                        <Check size={14} />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCat(cat.category_id);
                        setEditVal(
                          ((cat.budget_limit_cents || 0) / 100).toFixed(2).replace(".", ",")
                        );
                      }}
                      title="Editar teto mensal"
                      className="rounded p-1 opacity-60 hover:opacity-100 cursor-pointer"
                      style={{ color: "var(--fw-text-secondary)" }}
                    >
                      <Edit3 size={13} />
                    </button>
                  )}
                </div>

                <div
                  className="h-2 w-full overflow-hidden rounded-full"
                  style={{ backgroundColor: "var(--fw-bg-elevated)" }}
                >
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(100, pct)}%` }}
                    transition={{ duration: 0.45, ease: "easeOut" }}
                    className="h-full rounded-full"
                    style={{ backgroundColor: color }}
                  />
                </div>

                <div
                  className="text-[11px]"
                  style={{
                    color:
                      status === "exceeded"
                        ? "var(--fw-status-expense)"
                        : "var(--fw-text-muted)",
                  }}
                >
                  {remaining >= 0
                    ? `Restam ${formatBRL(remaining)} no mês`
                    : `Excedido em ${formatBRL(Math.abs(remaining))}`}
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Bottom: Goals + Recurring Subscriptions */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="fw-card flex flex-col gap-3 p-5 lg:col-span-7">
          <h2 className="text-[15px] font-bold">Suas Metas & Caixinhas</h2>
          {data.goals.length === 0 ? (
            <div
              className="py-8 text-center text-[12px]"
              style={{ color: "var(--fw-text-muted)" }}
            >
              Crie sua primeira meta (ex.: Reserva de Emergência, Viagem, Novo Computador) clicando em &ldquo;Nova Meta / Caixinha&rdquo;.
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {data.goals.map((g) => {
                const pct =
                  g.target_cents > 0
                    ? Math.min(100, Math.round((g.current_cents / g.target_cents) * 100))
                    : 0;
                const isDepositing = customDepositId === g.id;
                return (
                  <div
                    key={g.id}
                    className="flex flex-col gap-2 rounded-xl p-4"
                    style={{ backgroundColor: "var(--fw-bg-elevated)" }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[13px] font-semibold">
                        {g.name}
                        {g.institution ? (
                          <span
                            className="ml-1.5 text-[10.5px] font-normal"
                            style={{ color: "var(--fw-text-muted)" }}
                          >
                            · {g.institution}
                          </span>
                        ) : null}
                      </span>
                      <div className="flex items-center gap-2">
                        <span
                          className="font-mono-num text-[12px] font-bold"
                          style={{ color: g.color }}
                        >
                          {pct}%
                        </span>
                        {isDepositing ? (
                          <div className="flex items-center gap-1">
                            <input
                              type="text"
                              value={customDepositVal}
                              onChange={(e) => setCustomDepositVal(e.target.value)}
                              placeholder="250,00"
                              className="fw-input font-mono-num w-20 px-2 py-0.5 text-[11px]"
                              autoFocus
                            />
                            <button
                              type="button"
                              onClick={async () => {
                                const cents = parseBRLToCents(customDepositVal);
                                if (cents > 0) {
                                  await onContributeGoal(
                                    g.id,
                                    customDepositMode === "deposit" ? cents : -cents
                                  );
                                }
                                setCustomDepositId(null);
                                setCustomDepositVal("");
                              }}
                              className="rounded px-2 py-0.5 text-[10px] font-semibold cursor-pointer"
                              style={{
                                backgroundColor:
                                  customDepositMode === "deposit"
                                    ? "var(--fw-status-income-bg)"
                                    : "var(--fw-status-warning-bg)",
                                color:
                                  customDepositMode === "deposit"
                                    ? "var(--fw-status-income)"
                                    : "var(--fw-status-warning)",
                              }}
                            >
                              {customDepositMode === "deposit" ? "Guardar" : "Retirar"}
                            </button>
                            <button
                              type="button"
                              onClick={() => setCustomDepositId(null)}
                              className="rounded px-1.5 py-0.5 text-[10px] cursor-pointer"
                              style={{ color: "var(--fw-text-muted)" }}
                            >
                              ✕
                            </button>
                          </div>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setCustomDepositId(g.id);
                                setCustomDepositMode("deposit");
                                setCustomDepositVal("100,00");
                              }}
                              className="rounded px-2 py-0.5 text-[10px] font-semibold cursor-pointer"
                              style={{
                                backgroundColor: "var(--fw-status-income-bg)",
                                color: "var(--fw-status-income)",
                              }}
                            >
                              + Guardar
                            </button>
                            {g.current_cents > 0 && (
                              <button
                                type="button"
                                onClick={() => {
                                  setCustomDepositId(g.id);
                                  setCustomDepositMode("withdraw");
                                  setCustomDepositVal("");
                                }}
                                className="rounded px-2 py-0.5 text-[10px] font-semibold cursor-pointer"
                                style={{
                                  backgroundColor: "var(--fw-status-warning-bg)",
                                  color: "var(--fw-status-warning)",
                                }}
                              >
                                − Retirar
                              </button>
                            )}
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => onDeleteGoal(g.id)}
                          className="rounded p-1 opacity-60 hover:opacity-100 cursor-pointer"
                          style={{ color: "var(--fw-status-expense)" }}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                    <div
                      className="h-2 w-full overflow-hidden rounded-full"
                      style={{ backgroundColor: "var(--fw-bg-canvas)" }}
                    >
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{ duration: 0.45 }}
                        className="h-full rounded-full"
                        style={{ backgroundColor: g.color }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-mono-num font-bold">
                        {formatBRL(g.current_cents)}
                      </span>
                      <span style={{ color: "var(--fw-text-muted)" }}>
                        Meta: {formatBRL(g.target_cents)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="fw-card flex flex-col gap-3 p-5 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-bold">Assinaturas & Recorrentes</h2>
            <span
              className="font-mono-num text-[12px] font-bold"
              style={{ color: "var(--fw-status-warning)" }}
            >
              {formatBRL(data.recurring_annual_cents)}/ano
            </span>
          </div>

          {data.recurring_items.length === 0 ? (
            <div
              className="py-8 text-center text-[12px]"
              style={{ color: "var(--fw-text-muted)" }}
            >
              Marque despesas como &ldquo;Gasto recorrente&rdquo; ao lançar para ver seu custo mensal e anual aqui.
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {data.recurring_items.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between gap-3 rounded-lg px-3.5 py-2.5"
                  style={{ backgroundColor: "var(--fw-bg-elevated)" }}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <BrandBadge
                      serviceIcon={r.service_icon}
                      description={r.description}
                      fallbackColor="#6366F1"
                      size={28}
                    />
                    <div className="min-w-0">
                      <div className="truncate text-[12px] font-semibold">{r.description}</div>
                      <div className="text-[10px]" style={{ color: "var(--fw-text-muted)" }}>
                        Dia {String(r.day_of_month).padStart(2, "0")} · {r.account_or_card}
                      </div>
                    </div>
                  </div>
                  <span className="font-mono-num shrink-0 text-[12px] font-bold">
                    {formatBRL(r.amount_cents)}/mês
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
