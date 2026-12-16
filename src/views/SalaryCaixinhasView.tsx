import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Briefcase,
  PiggyBank,
  Plus,
  Minus,
  Trash2,
  MapPin,
  Calendar,
  CheckCircle2,
  PauseCircle,
  PlayCircle,
  ArrowUpRight,
  ArrowDownLeft,
  Sparkles,
} from "lucide-react";
import type { Account, Goal, GoalMovement, Salary } from "../types";
import { formatBRL, formatDateShort, MONTHS_PT, parseBRLToCents } from "../lib/format";

interface SalaryCaixinhasViewProps {
  salaries: Salary[];
  goals: Goal[];
  goalMovements: GoalMovement[];
  accounts: Account[];
  year: number;
  month: number;
  onCreateSalary: (params: {
    sourceName: string;
    roleLabel?: string | null;
    amountCents: number;
    payDay: number;
    accountId?: string | null;
    notes?: string | null;
  }) => Promise<void>;
  onToggleSalaryActive: (id: string, isActive: boolean) => Promise<void>;
  onDeleteSalary: (id: string) => Promise<void>;
  onRecordSalaryForMonth: (salaryId: string) => Promise<void>;
  onCreateGoal: (params: {
    name: string;
    targetCents: number;
    currentCents: number;
    deadline?: string | null;
    color?: string;
    purpose?: string;
    institution?: string | null;
    notes?: string | null;
  }) => Promise<void>;
  onContributeGoal: (id: string, deltaCents: number, note?: string | null) => Promise<void>;
  onDeleteGoal: (id: string) => Promise<void>;
}

const PURPOSES = [
  "Viagem",
  "Reserva",
  "Compras",
  "Férias",
  "Investimento",
  "Educação",
  "Casa / Carro",
  "Objetivo",
];

const BOX_COLORS = [
  "#10B981",
  "#6366F1",
  "#8B5CF6",
  "#F59E0B",
  "#06B6D4",
  "#EC4899",
  "#3B82F6",
];

