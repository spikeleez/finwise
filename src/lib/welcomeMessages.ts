import type { DashboardSummary } from "../types";
import { formatBRL } from "./format";

export interface WelcomeMessage {
  greeting: string;
  headline: string;
  tip: string;
  tone: "positive" | "encourage" | "focus" | "fresh";
  badge: string;
}

function getTimeGreeting(): string {
  const h = new Date().getHours();
  if (h >= 5 && h < 12) return "Bom dia";
  if (h >= 12 && h < 18) return "Boa tarde";
  return "Boa noite";
}

export function pickWelcomeMessage(
  profileName: string,
  summary: DashboardSummary | null,
  totalCaixinhasCents: number,
  seed: number
): WelcomeMessage {
  const firstName = profileName.trim().split(/\s+/)[0] || "por aqui";
  const greeting = `${getTimeGreeting()}, ${firstName}!`;

  if (!summary || !summary.has_any_transactions) {
    const freshPool = [
      {
        headline: "Um novo começo para a sua tranquilidade financeira.",
        tip: "Comece registrando seu salário fixo ou seus primeiros gastos do mês para destravar projeções e metas.",
        badge: "Início de jornada",
      },
      {
        headline: "Pequenos registros diários constroem grandes conquistas.",
        tip: "Adicione suas contas e crie uma caixinha para um objetivo especial — acompanhar tudo fica muito mais leve.",
        badge: "Primeiro passo",
      },
      {
        headline: "Seu painel financeiro está pronto para trabalhar por você.",
        tip: "Cadastre seu método de pagamento padrão (como PIX) nas Configurações para lançar gastos em segundos.",
        badge: "Tudo pronto",
      },
    ];
    const picked = freshPool[seed % freshPool.length];
    return { greeting, ...picked, tone: "fresh" };
  }

  const net = summary.net_month_cents;
  const savingsRate = summary.savings_rate_pct;
  const pendingExp = summary.pending_expense_cents;
  const topCat = summary.category_spending[0];

  // State 1: Thriving (high savings rate & positive balance)
  if (net > 0 && savingsRate >= 20) {
    const pool = [
      {
        headline: `Excelente ritmo! Você já economizou ${savingsRate.toFixed(0)}% da sua renda neste mês.`,
        tip:
          totalCaixinhasCents > 0
            ? `Você já acumula ${formatBRL(totalCaixinhasCents)} nas caixinhas. Que tal destinar parte do saldo livre de ${formatBRL(net)} para acelerar seu próximo sonho?`
            : `Com ${formatBRL(net)} sobrando no mês, é um ótimo momento para criar uma caixinha de reserva ou viagem.`,
        badge: "Ritmo exemplar",
      },
      {
        headline: `Seu dinheiro está rendendo tranquilidade: saldo mensal positivo de ${formatBRL(net)}.`,
        tip: "Manter sua poupança acima de 20% coloca você muito à frente na construção de patrimônio. Continue firme!",
        badge: "Mês no azul",
      },
      {
        headline: "Disciplina que aparece nos números!",
        tip: `Você segurou bem os gastos e preservou ${formatBRL(net)} até agora. Revisar assinaturas pouco usadas pode turbinar ainda mais esse resultado.`,
        badge: "Evolução forte",
      },
    ];
    const picked = pool[seed % pool.length];
    return { greeting, ...picked, tone: "positive" };
  }

  // State 2: Deficit / tight month
  if (net < 0) {
    const pool = [
      {
        headline: "Mês apertado, mas totalmente contornável com ajustes rápidos.",
        tip: topCat
          ? `Sua maior área de gasto hoje é "${topCat.name}" (${formatBRL(topCat.spent_cents)}). Focar em reduzir pequenos gastos por lá já vira o jogo.`
          : "Revise os gastos variáveis dos próximos dias e priorize apenas o essencial até a próxima entrada.",
        badge: "Foco no equilíbrio",
      },
      {
        headline: "Consciência é metade do caminho para virar o mês no azul.",
        tip: "Acompanhar cada saída evita surpresas na fatura. Tente segurar compras parceladas novas nesta semana.",
        badge: "Ajuste inteligente",
      },
      {
        headline: `Saídas superaram as entradas em ${formatBRL(Math.abs(net))} até o momento.`,
        tip:
          summary.pending_income_cents > 0
            ? `Lembre-se: você ainda tem ${formatBRL(summary.pending_income_cents)} em receitas pendentes para entrar neste mês.`
            : "Defina limites por área em Orçamentos & Metas para ganhar previsibilidade já no próximo mês.",
        badge: "Atenção amigável",
      },
    ];
    const picked = pool[seed % pool.length];
    return { greeting, ...picked, tone: "focus" };
  }

  // State 3: Positive, with pending bills or room to save more
  const pool = [
    {
      headline: `Você está no positivo em ${formatBRL(net)} — cada escolha consciente conta!`,
      tip:
        pendingExp > 0
          ? `Fique de olho: ainda há ${formatBRL(pendingExp)} em pagamentos pendentes no mês. Reservar esse valor garante zero sustos.`
          : "Separar um valor fixo para suas caixinhas assim que o salário cai facilita muito bater suas metas.",
      badge: "No caminho certo",
    },
    {
      headline: "Constância vence intensidade nas finanças pessoais.",
      tip: topCat
        ? `"${topCat.name}" representa ${topCat.share_pct.toFixed(0)}% dos seus gastos no mês. Economizar 10% nessa área já vira um ótimo aporte extra.`
        : "Dê uma olhada nas previsões dos próximos 4 meses em Relatórios para planejar compras maiores com calma.",
      badge: "Progresso constante",
    },
    {
      headline: "Ótimo trabalho mantendo suas finanças organizadas!",
      tip:
        totalCaixinhasCents > 0
          ? `Suas caixinhas já somam ${formatBRL(totalCaixinhasCents)}. Mesmo pequenos aportes semanais fazem diferença gigante no fim do ano.`
          : "Experimente criar uma caixinha para viagem, férias ou reserva — ver a barra encher motiva muito!",
      badge: "Incentivo do dia",
    },
  ];
  const picked = pool[seed % pool.length];
  return { greeting, ...picked, tone: "encourage" };
}
