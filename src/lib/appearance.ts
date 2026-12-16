import type { ThemeMode } from "../types";

export type AccentPaletteId =
  | "ocean"
  | "emerald"
  | "antigravity"
  | "violet"
  | "sunset"
  | "rose"
  | "mint"
  | "monochrome";

export type GradientMode = "vibrant" | "subtle" | "solid";
export type LayoutDensity = "compact" | "elegant" | "spacious";
export type MotionPreset = "cinematic" | "fluid" | "snappy" | "reduced";
export type ParticleDensity = "subtle" | "medium" | "intense";
export type ScrollFeel = "apple" | "ultra" | "native";

export interface AccentPalette {
  id: AccentPaletteId;
  name: string;
  subtitle: string;
  primary: string;
  primaryLightMode: string;
  secondary: string;
  tertiary: string;
  hover: string;
  onAccentDark: string;
  onAccentLight: string;
  particleColors: string[];
}

export const ACCENT_PALETTES: AccentPalette[] = [
  {
    id: "ocean",
    name: "Oceano Safira",
    subtitle: "Azul safira e turquesa limpo",
    primary: "#3B82F6",
    primaryLightMode: "#2563EB",
    secondary: "#06B6D4",
    tertiary: "#60A5FA",
    hover: "#60A5FA",
    onAccentDark: "#FFFFFF",
    onAccentLight: "#FFFFFF",
    particleColors: ["#3B82F6", "#06B6D4", "#38BDF8", "#818CF8"],
  },
  {
    id: "emerald",
    name: "Esmeralda Aurora",
    subtitle: "Verde esmeralda com brilho ciano",
    primary: "#10B981",
    primaryLightMode: "#059669",
    secondary: "#06B6D4",
    tertiary: "#34D399",
    hover: "#34D399",
    onAccentDark: "#031C14",
    onAccentLight: "#FFFFFF",
    particleColors: ["#10B981", "#34D399", "#06B6D4", "#6EE7B7"],
  },
  {
    id: "antigravity",
    name: "Espectro Prismático",
    subtitle: "Azul, violeta e coral",
    primary: "#5B8DEF",
    primaryLightMode: "#3B6FD8",
    secondary: "#A855F7",
    tertiary: "#F472B6",
    hover: "#7BA5F7",
    onAccentDark: "#FFFFFF",
    onAccentLight: "#FFFFFF",
    particleColors: ["#4285F4", "#8B5CF6", "#EC4899", "#F59E0B", "#34D399"],
  },
  {
    id: "violet",
    name: "Violeta Cósmico",
    subtitle: "Índigo profundo com rosa elétrico",
    primary: "#8B5CF6",
    primaryLightMode: "#7C3AED",
    secondary: "#EC4899",
    tertiary: "#A78BFA",
    hover: "#A78BFA",
    onAccentDark: "#FFFFFF",
    onAccentLight: "#FFFFFF",
    particleColors: ["#8B5CF6", "#A855F7", "#EC4899", "#6366F1"],
  },
  {
    id: "sunset",
    name: "Âmbar Solar",
    subtitle: "Dourado quente com coral vibrante",
    primary: "#F59E0B",
    primaryLightMode: "#D97706",
    secondary: "#F43F5E",
    tertiary: "#FBBF24",
    hover: "#FBBF24",
    onAccentDark: "#1C1003",
    onAccentLight: "#FFFFFF",
    particleColors: ["#F59E0B", "#F97316", "#F43F5E", "#FBBF24"],
  },
  {
    id: "rose",
    name: "Rosa Quartzo",
    subtitle: "Magenta sofisticado e rubi",
    primary: "#EC4899",
    primaryLightMode: "#DB2777",
    secondary: "#F43F5E",
    tertiary: "#F472B6",
    hover: "#F472B6",
    onAccentDark: "#FFFFFF",
    onAccentLight: "#FFFFFF",
    particleColors: ["#EC4899", "#F43F5E", "#FB7185", "#C084FC"],
  },
  {
    id: "mint",
    name: "Menta & Jade",
    subtitle: "Verde fresco com toque neon",
    primary: "#22C55E",
    primaryLightMode: "#16A34A",
    secondary: "#14B8A6",
    tertiary: "#4ADE80",
    hover: "#4ADE80",
    onAccentDark: "#041F0D",
    onAccentLight: "#FFFFFF",
    particleColors: ["#22C55E", "#14B8A6", "#4ADE80", "#2DD4BF"],
  },
  {
    id: "monochrome",
    name: "Grafite Prata",
    subtitle: "Minimalismo absoluto",
    primary: "#E4E4E7",
    primaryLightMode: "#18181B",
    secondary: "#A1A1AA",
    tertiary: "#D4D4D8",
    hover: "#FFFFFF",
    onAccentDark: "#09090B",
    onAccentLight: "#FFFFFF",
    particleColors: ["#E4E4E7", "#A1A1AA", "#71717A", "#D4D4D8"],
  },
];

