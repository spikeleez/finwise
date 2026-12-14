export interface BrandMeta {
  id: string;
  label: string;
  bg: string;
  fg: string;
  keywords: string[];
  glyph: string;
}

export const KNOWN_BRANDS: BrandMeta[] = [
  { id: "netflix", label: "Netflix", bg: "#E50914", fg: "#FFFFFF", keywords: ["netflix"], glyph: "N" },
  { id: "claude", label: "Claude", bg: "#D97757", fg: "#FFFFFF", keywords: ["claude", "anthropic"], glyph: "✳" },
  { id: "chatgpt", label: "ChatGPT / OpenAI", bg: "#10A37F", fg: "#FFFFFF", keywords: ["chatgpt", "openai", "gpt"], glyph: "◎" },
  { id: "amazon", label: "Amazon / Prime", bg: "#FF9900", fg: "#111827", keywords: ["amazon", "prime video", "kindle", "aws"], glyph: "a" },
  { id: "discord", label: "Discord", bg: "#5865F2", fg: "#FFFFFF", keywords: ["discord", "nitro"], glyph: "D" },
  { id: "mercadolivre", label: "Mercado Livre", bg: "#FFE600", fg: "#1F2937", keywords: ["mercado livre", "mercadolivre", "meli", "mercado pago"], glyph: "ML" },
  { id: "facebook", label: "Facebook / Meta", bg: "#1877F2", fg: "#FFFFFF", keywords: ["facebook", "meta ads", "face"], glyph: "f" },
  { id: "instagram", label: "Instagram", bg: "#E1306C", fg: "#FFFFFF", keywords: ["instagram", "insta"], glyph: "IG" },
  { id: "spotify", label: "Spotify", bg: "#1DB954", fg: "#FFFFFF", keywords: ["spotify"], glyph: "♪" },
  { id: "youtube", label: "YouTube", bg: "#FF0000", fg: "#FFFFFF", keywords: ["youtube", "yt premium"], glyph: "▶" },
  { id: "ifood", label: "iFood", bg: "#EA1D2C", fg: "#FFFFFF", keywords: ["ifood", "i food"], glyph: "iF" },
  { id: "uber", label: "Uber", bg: "#111111", fg: "#FFFFFF", keywords: ["uber", "uber eats"], glyph: "U" },
  { id: "99", label: "99App", bg: "#FACC15", fg: "#111827", keywords: ["99pop", "99taxi", "99 app", "99food"], glyph: "99" },
  { id: "disney", label: "Disney+", bg: "#113CCF", fg: "#FFFFFF", keywords: ["disney", "star+"], glyph: "D+" },
  { id: "hbo", label: "Max / HBO", bg: "#002BE7", fg: "#FFFFFF", keywords: ["hbo", "max "], glyph: "M" },
  { id: "apple", label: "Apple / iCloud", bg: "#1F2937", fg: "#FFFFFF", keywords: ["apple", "icloud", "app store"], glyph: "" },
  { id: "google", label: "Google / One", bg: "#4285F4", fg: "#FFFFFF", keywords: ["google", "gsuite", "play store"], glyph: "G" },
  { id: "steam", label: "Steam", bg: "#1B2838", fg: "#66C0F4", keywords: ["steam", "valve"], glyph: "S" },
  { id: "playstation", label: "PlayStation", bg: "#003791", fg: "#FFFFFF", keywords: ["playstation", "psn", "ps plus"], glyph: "PS" },
  { id: "xbox", label: "Xbox / Game Pass", bg: "#107C10", fg: "#FFFFFF", keywords: ["xbox", "game pass", "gamepass"], glyph: "X" },
  { id: "twitch", label: "Twitch", bg: "#9146FF", fg: "#FFFFFF", keywords: ["twitch"], glyph: "Tw" },
  { id: "shopee", label: "Shopee", bg: "#EE4D2D", fg: "#FFFFFF", keywords: ["shopee"], glyph: "Sh" },
  { id: "github", label: "GitHub", bg: "#24292F", fg: "#FFFFFF", keywords: ["github", "copilot"], glyph: "GH" },
  { id: "figma", label: "Figma", bg: "#A259FF", fg: "#FFFFFF", keywords: ["figma"], glyph: "Fi" },
  { id: "nubank", label: "Nubank", bg: "#820AD1", fg: "#FFFFFF", keywords: ["nubank", "nu "], glyph: "Nu" },
  { id: "inter", label: "Inter", bg: "#FF7A00", fg: "#FFFFFF", keywords: ["banco inter", "inter "], glyph: "In" },
];

export function detectBrandId(text: string): string | null {
  const lower = text.toLowerCase();
  for (const b of KNOWN_BRANDS) {
    if (b.keywords.some((kw) => lower.includes(kw))) {
      return b.id;
    }
  }
  return null;
}

export function getBrandById(id: string | null | undefined): BrandMeta | null {
  if (!id) return null;
  return KNOWN_BRANDS.find((b) => b.id === id) ?? null;
}

export function BrandBadge({
  serviceIcon,
  description,
  fallbackColor = "#6366F1",
  size = 32,
}: {
  serviceIcon?: string | null;
  description?: string;
  fallbackColor?: string;
  size?: number;
}) {
  const resolvedId = serviceIcon || (description ? detectBrandId(description) : null);
  const brand = getBrandById(resolvedId);

  if (!brand) {
    return (
      <div
        className="flex shrink-0 items-center justify-center rounded-full"
        style={{
          width: size,
          height: size,
          backgroundColor: `${fallbackColor}22`,
        }}
      >
        <span
          className="rounded-full"
          style={{
            width: Math.max(8, Math.round(size * 0.32)),
            height: Math.max(8, Math.round(size * 0.32)),
            backgroundColor: fallbackColor,
          }}
        />
      </div>
    );
  }

  return (
    <div
      className="flex shrink-0 items-center justify-center rounded-lg font-extrabold select-none shadow-xs"
      style={{
        width: size,
        height: size,
        backgroundColor: brand.bg,
        color: brand.fg,
        fontSize: brand.glyph.length > 1 ? Math.round(size * 0.36) : Math.round(size * 0.48),
        letterSpacing: "-0.03em",
      }}
      title={brand.label}
    >
      {brand.glyph}
    </div>
  );
}
