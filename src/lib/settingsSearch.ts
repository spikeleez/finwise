export type SettingsCategoryId =
  | "appearance"
  | "particles_motion"
  | "payment"
  | "profiles_data"
  | "updates";

export interface SettingsSearchEntry {
  id: string;
  category: SettingsCategoryId;
  categoryLabel: string;
  title: string;
  description: string;
  keywords: string[];
}

export const SETTINGS_SEARCH_INDEX: SettingsSearchEntry[] = [
  {
    id: "palette",
    category: "appearance",
    categoryLabel: "Aparência & Cores",
    title: "Paleta de Cores & Gradiente",
    description: "Oceano Safira, Esmeralda, Violeta, Âmbar, Grafite e intensidade do gradiente",
    keywords: ["cor", "cores", "paleta", "gradiente", "oceano", "safira", "esmeralda", "violeta", "aparencia", "tema"],
  },
  {
    id: "density",
    category: "appearance",
    categoryLabel: "Aparência & Cores",
    title: "Espaçamento & Densidade",
    description: "Escolha entre Compacto, Elegante ou Espaçoso para padding e margens dos cards",
    keywords: ["espacamento", "densidade", "compacto", "elegante", "espacoso", "padding", "margin", "card", "tamanho"],
  },
  {
    id: "surface",
    category: "appearance",
    categoryLabel: "Aparência & Cores",
    title: "Vidro Fosco, Brilho & Spotlight",
    description: "Glassmorphism nos cards, brilho ambiente no topo e realce luminoso no mouse",
    keywords: ["vidro", "glass", "brilho", "glow", "spotlight", "efeito", "acabamento"],
  },
  {
    id: "particles",
    category: "particles_motion",
    categoryLabel: "Partículas & Rolagem",
    title: "Partículas Constelação",
    description: "Ligar/desligar constelação no fundo, intensidade (Sutil, Médio, Intenso) e reação ao cursor",
    keywords: ["particulas", "constelacao", "estrelas", "fundo", "cursor", "efeitos", "intenso"],
  },
  {
    id: "motion_scroll",
    category: "particles_motion",
    categoryLabel: "Partículas & Rolagem",
    title: "Animações, Rolagem Elástica & Zoom",
    description: "Perfil de animações, rolagem suave elástica, zoom da tela e barra de progresso",
    keywords: ["animacao", "animacoes", "motion", "scroll", "rolagem", "elastico", "suave", "zoom", "tela", "barra", "progresso"],
  },
  {
    id: "payment_default",
    category: "payment",
    categoryLabel: "Pagamento Padrão",
    title: "Método de Pagamento Padrão",
    description: "PIX, Crédito, Débito, Dinheiro, Boleto, conta padrão e cartão padrão",
    keywords: ["pagamento", "padrao", "pix", "credito", "debito", "boleto", "conta", "cartao", "selo"],
  },
  {
    id: "profiles_tutorial",
    category: "profiles_data",
    categoryLabel: "Perfis, Guia & Dados",
    title: "Perfis, Senhas & Guia Rápido",
    description: "Gerenciar perfis, trocar avatar, definir senha e rever o Guia Rápido / Tutorial",
    keywords: ["perfil", "perfis", "senha", "avatar", "guia", "rapido", "tutorial", "ajuda", "boas vindas"],
  },
  {
    id: "backup_export",
    category: "profiles_data",
    categoryLabel: "Perfis, Guia & Dados",
    title: "Backup, Restauração & Exportar CSV",
    description: "Exportar ou restaurar backup JSON, exportar extrato CSV e dados de exemplo",
    keywords: ["backup", "restaurar", "exportar", "importar", "csv", "json", "dados", "exemplo", "demo"],
  },
  {
    id: "updates",
    category: "updates",
    categoryLabel: "Atualizações",
    title: "Atualizações do Aplicativo",
    description: "Verificar novas versões, hotfixes e versão instalada do FinWise",
    keywords: ["atualizacao", "atualizacoes", "update", "versao", "hotfix", "release"],
  },
];

function normalize(str: string): string {
  return str
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export function searchSettings(query: string): SettingsSearchEntry[] {
  const q = normalize(query.trim());
  if (!q) return [];
  return SETTINGS_SEARCH_INDEX.filter(
    (entry) =>
      normalize(entry.title).includes(q) ||
      normalize(entry.description).includes(q) ||
      normalize(entry.categoryLabel).includes(q) ||
      entry.keywords.some((k) => normalize(k).includes(q))
  );
}