export interface AppearanceSettings {
  palette: AccentPaletteId;
  gradientMode: GradientMode;
  density: LayoutDensity;
  ambientGlow: boolean;
  glassCards: boolean;
  cardSpotlight: boolean;
  particlesEnabled: boolean;
  particleDensity: ParticleDensity;
  particleCursorReact: boolean;
  motionPreset: MotionPreset;
  scrollFeel: ScrollFeel;
  scrollProgressBar: boolean;
}

export const DEFAULT_APPEARANCE: AppearanceSettings = {
  palette: "ocean",
  gradientMode: "subtle",
  density: "elegant",
  ambientGlow: true,
  glassCards: true,
  cardSpotlight: true,
  particlesEnabled: true,
  particleDensity: "intense",
  particleCursorReact: true,
  motionPreset: "cinematic",
  scrollFeel: "apple",
  scrollProgressBar: false,
};

const STORAGE_KEY = "finwise.appearance.v2";

export function loadAppearance(): AppearanceSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_APPEARANCE;
    const parsed = JSON.parse(raw) as Partial<AppearanceSettings>;
    return {
      ...DEFAULT_APPEARANCE,
      ...parsed,
    };
  } catch {
    return DEFAULT_APPEARANCE;
  }
}

export function saveAppearance(settings: AppearanceSettings): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage errors
  }
}

