import { AnimatePresence, motion } from "framer-motion";
import {
  LayoutDashboard,
  ArrowUpDown,
  CreditCard,
  Target,
  TrendingUp,
  ArrowRight,
  ArrowLeft,
  Check,
  X,
} from "lucide-react";
import type { NavTab } from "../types";

export interface TutorialStep {
  tab: NavTab;
  title: string;
  subtitle: string;
  bullets: string[];
  icon: typeof LayoutDashboard;
}

const STEPS: TutorialStep[] = [
  {
    tab: "dashboard",
    title: "1. Visão Geral & Evolução do Mês",
    subtitle: "Seu painel central de clareza financeira.",
    bullets: [
      "Acompanhe a faixa de Evolução do Mês: Saldo inicial + Entradas − Saídas = Saldo Final.",
      "Receba Sugestões Inteligentes automáticas de onde economizar e equilibrar gastos.",
      "Use o seletor no topo para navegar entre meses e o botão Imprimir/PDF quando quiser uma cópia física.",
    ],
    icon: LayoutDashboard,
  },
  {
    tab: "transactions",
    title: "2. Lançamentos, Notas & Marcas Automáticas",
    subtitle: "Registre tudo em segundos com Ctrl+N.",
    bullets: [
      "Ao digitar Netflix, Claude, Amazon Prime, Mercado Livre, Discord, iFood ou Uber, o ícone do serviço aparece automaticamente.",
      "Adicione notas em qualquer pagamento e encontre-as depois pela barra de busca.",
      "Clique no selo Pago / Pendente para alternar o status — seus ganhos, gastos e saldo atualizam na hora.",
    ],
    icon: ArrowUpDown,
  },
  {
    tab: "cards",
    title: "3. Cartões & Faturas sem Dados Sensíveis",
    subtitle: "Controle limites e parcelas futuras com tranquilidade.",
    bullets: [
      "Cadastre seus cartões apenas com um apelido e os últimos 4 dígitos para localização.",
      "Compras parceladas geram automaticamente a projeção das próximas 3 faturas.",
      "Clique em Pagar Fatura para quitar o mês inteiro em 1 clique.",
    ],
    icon: CreditCard,
  },
  {
    tab: "budgets",
    title: "4. Orçamentos & Metas do Seu Jeito",
    subtitle: "Você escolhe quanto quer gastar em cada área.",
    bullets: [
      "Monte seu próprio orçamento escolhendo as categorias e o limite mensal que faz sentido para sua realidade.",
      "Crie Metas e Caixinhas (Reserva de Emergência, Viagem, Trocar PC) e registre aportes quando quiser.",
      "Veja o custo mensal e anual consolidado das suas assinaturas recorrentes.",
    ],
    icon: Target,
  },
  {
    tab: "reports",
    title: "5. Relatórios, Perfis & Backup",
    subtitle: "Evolução patrimonial e múltiplos perfis protegidos.",
    bullets: [
      "Acompanhe a evolução do seu patrimônio mês a mês e sua saúde financeira pela Regra 50/30/20.",
      "Clique no seu avatar no topo da barra lateral para criar novos perfis (ex.: outra pessoa ou casa) com senha opcional.",
      "Exporte ou imprima seus relatórios sempre que precisar.",
    ],
    icon: TrendingUp,
  },
];

interface TutorialOverlayProps {
  open: boolean;
  stepIndex: number;
  onChangeStep: (nextIndex: number, targetTab: NavTab) => void;
  onFinish: () => void;
}

export function TutorialOverlay({
  open,
  stepIndex,
  onChangeStep,
  onFinish,
}: TutorialOverlayProps) {
  const step = STEPS[stepIndex] ?? STEPS[0];
  const Icon = step.icon;
  const isLast = stepIndex === STEPS.length - 1;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="pointer-events-none fixed inset-0 z-40 flex items-end justify-end p-6"
        >
          <motion.div
            key={stepIndex}
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 420, damping: 32 }}
            className="pointer-events-auto w-full max-w-[440px] rounded-2xl p-5"
            style={{
              backgroundColor: "var(--fw-bg-surface)",
              border: "1.5px solid var(--fw-accent-primary)",
              boxShadow: "var(--fw-shadow-modal)",
            }}
          >
            <div className="mb-3 flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                  style={{
                    backgroundColor: "var(--fw-accent-primary-soft)",
                    color: "var(--fw-accent-primary)",
                  }}
                >
                  <Icon size={18} />
                </div>
                <div>
                  <div
                    className="text-[10px] font-bold tracking-wider uppercase"
                    style={{ color: "var(--fw-accent-primary)" }}
                  >
                    TUTORIAL GUIADO · PASSO {stepIndex + 1} DE {STEPS.length}
                  </div>
                  <h3 className="text-[15px] font-bold leading-snug">{step.title}</h3>
                </div>
              </div>
              <button
                type="button"
                onClick={onFinish}
                title="Fechar tutorial"
                className="rounded-lg p-1 opacity-60 hover:opacity-100 cursor-pointer"
                style={{ color: "var(--fw-text-secondary)" }}
              >
                <X size={16} />
              </button>
            </div>

            <p className="mb-3 text-[12px]" style={{ color: "var(--fw-text-secondary)" }}>
              {step.subtitle}
            </p>

            <ul className="mb-4 flex flex-col gap-2 text-[12px] leading-relaxed">
              {step.bullets.map((b) => (
                <li key={b} className="flex items-start gap-2">
                  <span
                    className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: "var(--fw-accent-primary)" }}
                  />
                  <span>{b}</span>
                </li>
              ))}
            </ul>

            {/* Progress dots */}
            <div className="flex items-center justify-between pt-1">
              <div className="flex items-center gap-1.5">
                {STEPS.map((s, idx) => (
                  <button
                    key={s.tab}
                    type="button"
                    onClick={() => onChangeStep(idx, s.tab)}
                    className="h-2 rounded-full transition-all cursor-pointer"
                    style={{
                      width: idx === stepIndex ? 20 : 8,
                      backgroundColor:
                        idx === stepIndex
                          ? "var(--fw-accent-primary)"
                          : "var(--fw-border-strong)",
                    }}
                  />
                ))}
              </div>

              <div className="flex items-center gap-2">
                {stepIndex > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      onChangeStep(stepIndex - 1, STEPS[stepIndex - 1].tab)
                    }
                    className="fw-btn-secondary flex items-center gap-1 px-3 py-1.5 text-[12px] cursor-pointer"
                  >
                    <ArrowLeft size={13} />
                    <span>Anterior</span>
                  </button>
                )}

                {isLast ? (
                  <button
                    type="button"
                    onClick={onFinish}
                    className="fw-btn-primary flex items-center gap-1.5 px-4 py-1.5 text-[12px] cursor-pointer"
                  >
                    <Check size={14} />
                    <span>Concluir</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      onChangeStep(stepIndex + 1, STEPS[stepIndex + 1].tab)
                    }
                    className="fw-btn-primary flex items-center gap-1.5 px-4 py-1.5 text-[12px] cursor-pointer"
                  >
                    <span>Próximo</span>
                    <ArrowRight size={13} />
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
