import type {
  BudgetsAndGoalsView,
  CardInvoiceView,
  DashboardSummary,
  ReportsSummary,
} from "../types";
import { formatBRL } from "./format";

export interface SmartInsight {
  id: string;
  tone: "economy" | "alert" | "praise" | "focus";
  title: string;
  detail: string;
}

export function generateSmartInsights(params: {
  dashboard: DashboardSummary | null;
  budgets: BudgetsAndGoalsView | null;
  cards: CardInvoiceView[];
  reports: ReportsSummary | null;
}): SmartInsight[] {
  const { dashboard, budgets, cards, reports } = params;
  const tips: SmartInsight[] = [];

  if (!dashboard || !dashboard.has_any_transactions) {
    return [
      {
        id: "start-guide",
        tone: "focus",
        title: "Comece registrando sua renda e gastos fixos",
        detail:
          "Assim que você lançar suas entradas e despesas, o FinWise analisa automaticamente onde você pode economizar e atingir suas metas mais rápido.",
      },
    ];
  }

  // 1. Over-budget or near-limit category alerts
  if (budgets) {
    const exceeded = budgets.categories.filter(
      (c) => c.budget_limit_cents > 0 && c.spent_cents > c.budget_limit_cents
    );
    if (exceeded.length > 0) {
      const top = exceeded[0];
      const over = top.spent_cents - top.budget_limit_cents;
      tips.push({
        id: `over-${top.category_id}`,
        tone: "alert",
        title: `Teto ultrapassado em ${top.name}`,
        detail: `Você passou ${formatBRL(over)} do limite planejado (${formatBRL(top.budget_limit_cents)}). Segurar novos gastos nesta área ajuda a manter o fechamento do mês positivo.`,
      });
    } else {
      const warning = budgets.categories.find(
        (c) => c.budget_limit_cents > 0 && c.share_pct >= 80 && c.share_pct < 100
      );
      if (warning) {
        const left = warning.budget_limit_cents - warning.spent_cents;
        tips.push({
          id: `warn-${warning.category_id}`,
          tone: "focus",
          title: `Atenção ao limite de ${warning.name}`,
          detail: `Você já utilizou ${Math.round(warning.share_pct)}% do orçamento definido. Ainda restam ${formatBRL(left)} para o restante do mês.`,
        });
      }
    }

    // 2. Recurring subscriptions annual impact
    if (budgets.recurring_monthly_cents >= 15_000) {
      tips.push({
        id: "subs-annual",
        tone: "economy",
        title: `Assinaturas somam ${formatBRL(budgets.recurring_annual_cents)} por ano`,
        detail: `Seus gastos recorrentes custam ${formatBRL(budgets.recurring_monthly_cents)}/mês. Revisar 1 ou 2 serviços pouco usados pode liberar mais de ${formatBRL(Math.round(budgets.recurring_annual_cents * 0.25))}/ano.`,
      });
    }
  }

  // 3. Top spending concentration
  if (dashboard.category_spending.length > 0 && dashboard.total_expense_cents > 0) {
    const topCat = dashboard.category_spending[0];
    if (topCat.share_pct >= 38) {
      tips.push({
        id: "top-concentration",
        tone: "focus",
        title: `${topCat.name} concentra ${topCat.share_pct.toFixed(0)}% das saídas`,
        detail: `Esta é sua maior fatia de gastos no mês (${formatBRL(topCat.spent_cents)}). Reduzir 10% nessa área economizaria ${formatBRL(Math.round(topCat.spent_cents * 0.1))} imediatamente.`,
      });
    }
  }

  // 4. Future credit card installment load
  const future3m = cards.reduce(
    (s, c) => s + c.future_projections.reduce((fs, fp) => fs + fp.total_cents, 0),
    0
  );
  if (future3m > 0 && dashboard.total_income_cents > 0 && future3m > dashboard.total_income_cents * 0.25) {
    tips.push({
      id: "future-installments",
      tone: "alert",
      title: `Parcelas futuras somam ${formatBRL(future3m)} nos próximos 3 meses`,
      detail:
        "Prefira compras à vista enquanto quita os parcelamentos ativos para manter sua folga mensal livre.",
    });
  }

  // 5. Savings rate / 50-30-20 coaching
  if (dashboard.total_income_cents > 0) {
    if (dashboard.savings_rate_pct >= 25) {
      tips.push({
        id: "great-savings",
        tone: "praise",
        title: `Excelente taxa de poupança (${dashboard.savings_rate_pct.toFixed(1)}%)`,
        detail: `Você está guardando ${formatBRL(dashboard.net_month_cents)} neste mês — acima da referência de 20%. Considere direcionar parte do excedente para sua meta principal.`,
      });
    } else if (dashboard.savings_rate_pct < 15) {
      const idealSave = Math.round(dashboard.total_income_cents * 0.2);
      const gap = Math.max(0, idealSave - Math.max(0, dashboard.net_month_cents));
      tips.push({
        id: "boost-savings",
        tone: "economy",
        title: "Oportunidade para elevar sua reserva para 20%",
        detail: `Reduzindo ${formatBRL(gap)} em gastos não essenciais (lazer, delivery ou compras), você atinge o patamar ideal de economia mensal.`,
      });
    }
  }

  // 6. Pending bills reminder
  if (dashboard.pending_expense_cents > 0) {
    tips.push({
      id: "pending-reminder",
      tone: "focus",
      title: `${formatBRL(dashboard.pending_expense_cents)} em pagamentos pendentes no mês`,
      detail:
        "Reserve esse valor no saldo atual. Ao marcar cada conta como Paga, seu saldo e relatórios são atualizados na hora.",
    });
  }

  if (reports && reports.wants_pct > 32) {
    tips.push({
      id: "wants-rule",
      tone: "economy",
      title: `Estilo de vida em ${reports.wants_pct.toFixed(0)}% da renda (ideal ≤ 30%)`,
      detail:
        "Concentrar pequenos cortes em desejos e compras por impulso é a forma mais rápida de equilibrar sua regra 50/30/20 sem perder qualidade de vida.",
    });
  }

  return tips.slice(0, 4);
}