export function getPalette(id: AccentPaletteId): AccentPalette {
  return ACCENT_PALETTES.find((p) => p.id === id) ?? ACCENT_PALETTES[0];
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function applyAppearanceToDom(
  settings: AppearanceSettings,
  theme: ThemeMode
): void {
  const root = document.documentElement;
  const pal = getPalette(settings.palette);
  const isLight = theme === "light";

  const primary = isLight ? pal.primaryLightMode : pal.primary;
  const secondary = pal.secondary;
  const tertiary = pal.tertiary;
  const onAccent = isLight ? pal.onAccentLight : pal.onAccentDark;

  root.style.setProperty("--fw-accent-primary", primary);
  root.style.setProperty("--fw-accent-secondary", secondary);
  root.style.setProperty("--fw-accent-primary-hover", isLight ? primary : pal.hover);
  root.style.setProperty("--fw-text-on-accent", onAccent);
  root.style.setProperty(
    "--fw-accent-primary-soft",
    hexToRgba(primary, isLight ? 0.11 : 0.16)
  );
  root.style.setProperty(
    "--fw-accent-ring",
    hexToRgba(primary, isLight ? 0.24 : 0.3)
  );

  if (settings.gradientMode === "solid") {
    root.style.setProperty("--fw-accent-gradient", primary);
    root.style.setProperty(
      "--fw-accent-gradient-soft",
      hexToRgba(primary, isLight ? 0.08 : 0.12)
    );
    root.style.setProperty("--fw-accent-glow-shadow", `0 4px 16px ${hexToRgba(primary, 0.22)}`);
  } else if (settings.gradientMode === "subtle") {
    root.style.setProperty(
      "--fw-accent-gradient",
      `linear-gradient(135deg, ${primary} 0%, ${tertiary} 100%)`
    );
    root.style.setProperty(
      "--fw-accent-gradient-soft",
      `linear-gradient(135deg, ${hexToRgba(primary, isLight ? 0.09 : 0.15)} 0%, ${hexToRgba(secondary, isLight ? 0.05 : 0.09)} 100%)`
    );
    root.style.setProperty("--fw-accent-glow-shadow", `0 6px 20px ${hexToRgba(primary, 0.26)}`);
  } else {
    root.style.setProperty(
      "--fw-accent-gradient",
      `linear-gradient(135deg, ${primary} 0%, ${secondary} 62%, ${tertiary} 100%)`
    );
    root.style.setProperty(
      "--fw-accent-gradient-soft",
      `linear-gradient(135deg, ${hexToRgba(primary, isLight ? 0.12 : 0.2)} 0%, ${hexToRgba(secondary, isLight ? 0.08 : 0.14)} 100%)`
    );
    root.style.setProperty(
      "--fw-accent-glow-shadow",
      `0 8px 26px -4px ${hexToRgba(primary, 0.38)}, 0 2px 10px -2px ${hexToRgba(secondary, 0.25)}`
    );
  }

  root.style.setProperty(
    "--fw-ambient-top",
    settings.ambientGlow
      ? `radial-gradient(62% 44% at 50% -12%, ${hexToRgba(primary, isLight ? 0.12 : 0.16)} 0%, ${hexToRgba(secondary, isLight ? 0.05 : 0.07)} 48%, transparent 100%)`
      : "none"
  );

  // Spacing / Layout Density tokens (compact / elegant / spacious)
  if (settings.density === "compact") {
    root.style.setProperty("--fw-main-px", "18px");
    root.style.setProperty("--fw-main-py", "16px");
    root.style.setProperty("--fw-card-pad", "14px");
    root.style.setProperty("--fw-section-gap", "14px");
  } else if (settings.density === "spacious") {
    root.style.setProperty("--fw-main-px", "36px");
    root.style.setProperty("--fw-main-py", "30px");
    root.style.setProperty("--fw-card-pad", "24px");
    root.style.setProperty("--fw-section-gap", "26px");
  } else {
    root.style.setProperty("--fw-main-px", "28px");
    root.style.setProperty("--fw-main-py", "24px");
    root.style.setProperty("--fw-card-pad", "20px");
    root.style.setProperty("--fw-section-gap", "20px");
  }

  root.setAttribute("data-density", settings.density);
  root.setAttribute("data-gradient", settings.gradientMode);
  root.setAttribute("data-glass", settings.glassCards ? "true" : "false");
  root.setAttribute("data-spotlight", settings.cardSpotlight ? "true" : "false");
  root.setAttribute("data-motion", settings.motionPreset);
}

export function getMotionProfile(preset: MotionPreset) {
  switch (preset) {
    case "cinematic":
      return {
        pageDuration: 0.34,
        pageY: 14,
        pageBlur: true,
        spring: { type: "spring" as const, stiffness: 320, damping: 28, mass: 0.9 },
        ease: [0.22, 1, 0.36, 1] as [number, number, number, number],
      };
    case "snappy":
      return {
        pageDuration: 0.15,
        pageY: 6,
        pageBlur: false,
        spring: { type: "spring" as const, stiffness: 520, damping: 36, mass: 0.7 },
        ease: [0.25, 1, 0.5, 1] as [number, number, number, number],
      };
    case "reduced":
      return {
        pageDuration: 0.01,
        pageY: 0,
        pageBlur: false,
        spring: { duration: 0.01 },
        ease: [0, 0, 1, 1] as [number, number, number, number],
      };
    case "fluid":
    default:
      return {
        pageDuration: 0.24,
        pageY: 10,
        pageBlur: false,
        spring: { type: "spring" as const, stiffness: 400, damping: 32, mass: 0.8 },
        ease: [0.22, 1, 0.36, 1] as [number, number, number, number],
      };
  }
}
