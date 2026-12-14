# FinWise — Controle Financeiro Pessoal (Desktop Local-First)

Aplicativo desktop ultrarrápido de finanças pessoais construído com **Rust + Tauri v2**, **SQLite local** e **React + TypeScript + Tailwind CSS**.

## Principais Funcionalidades

- **100% Local & Privado (Sem Login / Sem Nuvem):** Todos os dados ficam salvos localmente em SQLite na sua máquina.
- **Múltiplos Perfis Locais na Mesma Máquina:** Crie perfis separados para diferentes pessoas ou contextos (ex.: *Pessoal*, *Outra Pessoa*, *Casa/Casal*), cada um com seu próprio arquivo `.db` isolado e troca em 1 clique.
- **Evolução do Mês (Início → Final):** Acompanhe exatamente o saldo do dia 01 do mês, todas as entradas, todas as saídas, o saldo final consolidado e a taxa de poupança.
- **Lançamentos Rápidos (`Ctrl+N`):** Receitas, despesas, transferências entre contas, compras parceladas (gerando parcelas futuras automaticamente) e marcação de gastos recorrentes.
- **Cartões & Faturas Seguros:** Cadastre cartões usando **apenas apelido + últimos 4 dígitos** (nunca pedimos número completo, validade ou CVV), com projeção das próximas 3 faturas e pagamento de fatura em 1 clique.
- **Orçamentos, Metas & Assinaturas:** Tetos mensais por categoria com semáforo, caixinhas/metas financeiras e custo mensal/anual consolidado de assinaturas.
- **Relatórios & Patrimônio:** Evolução patrimonial mês a mês, regra 50/30/20, origem das receitas e exportação local em **CSV** e **Backup JSON**.
- **3 Temas Nativos:** **Light**, **Dark** e **Blackout OLED (`#000000`)**.

## Como Rodar em Desenvolvimento

```bash
npm install
npm run tauri dev
```

## Como Gerar o Instalador Desktop (.exe / .msi)

```bash
npm run tauri build
```

## Atalhos de Teclado

- `Ctrl + N` — Abrir modal de Novo Lançamento
- `Ctrl + K` — Focar busca global
- `Esc` — Fechar modais