export function SalaryCaixinhasView({
  salaries,
  goals,
  goalMovements,
  accounts,
  year,
  month,
  onCreateSalary,
  onToggleSalaryActive,
  onDeleteSalary,
  onRecordSalaryForMonth,
  onCreateGoal,
  onContributeGoal,
  onDeleteGoal,
}: SalaryCaixinhasViewProps) {
  // Salary form state
  const [showSalaryForm, setShowSalaryForm] = useState(false);
  const [sourceName, setSourceName] = useState("");
  const [roleLabel, setRoleLabel] = useState("");
  const [salaryAmountStr, setSalaryAmountStr] = useState("");
  const [payDay, setPayDay] = useState(5);
  const [salaryAccountId, setSalaryAccountId] = useState(accounts[0]?.id ?? "");
  const [salaryNotes, setSalaryNotes] = useState("");
  const [savingSalary, setSavingSalary] = useState(false);
  const [confirmDeleteSalId, setConfirmDeleteSalId] = useState<string | null>(null);

  // Caixinha form state
  const [showGoalForm, setShowGoalForm] = useState(false);
  const [goalName, setGoalName] = useState("");
  const [goalPurpose, setGoalPurpose] = useState("Viagem");
  const [goalInstitution, setGoalInstitution] = useState("");
  const [goalTarget, setGoalTarget] = useState("");
  const [goalCurrent, setGoalCurrent] = useState("");
  const [goalDeadline, setGoalDeadline] = useState("");
  const [goalColor, setGoalColor] = useState(BOX_COLORS[0]);
  const [goalNotes, setGoalNotes] = useState("");
  const [savingGoal, setSavingGoal] = useState(false);
  const [confirmDeleteGoalId, setConfirmDeleteGoalId] = useState<string | null>(null);

  // Deposit / Withdraw inline action per caixinha
  const [activeAction, setActiveAction] = useState<{
    goalId: string;
    mode: "deposit" | "withdraw";
  } | null>(null);
  const [moveAmountStr, setMoveAmountStr] = useState("");
  const [moveNote, setMoveNote] = useState("");
  const [moveSaving, setMoveSaving] = useState(false);

  const activeSalaries = salaries.filter((s) => s.is_active);
  const totalMonthlySalary = activeSalaries.reduce((s, x) => s + x.amount_cents, 0);
  const totalCaixinhas = goals.reduce((s, g) => s + g.current_cents, 0);
  const totalTarget = goals.reduce((s, g) => s + g.target_cents, 0);
  const overallPct = totalTarget > 0 ? Math.min(100, Math.round((totalCaixinhas / totalTarget) * 100)) : 0;

  return (
    <div className="flex flex-col gap-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold tracking-tight leading-tight">
            Salário Fixo & Caixinhas
          </h1>
          <p className="text-[12px]" style={{ color: "var(--fw-text-secondary)" }}>
            Cadastre seus ganhos fixos mensais e organize onde seu dinheiro está guardado para seus
            sonhos e investimentos — tudo conectado aos relatórios
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setShowSalaryForm((v) => !v);
              setShowGoalForm(false);
              if (!salaryAccountId && accounts[0]) setSalaryAccountId(accounts[0].id);
            }}
            className="fw-btn-secondary flex items-center gap-1.5 px-3.5 py-2 text-[12px] cursor-pointer"
          >
            <Briefcase size={14} />
            <span>+ Cadastrar Salário</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setShowGoalForm((v) => !v);
              setShowSalaryForm(false);
            }}
            className="fw-btn-primary flex items-center gap-1.5 px-4 py-2 text-[12px] cursor-pointer"
          >
            <Plus size={15} />
            <span>Nova Caixinha</span>
          </button>
        </div>
      </div>

      {/* Top KPI Strip */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="fw-card flex flex-col gap-1 p-5">
          <div className="flex items-center justify-between">
            <span
              className="text-[10px] font-semibold tracking-wider uppercase"
              style={{ color: "var(--fw-text-muted)" }}
            >
              Salário Fixo Ativo / Mês
            </span>
            <Briefcase size={15} style={{ color: "var(--fw-status-income)" }} />
          </div>
          <div
            className="font-mono-num text-[22px] font-bold"
            style={{ color: "var(--fw-status-income)" }}
          >
            {formatBRL(totalMonthlySalary)}
          </div>
          <div className="text-[11px]" style={{ color: "var(--fw-text-secondary)" }}>
            {activeSalaries.length === 0
              ? "Nenhum salário ativo no momento"
              : `${activeSalaries.length} ${
                  activeSalaries.length === 1 ? "fonte ativa" : "fontes ativas"
                } · ${formatBRL(totalMonthlySalary * 12)}/ano nas projeções`}
          </div>
        </div>

        <div className="fw-card flex flex-col gap-1 p-5">
          <div className="flex items-center justify-between">
            <span
              className="text-[10px] font-semibold tracking-wider uppercase"
              style={{ color: "var(--fw-text-muted)" }}
            >
              Total Guardado nas Caixinhas
            </span>
            <PiggyBank size={15} style={{ color: "var(--fw-accent-primary)" }} />
          </div>
          <div
            className="font-mono-num text-[22px] font-bold"
            style={{ color: "var(--fw-accent-primary)" }}
          >
            {formatBRL(totalCaixinhas)}
          </div>
          <div className="text-[11px]" style={{ color: "var(--fw-text-secondary)" }}>
            Contabilizado automaticamente no seu Patrimônio nos Relatórios
          </div>
        </div>

        <div className="fw-card flex flex-col gap-1 p-5">
          <div className="flex items-center justify-between">
            <span
              className="text-[10px] font-semibold tracking-wider uppercase"
              style={{ color: "var(--fw-text-muted)" }}
            >
              Progresso Geral dos Objetivos
            </span>
            <Sparkles size={15} style={{ color: "var(--fw-status-info)" }} />
          </div>
          <div className="font-mono-num text-[22px] font-bold">{overallPct}%</div>
          <div className="text-[11px]" style={{ color: "var(--fw-text-secondary)" }}>
            {goals.length} {goals.length === 1 ? "caixinha" : "caixinhas"} · Meta total:{" "}
            {formatBRL(totalTarget)}
          </div>
        </div>
      </div>

      {/* Add Salary Form */}
      <AnimatePresence>
        {showSalaryForm && (
          <motion.form
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            onSubmit={async (e) => {
              e.preventDefault();
              const cents = parseBRLToCents(salaryAmountStr);
              if (!sourceName.trim() || cents <= 0) return;
              setSavingSalary(true);
              try {
                await onCreateSalary({
                  sourceName: sourceName.trim(),
                  roleLabel: roleLabel.trim() || null,
                  amountCents: cents,
                  payDay,
                  accountId: salaryAccountId || null,
                  notes: salaryNotes.trim() || null,
                });
                setSourceName("");
                setRoleLabel("");
                setSalaryAmountStr("");
                setSalaryNotes("");
                setShowSalaryForm(false);
              } finally {
                setSavingSalary(false);
              }
            }}
            className="fw-card flex flex-col gap-3.5 p-5"
            style={{ borderColor: "var(--fw-status-income)" }}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-bold">Cadastrar Novo Salário / Renda Fixa</h2>
              <span className="text-[11px]" style={{ color: "var(--fw-text-muted)" }}>
                Entra automaticamente nas previsões futuras dos Relatórios
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <div>
                <label
                  className="mb-1 block text-[11px] font-semibold"
                  style={{ color: "var(--fw-text-secondary)" }}
                >
                  De onde vem (Empresa / Fonte pagadora)
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={sourceName}
                  onChange={(e) => setSourceName(e.target.value)}
                  placeholder="Ex: Empresa Tech Ltda, Contrato PJ..."
                  className="fw-input w-full px-3 py-2 text-[13px]"
                />
              </div>

              <div>
                <label
                  className="mb-1 block text-[11px] font-semibold"
                  style={{ color: "var(--fw-text-secondary)" }}
                >
                  Cargo / Tipo (opcional)
                </label>
                <input
                  type="text"
                  value={roleLabel}
                  onChange={(e) => setRoleLabel(e.target.value)}
                  placeholder="Ex: CLT, PJ, Estágio, Aposentadoria..."
                  className="fw-input w-full px-3 py-2 text-[13px]"
                />
              </div>

              <div>
                <label
                  className="mb-1 block text-[11px] font-semibold"
                  style={{ color: "var(--fw-text-secondary)" }}
                >
                  Valor Mensal Líquido (R$)
                </label>
                <input
                  type="text"
                  required
                  inputMode="decimal"
                  value={salaryAmountStr}
                  onChange={(e) => setSalaryAmountStr(e.target.value)}
                  placeholder="5.500,00"
                  className="fw-input font-mono-num w-full px-3 py-2 text-[13px]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
              <div>
                <label
                  className="mb-1 block text-[11px] font-semibold"
                  style={{ color: "var(--fw-text-secondary)" }}
                >
                  Dia do Pagamento
                </label>
                <input
                  type="number"
                  min={1}
                  max={31}
                  value={payDay}
                  onChange={(e) => setPayDay(Math.max(1, Math.min(31, Number(e.target.value) || 5)))}
                  className="fw-input font-mono-num w-full px-3 py-2 text-[13px]"
                />
              </div>

              <div>
                <label
                  className="mb-1 block text-[11px] font-semibold"
                  style={{ color: "var(--fw-text-secondary)" }}
                >
                  Conta onde cai
                </label>
                <select
                  value={salaryAccountId}
                  onChange={(e) => setSalaryAccountId(e.target.value)}
                  className="fw-input w-full px-3 py-2 text-[13px]"
                >
                  {accounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <label
                  className="mb-1 block text-[11px] font-semibold"
                  style={{ color: "var(--fw-text-secondary)" }}
                >
                  Observação (opcional)
                </label>
                <input
                  type="text"
                  value={salaryNotes}
                  onChange={(e) => setSalaryNotes(e.target.value)}
                  placeholder="Ex: Cai no 5º dia útil, inclui vale alimentação..."
                  className="fw-input w-full px-3 py-2 text-[13px]"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowSalaryForm(false)}
                className="fw-btn-secondary px-4 py-2 text-[12px] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={savingSalary}
                className="fw-btn-primary px-5 py-2 text-[12px] cursor-pointer disabled:opacity-60"
              >
                {savingSalary ? "Salvando..." : "Salvar Salário"}
              </button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {/* Add Caixinha Form */}
      <AnimatePresence>
        {showGoalForm && (
          <motion.form
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            onSubmit={async (e) => {
              e.preventDefault();
              const tgt = parseBRLToCents(goalTarget);
              if (!goalName.trim() || tgt <= 0) return;
              setSavingGoal(true);
              try {
                await onCreateGoal({
                  name: goalName.trim(),
                  targetCents: tgt,
                  currentCents: parseBRLToCents(goalCurrent),
                  deadline: goalDeadline || null,
                  color: goalColor,
                  purpose: goalPurpose,
                  institution: goalInstitution.trim() || null,
                  notes: goalNotes.trim() || null,
                });
                setGoalName("");
                setGoalInstitution("");
                setGoalTarget("");
                setGoalCurrent("");
                setGoalDeadline("");
                setGoalNotes("");
                setShowGoalForm(false);
              } finally {
                setSavingGoal(false);
              }
            }}
            className="fw-card flex flex-col gap-3.5 p-5"
            style={{ borderColor: "var(--fw-accent-primary)" }}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-bold">Nova Caixinha de Investimento / Objetivo</h2>
              <span className="text-[11px]" style={{ color: "var(--fw-text-muted)" }}>
                Controle onde você deixa o dinheiro guardado para seus planos
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <div>
                <label
                  className="mb-1 block text-[11px] font-semibold"
                  style={{ color: "var(--fw-text-secondary)" }}
                >
                  Nome da Caixinha / Sonho
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={goalName}
                  onChange={(e) => setGoalName(e.target.value)}
                  placeholder="Ex: Viagem Europa, Férias, Compras..."
                  className="fw-input w-full px-3 py-2 text-[13px]"
                />
              </div>

              <div>
                <label
                  className="mb-1 block text-[11px] font-semibold"
                  style={{ color: "var(--fw-text-secondary)" }}
                >
                  Finalidade
                </label>
                <select
                  value={goalPurpose}
                  onChange={(e) => setGoalPurpose(e.target.value)}
                  className="fw-input w-full px-3 py-2 text-[13px]"
                >
                  {PURPOSES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  className="mb-1 block text-[11px] font-semibold"
                  style={{ color: "var(--fw-text-secondary)" }}
                >
                  Onde esse dinheiro está guardado?
                </label>
                <input
                  type="text"
                  value={goalInstitution}
                  onChange={(e) => setGoalInstitution(e.target.value)}
                  placeholder="Ex: Caixinha Nubank, CDB Inter, Tesouro Selic..."
                  className="fw-input w-full px-3 py-2 text-[13px]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
              <div>
                <label
                  className="mb-1 block text-[11px] font-semibold"
                  style={{ color: "var(--fw-text-secondary)" }}
                >
                  Meta (R$)
                </label>
                <input
                  type="text"
                  required
                  inputMode="decimal"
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
                  Valor já guardado (R$)
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={goalCurrent}
                  onChange={(e) => setGoalCurrent(e.target.value)}
                  placeholder="0,00"
                  className="fw-input font-mono-num w-full px-3 py-2 text-[13px]"
                />
              </div>

              <div>
                <label
                  className="mb-1 block text-[11px] font-semibold"
                  style={{ color: "var(--fw-text-secondary)" }}
                >
                  Prazo desejado (opcional)
                </label>
                <input
                  type="date"
                  value={goalDeadline}
                  onChange={(e) => setGoalDeadline(e.target.value)}
                  className="fw-input font-mono-num w-full px-3 py-2 text-[13px]"
                />
              </div>

              <div>
                <label
                  className="mb-1 block text-[11px] font-semibold"
                  style={{ color: "var(--fw-text-secondary)" }}
                >
                  Nota (opcional)
                </label>
                <input
                  type="text"
                  value={goalNotes}
                  onChange={(e) => setGoalNotes(e.target.value)}
                  placeholder="Ex: Rende 100% CDI"
                  className="fw-input w-full px-3 py-2 text-[13px]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="text-[11px]" style={{ color: "var(--fw-text-muted)" }}>
                  Cor da caixinha:
                </span>
                {BOX_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setGoalColor(c)}
                    className="h-5 w-5 rounded-full cursor-pointer"
                    style={{
                      backgroundColor: c,
                      outline: goalColor === c ? "2px solid var(--fw-text-primary)" : "none",
                      outlineOffset: 2,
                    }}
                  />
                ))}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowGoalForm(false)}
                  className="fw-btn-secondary px-4 py-2 text-[12px] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingGoal}
                  className="fw-btn-primary px-5 py-2 text-[12px] cursor-pointer disabled:opacity-60"
                >
                  {savingGoal ? "Criando..." : "Criar Caixinha"}
                </button>
              </div>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {/* SECTION 1: SALARIES */}
      <div className="fw-card flex flex-col gap-3.5 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[15px] font-bold">Meu Salário & Fontes de Renda Fixa</h2>
            <p className="text-[11px]" style={{ color: "var(--fw-text-secondary)" }}>
              Salários ativos alimentam as previsões de ganhos dos próximos meses. Se parar de
              receber ou for demitido, encerre ou remova para recalcular tudo imediatamente.
            </p>
          </div>
        </div>

        {salaries.length === 0 ? (
          <div
            className="flex flex-col items-center justify-center gap-2 rounded-xl py-8 text-center"
            style={{
              backgroundColor: "var(--fw-bg-elevated)",
              border: "1px dashed var(--fw-border-default)",
            }}
          >
            <Briefcase size={24} style={{ color: "var(--fw-text-muted)" }} />
            <div className="text-[13px] font-semibold">Nenhum salário fixo cadastrado</div>
            <p className="max-w-md text-[11.5px]" style={{ color: "var(--fw-text-secondary)" }}>
              Informe quanto você ganha por mês e de onde vem seu salário para o FinWise projetar
              seu futuro financeiro com muito mais precisão.
            </p>
            <button
              type="button"
              onClick={() => setShowSalaryForm(true)}
              className="fw-btn-primary mt-1 px-4 py-1.5 text-[12px] cursor-pointer"
            >
              + Cadastrar Meu Salário
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {salaries.map((sal) => (
              <div
                key={sal.id}
                className="flex flex-col justify-between gap-3 rounded-xl p-4"
                style={{
                  backgroundColor: "var(--fw-bg-elevated)",
                  border: sal.is_active
                    ? "1px solid var(--fw-border-default)"
                    : "1px dashed var(--fw-border-subtle)",
                  opacity: sal.is_active ? 1 : 0.72,
                }}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-[14px] font-bold">{sal.source_name}</span>
                      {sal.role_label && (
                        <span
                          className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                          style={{
                            backgroundColor: "var(--fw-bg-surface)",
                            color: "var(--fw-text-secondary)",
                          }}
                        >
                          {sal.role_label}
                        </span>
                      )}
                      <span
                        className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                        style={{
                          backgroundColor: sal.is_active
                            ? "var(--fw-status-income-bg)"
                            : "var(--fw-status-expense-bg)",
                          color: sal.is_active
                            ? "var(--fw-status-income)"
                            : "var(--fw-status-expense)",
                        }}
                      >
                        {sal.is_active ? "Ativo nas previsões" : "Encerrado"}
                      </span>
                    </div>
                    <div
                      className="mt-1 flex flex-wrap items-center gap-2 text-[11px]"
                      style={{ color: "var(--fw-text-muted)" }}
                    >
                      <span className="inline-flex items-center gap-1">
                        <Calendar size={11} /> Todo dia {String(sal.pay_day).padStart(2, "0")}
                      </span>
                      <span>· {sal.account_name}</span>
                      {sal.ended_at && <span>· Encerrado em {formatDateShort(sal.ended_at)}</span>}
                    </div>
                    {sal.notes && (
                      <div
                        className="mt-1 text-[11px]"
                        style={{ color: "var(--fw-text-secondary)" }}
                      >
                        {sal.notes}
                      </div>
                    )}
                  </div>

                  <div className="shrink-0 text-right">
                    <div
                      className="font-mono-num text-[17px] font-bold"
                      style={{
                        color: sal.is_active
                          ? "var(--fw-status-income)"
                          : "var(--fw-text-muted)",
                      }}
                    >
                      {formatBRL(sal.amount_cents)}
                    </div>
                    <div className="text-[10px]" style={{ color: "var(--fw-text-muted)" }}>
                      por mês
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2"
                  style={{ borderTop: "1px solid var(--fw-border-subtle)" }}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    {sal.is_active && (
                      <button
                        type="button"
                        onClick={() => onRecordSalaryForMonth(sal.id)}
                        className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold cursor-pointer"
                        style={{
                          backgroundColor: "var(--fw-status-income-bg)",
                          color: "var(--fw-status-income)",
                        }}
                      >
                        <CheckCircle2 size={12} />
                        <span>
                          Lançar em {MONTHS_PT[month - 1]}/{year}
                        </span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onToggleSalaryActive(sal.id, !sal.is_active)}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold cursor-pointer"
                      style={{
                        backgroundColor: "var(--fw-bg-surface)",
                        color: "var(--fw-text-secondary)",
                        border: "1px solid var(--fw-border-subtle)",
                      }}
                      title={
                        sal.is_active
                          ? "Encerrar salário (caso tenha parado de receber ou saído do emprego)"
                          : "Reativar salário nas previsões futuras"
                      }
                    >
                      {sal.is_active ? <PauseCircle size={12} /> : <PlayCircle size={12} />}
                      <span>{sal.is_active ? "Encerrar salário" : "Reativar"}</span>
                    </button>
                  </div>

                  {confirmDeleteSalId === sal.id ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={async () => {
                          await onDeleteSalary(sal.id);
                          setConfirmDeleteSalId(null);
                        }}
                        className="rounded px-2 py-1 text-[10px] font-semibold cursor-pointer"
                        style={{
                          backgroundColor: "var(--fw-status-expense-bg)",
                          color: "var(--fw-status-expense)",
                        }}
                      >
                        Confirmar exclusão
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteSalId(null)}
                        className="rounded px-2 py-1 text-[10px] cursor-pointer"
                        style={{ color: "var(--fw-text-muted)" }}
                      >
                        Cancelar
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteSalId(sal.id)}
                      className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] opacity-70 hover:opacity-100 cursor-pointer"
                      style={{ color: "var(--fw-status-expense)" }}
                    >
                      <Trash2 size={12} />
                      <span>Remover</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* SECTION 2: CAIXINHAS DE INVESTIMENTO & OBJETIVOS */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-[16px] font-bold">Caixinhas de Investimento & Sonhos</h2>
            <p className="text-[11.5px]" style={{ color: "var(--fw-text-secondary)" }}>
              Guarde ou retire dinheiro quando quiser — acompanhe onde está cada reserva para
              viagens, férias, compras ou investimentos
            </p>
          </div>
        </div>

        {goals.length === 0 ? (
          <div className="fw-card flex flex-col items-center justify-center gap-2.5 py-12 text-center">
            <PiggyBank size={32} style={{ color: "var(--fw-accent-primary)" }} />
            <div className="text-[15px] font-bold">Crie sua primeira Caixinha</div>
            <p className="max-w-md text-[12px]" style={{ color: "var(--fw-text-secondary)" }}>
              Separe quanto dinheiro está guardado para Viagem, Férias, Compras ou Reserva de
              Emergência e acompanhe tudo somado nos seus relatórios.
            </p>
            <button
              type="button"
              onClick={() => setShowGoalForm(true)}
              className="fw-btn-primary mt-1 px-4 py-2 text-[12px] cursor-pointer"
            >
              + Criar Primeira Caixinha
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {goals.map((g) => {
              const pct =
                g.target_cents > 0
                  ? Math.min(100, Math.round((g.current_cents / g.target_cents) * 100))
                  : 0;
              const remaining = Math.max(0, g.target_cents - g.current_cents);
              const isActing = activeAction?.goalId === g.id;
              const mode = activeAction?.mode ?? "deposit";

              return (
                <div
                  key={g.id}
                  className="fw-card flex flex-col gap-3.5 p-5"
                >
                  {/* Card Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className="h-3 w-3 shrink-0 rounded-full"
                          style={{ backgroundColor: g.color }}
                        />
                        <h3 className="truncate text-[15px] font-bold">{g.name}</h3>
                        <span
                          className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                          style={{
                            backgroundColor: `${g.color}22`,
                            color: g.color,
                          }}
                        >
                          {g.purpose || "Objetivo"}
                        </span>
                      </div>

                      <div
                        className="mt-1 flex flex-wrap items-center gap-2 text-[11px]"
                        style={{ color: "var(--fw-text-muted)" }}
                      >
                        {g.institution && (
                          <span
                            className="inline-flex items-center gap-1 font-medium"
                            style={{ color: "var(--fw-text-secondary)" }}
                          >
                            <MapPin size={11} /> {g.institution}
                          </span>
                        )}
                        {g.deadline && (
                          <span className="inline-flex items-center gap-1">
                            · <Calendar size={11} /> Meta até {formatDateShort(g.deadline)}
                          </span>
                        )}
                      </div>
                      {g.notes && (
                        <div
                          className="mt-0.5 text-[11px]"
                          style={{ color: "var(--fw-text-muted)" }}
                        >
                          {g.notes}
                        </div>
                      )}
                    </div>

                    {confirmDeleteGoalId === g.id ? (
                      <button
                        type="button"
                        onClick={async () => {
                          await onDeleteGoal(g.id);
                          setConfirmDeleteGoalId(null);
                        }}
                        className="shrink-0 rounded px-2 py-1 text-[10px] font-semibold cursor-pointer"
                        style={{
                          backgroundColor: "var(--fw-status-expense-bg)",
                          color: "var(--fw-status-expense)",
                        }}
                      >
                        Confirmar
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteGoalId(g.id)}
                        className="shrink-0 rounded p-1 opacity-55 hover:opacity-100 cursor-pointer"
                        style={{ color: "var(--fw-status-expense)" }}
                        title="Excluir caixinha"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>

                  {/* Amount & Progress Bar */}
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <div>
                        <span className="font-mono-num text-[22px] font-bold">
                          {formatBRL(g.current_cents)}
                        </span>
                        <span
                          className="ml-2 text-[11px]"
                          style={{ color: "var(--fw-text-secondary)" }}
                        >
                          de {formatBRL(g.target_cents)}
                        </span>
                      </div>
                      <span
                        className="font-mono-num rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                        style={{
                          backgroundColor: `${g.color}22`,
                          color: g.color,
                        }}
                      >
                        {pct}%
                      </span>
                    </div>

                    <div
                      className="h-2.5 w-full overflow-hidden rounded-full"
                      style={{ backgroundColor: "var(--fw-bg-elevated)" }}
                    >
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{ duration: 0.45, ease: "easeOut" }}
                        className="h-full rounded-full"
                        style={{ backgroundColor: g.color }}
                      />
                    </div>

                    <div className="flex items-center justify-between text-[11px]">
                      <span style={{ color: "var(--fw-text-muted)" }}>
                        {remaining === 0
                          ? "Objetivo concluído!"
                          : `Faltam ${formatBRL(remaining)} para bater a meta`}
                      </span>
                    </div>
                  </div>

                  {/* Action Buttons: Guardar & Retirar */}
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveAction(
                          isActing && mode === "deposit"
                            ? null
                            : { goalId: g.id, mode: "deposit" }
                        );
                        setMoveAmountStr("100,00");
                        setMoveNote("");
                      }}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-[12px] font-semibold cursor-pointer"
                      style={{
                        backgroundColor: "var(--fw-status-income-bg)",
                        color: "var(--fw-status-income)",
                        border:
                          isActing && mode === "deposit"
                            ? "1.5px solid var(--fw-status-income)"
                            : "1px solid transparent",
                      }}
                    >
                      <Plus size={14} />
                      <span>Guardar dinheiro</span>
                    </button>

                    <button
                      type="button"
                      disabled={g.current_cents <= 0}
                      onClick={() => {
                        setActiveAction(
                          isActing && mode === "withdraw"
                            ? null
                            : { goalId: g.id, mode: "withdraw" }
                        );
                        setMoveAmountStr("");
                        setMoveNote("");
                      }}
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-[12px] font-semibold cursor-pointer disabled:opacity-40"
                      style={{
                        backgroundColor: "var(--fw-status-warning-bg)",
                        color: "var(--fw-status-warning)",
                        border:
                          isActing && mode === "withdraw"
                            ? "1.5px solid var(--fw-status-warning)"
                            : "1px solid transparent",
                      }}
                    >
                      <Minus size={14} />
                      <span>Retirar dinheiro</span>
                    </button>
                  </div>

                  {/* Inline Deposit / Withdraw Panel (Zero-Glitch Tween Wrapper) */}
                  <AnimatePresence initial={false}>
                    {isActing && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                        className="overflow-hidden"
                      >
                        <form
                          onSubmit={async (e) => {
                            e.preventDefault();
                            const cents = parseBRLToCents(moveAmountStr);
                            if (cents <= 0) return;
                            setMoveSaving(true);
                            try {
                              const delta = mode === "deposit" ? cents : -cents;
                              await onContributeGoal(g.id, delta, moveNote.trim() || null);
                              setActiveAction(null);
                              setMoveAmountStr("");
                              setMoveNote("");
                            } finally {
                              setMoveSaving(false);
                            }
                          }}
                          className="flex flex-col gap-2.5 rounded-xl p-3.5"
                          style={{
                            backgroundColor: "var(--fw-bg-elevated)",
                            border: `1px solid ${
                              mode === "deposit"
                                ? "var(--fw-status-income)"
                                : "var(--fw-status-warning)"
                            }`,
                          }}
                        >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11px] font-bold">
                            {mode === "deposit"
                              ? "Quanto deseja guardar nesta caixinha?"
                              : `Quanto deseja retirar? (disponível: ${formatBRL(g.current_cents)})`}
                          </span>
                          <div className="flex flex-wrap gap-1">
                            {mode === "deposit" ? (
                              [50, 100, 250, 500].map((v) => (
                                <button
                                  key={v}
                                  type="button"
                                  onClick={() => setMoveAmountStr(`${v},00`)}
                                  className="font-mono-num rounded px-2 py-0.5 text-[10px] font-semibold cursor-pointer"
                                  style={{
                                    backgroundColor: "var(--fw-bg-surface)",
                                    color: "var(--fw-text-secondary)",
                                  }}
                                >
                                  +R$ {v}
                                </button>
                              ))
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  setMoveAmountStr(
                                    (g.current_cents / 100).toFixed(2).replace(".", ",")
                                  )
                                }
                                className="font-mono-num rounded px-2 py-0.5 text-[10px] font-semibold cursor-pointer"
                                style={{
                                  backgroundColor: "var(--fw-bg-surface)",
                                  color: "var(--fw-status-warning)",
                                }}
                              >
                                Retirar tudo ({formatBRL(g.current_cents)})
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          <input
                            type="text"
                            required
                            autoFocus
                            inputMode="decimal"
                            value={moveAmountStr}
                            onChange={(e) => setMoveAmountStr(e.target.value)}
                            placeholder="Valor (R$)"
                            className="fw-input font-mono-num w-full px-3 py-1.5 text-[12px]"
                          />
                          <input
                            type="text"
                            value={moveNote}
                            onChange={(e) => setMoveNote(e.target.value)}
                            placeholder={
                              mode === "deposit"
                                ? "Nota (ex: Sobra do salário)"
                                : "Motivo (ex: Comprei passagem)"
                            }
                            className="fw-input w-full px-3 py-1.5 text-[12px]"
                          />
                        </div>

                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setActiveAction(null)}
                            className="fw-btn-secondary px-3 py-1 text-[11px] cursor-pointer"
                          >
                            Cancelar
                          </button>
                          <button
                            type="submit"
                            disabled={moveSaving}
                            className="fw-btn-primary px-4 py-1 text-[11px] cursor-pointer disabled:opacity-60"
                          >
                            {moveSaving
                              ? "Salvando..."
                              : mode === "deposit"
                              ? "Confirmar Depósito"
                              : "Confirmar Retirada"}
                          </button>
                        </div>
                        </form>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Recent movements inside this caixinha */}
                  {g.recent_movements && g.recent_movements.length > 0 && (
                    <div
                      className="flex flex-col gap-1.5 pt-2.5"
                      style={{ borderTop: "1px solid var(--fw-border-subtle)" }}
                    >
                      <div
                        className="text-[10px] font-semibold tracking-wider uppercase"
                        style={{ color: "var(--fw-text-muted)" }}
                      >
                        Últimas movimentações
                      </div>
                      {g.recent_movements.slice(0, 3).map((m) => {
                        const isDep = m.kind === "deposit";
                        return (
                          <div
                            key={m.id}
                            className="flex items-center justify-between gap-2 text-[11px]"
                          >
                            <span
                              className="flex min-w-0 items-center gap-1.5 truncate"
                              style={{ color: "var(--fw-text-secondary)" }}
                            >
                              {isDep ? (
                                <ArrowUpRight
                                  size={12}
                                  style={{ color: "var(--fw-status-income)" }}
                                />
                              ) : (
                                <ArrowDownLeft
                                  size={12}
                                  style={{ color: "var(--fw-status-warning)" }}
                                />
                              )}
                              <span className="truncate">
                                {m.note || (isDep ? "Aporte na caixinha" : "Retirada da caixinha")}
                              </span>
                              <span style={{ color: "var(--fw-text-muted)" }}>
                                · {formatDateShort(m.date)}
                              </span>
                            </span>
                            <span
                              className="font-mono-num shrink-0 font-semibold"
                              style={{
                                color: isDep
                                  ? "var(--fw-status-income)"
                                  : "var(--fw-status-warning)",
                              }}
                            >
                              {isDep ? "+" : "-"} {formatBRL(m.amount_cents)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* SECTION 3: GLOBAL CAIXINHAS MOVEMENT HISTORY */}
      {goalMovements.length > 0 && (
        <div className="fw-card flex flex-col gap-3 p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-[14px] font-bold">Histórico Geral das Caixinhas</h2>
            <span className="text-[11px]" style={{ color: "var(--fw-text-muted)" }}>
              Últimas {goalMovements.length} movimentações
            </span>
          </div>
          <div className="flex flex-col gap-1.5">
            {goalMovements.slice(0, 10).map((m) => {
              const isDep = m.kind === "deposit";
              return (
                <div
                  key={m.id}
                  className="flex items-center justify-between gap-3 rounded-lg px-3.5 py-2"
                  style={{ backgroundColor: "var(--fw-bg-elevated)" }}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg"
                      style={{
                        backgroundColor: isDep
                          ? "var(--fw-status-income-bg)"
                          : "var(--fw-status-warning-bg)",
                        color: isDep ? "var(--fw-status-income)" : "var(--fw-status-warning)",
                      }}
                    >
                      {isDep ? <ArrowUpRight size={14} /> : <ArrowDownLeft size={14} />}
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-[12px] font-semibold">
                        {m.goal_name}{" "}
                        <span
                          className="font-normal"
                          style={{ color: "var(--fw-text-secondary)" }}
                        >
                          · {m.note || (isDep ? "Depósito" : "Retirada")}
                        </span>
                      </div>
                      <div className="font-mono-num text-[10px]" style={{ color: "var(--fw-text-muted)" }}>
                        {formatDateShort(m.date)}
                      </div>
                    </div>
                  </div>
                  <span
                    className="font-mono-num shrink-0 text-[12.5px] font-bold"
                    style={{
                      color: isDep ? "var(--fw-status-income)" : "var(--fw-status-warning)",
                    }}
                  >
                    {isDep ? "+ " : "- "}
                    {formatBRL(m.amount_cents)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
