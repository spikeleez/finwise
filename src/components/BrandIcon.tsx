import type { ComponentType } from "react";
import {
  siAirbnb,
  siAliexpress,
  siApple,
  siClaude,
  siCrunchyroll,
  siDiscord,
  siFacebook,
  siFigma,
  siGithub,
  siGoogle,
  siIfood,
  siInstagram,
  siMax,
  siMercadopago,
  siNetflix,
  siNotion,
  siNubank,
  siPicpay,
  siPlaystation,
  siShopee,
  siSpotify,
  siSteam,
  siTwitch,
  siUber,
  siWhatsapp,
  siYoutube,
  type SimpleIcon,
} from "simple-icons";
import { FaAmazon, FaXbox } from "react-icons/fa6";
import { RiOpenaiFill } from "react-icons/ri";
import { BsNintendoSwitch } from "react-icons/bs";
import { TbBrandDisney } from "react-icons/tb";

export interface BrandMeta {
  id: string;
  label: string;
  bg: string;
  fg: string;
  keywords: string[];
  simpleIcon?: SimpleIcon;
  reactIcon?: ComponentType<{ size?: number; color?: string }>;
}

export const KNOWN_BRANDS: BrandMeta[] = [
  {
    id: "apple",
    label: "Apple / iCloud",
    bg: "#18181B",
    fg: "#FFFFFF",
    keywords: ["apple", "icloud", "app store", "iphone", "macbook", "ipad", "apple tv", "apple music"],
    simpleIcon: siApple,
  },
  {
    id: "amazon",
    label: "Amazon / Prime",
    bg: "#FF9900",
    fg: "#111827",
    keywords: ["amazon", "prime video", "amazon prime", "kindle", "aws"],
    reactIcon: FaAmazon,
  },
  {
    id: "playstation",
    label: "PlayStation",
    bg: "#003791",
    fg: "#FFFFFF",
    keywords: ["playstation", "psn", "ps plus", "ps5", "ps4", "sony playstation"],
    simpleIcon: siPlaystation,
  },
  {
    id: "ifood",
    label: "iFood",
    bg: "#EA1D2C",
    fg: "#FFFFFF",
    keywords: ["ifood", "i food", "clube ifood"],
    simpleIcon: siIfood,
  },
  {
    id: "netflix",
    label: "Netflix",
    bg: "#E50914",
    fg: "#FFFFFF",
    keywords: ["netflix"],
    simpleIcon: siNetflix,
  },
  {
    id: "claude",
    label: "Claude",
    bg: "#D97757",
    fg: "#FFFFFF",
    keywords: ["claude", "anthropic"],
    simpleIcon: siClaude,
  },
  {
    id: "chatgpt",
    label: "ChatGPT / OpenAI",
    bg: "#10A37F",
    fg: "#FFFFFF",
    keywords: ["chatgpt", "openai", "gpt"],
    reactIcon: RiOpenaiFill,
  },
  {
    id: "discord",
    label: "Discord",
    bg: "#5865F2",
    fg: "#FFFFFF",
    keywords: ["discord", "nitro"],
    simpleIcon: siDiscord,
  },
  {
    id: "mercadolivre",
    label: "Mercado Livre / Pago",
    bg: "#009EE3",
    fg: "#FFFFFF",
    keywords: ["mercado livre", "mercadolivre", "meli", "mercado pago", "mercadopago"],
    simpleIcon: siMercadopago,
  },
  {
    id: "spotify",
    label: "Spotify",
    bg: "#1DB954",
    fg: "#FFFFFF",
    keywords: ["spotify"],
    simpleIcon: siSpotify,
  },
  {
    id: "youtube",
    label: "YouTube",
    bg: "#FF0000",
    fg: "#FFFFFF",
    keywords: ["youtube", "yt premium", "youtube music"],
    simpleIcon: siYoutube,
  },
  {
    id: "uber",
    label: "Uber",
    bg: "#111111",
    fg: "#FFFFFF",
    keywords: ["uber", "uber eats", "uber one"],
    simpleIcon: siUber,
  },
  {
    id: "steam",
    label: "Steam",
    bg: "#1B2838",
    fg: "#FFFFFF",
    keywords: ["steam", "valve"],
    simpleIcon: siSteam,
  },
  {
    id: "xbox",
    label: "Xbox / Game Pass",
    bg: "#107C10",
    fg: "#FFFFFF",
    keywords: ["xbox", "game pass", "gamepass"],
    reactIcon: FaXbox,
  },
  {
    id: "nintendo",
    label: "Nintendo",
    bg: "#E60012",
    fg: "#FFFFFF",
    keywords: ["nintendo", "switch", "eshop"],
    reactIcon: BsNintendoSwitch,
  },
  {
    id: "disney",
    label: "Disney+",
    bg: "#113CCF",
    fg: "#FFFFFF",
    keywords: ["disney", "star+"],
    reactIcon: TbBrandDisney,
  },
  {
    id: "hbo",
    label: "Max / HBO",
    bg: "#002BE7",
    fg: "#FFFFFF",
    keywords: ["hbo", "max ", "hbomax"],
    simpleIcon: siMax,
  },
  {
    id: "crunchyroll",
    label: "Crunchyroll",
    bg: "#F47521",
    fg: "#FFFFFF",
    keywords: ["crunchyroll"],
    simpleIcon: siCrunchyroll,
  },
  {
    id: "twitch",
    label: "Twitch",
    bg: "#9146FF",
    fg: "#FFFFFF",
    keywords: ["twitch"],
    simpleIcon: siTwitch,
  },
  {
    id: "facebook",
    label: "Facebook / Meta",
    bg: "#0866FF",
    fg: "#FFFFFF",
    keywords: ["facebook", "meta ads", "face"],
    simpleIcon: siFacebook,
  },
  {
    id: "instagram",
    label: "Instagram",
    bg: "#E1306C",
    fg: "#FFFFFF",
    keywords: ["instagram", "insta"],
    simpleIcon: siInstagram,
  },
  {
    id: "whatsapp",
    label: "WhatsApp",
    bg: "#25D366",
    fg: "#FFFFFF",
    keywords: ["whatsapp", "whats"],
    simpleIcon: siWhatsapp,
  },
  {
    id: "shopee",
    label: "Shopee",
    bg: "#EE4D2D",
    fg: "#FFFFFF",
    keywords: ["shopee"],
    simpleIcon: siShopee,
  },
  {
    id: "aliexpress",
    label: "AliExpress",
    bg: "#E62E04",
    fg: "#FFFFFF",
    keywords: ["aliexpress", "ali express"],
    simpleIcon: siAliexpress,
  },
  {
    id: "google",
    label: "Google / One",
    bg: "#4285F4",
    fg: "#FFFFFF",
    keywords: ["google", "gsuite", "play store", "google one", "gemini"],
    simpleIcon: siGoogle,
  },
  {
    id: "github",
    label: "GitHub",
    bg: "#24292F",
    fg: "#FFFFFF",
    keywords: ["github", "copilot"],
    simpleIcon: siGithub,
  },
  {
    id: "figma",
    label: "Figma",
    bg: "#1E1E1E",
    fg: "#FFFFFF",
    keywords: ["figma"],
    simpleIcon: siFigma,
  },
  {
    id: "notion",
    label: "Notion",
    bg: "#191919",
    fg: "#FFFFFF",
    keywords: ["notion"],
    simpleIcon: siNotion,
  },
  {
    id: "airbnb",
    label: "Airbnb",
    bg: "#FF5A5F",
    fg: "#FFFFFF",
    keywords: ["airbnb"],
    simpleIcon: siAirbnb,
  },
  {
    id: "nubank",
    label: "Nubank",
    bg: "#820AD1",
    fg: "#FFFFFF",
    keywords: ["nubank", "nu ", "ultravioleta"],
    simpleIcon: siNubank,
  },
  {
    id: "picpay",
    label: "PicPay",
    bg: "#21C25E",
    fg: "#FFFFFF",
    keywords: ["picpay", "pic pay"],
    simpleIcon: siPicpay,
  },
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

export function resolveBrand(
  serviceIcon?: string | null,
  description?: string
): BrandMeta | null {
  const resolvedId = serviceIcon || (description ? detectBrandId(description) : null);
  return getBrandById(resolvedId);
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
  const brand = resolveBrand(serviceIcon, description);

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

  const iconSize = Math.max(12, Math.round(size * 0.56));
  const ReactIcon = brand.reactIcon;

  return (
    <div
      className="flex shrink-0 items-center justify-center rounded-lg select-none shadow-xs"
      style={{
        width: size,
        height: size,
        backgroundColor: brand.bg,
        color: brand.fg,
      }}
      title={brand.label}
    >
      {brand.simpleIcon ? (
        <svg
          width={iconSize}
          height={iconSize}
          viewBox="0 0 24 24"
          fill={brand.fg}
          aria-hidden="true"
        >
          <path d={brand.simpleIcon.path} />
        </svg>
      ) : ReactIcon ? (
        <ReactIcon size={iconSize} color={brand.fg} />
      ) : null}
    </div>
  );
}
