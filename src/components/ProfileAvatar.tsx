import { useState } from "react";
import { motion } from "framer-motion";
import { Shuffle } from "lucide-react";

export const AVATAR_PATTERNS = [
  "starburst",
  "clover",
  "stairs",
  "hourglass",
  "grid",
  "spiky",
  "cross",
  "bridge",
  "diamond",
  "orbit",
] as const;

export type AvatarPattern = (typeof AVATAR_PATTERNS)[number];

export const AVATAR_BG_COLORS = [
  "#6C63B8", // Violet
  "#5D9482", // Sage
  "#D97757", // Terracotta
  "#6B9BD2", // Sky
  "#E9A84C", // Amber
  "#DC645D", // Coral
  "#E4C2D8", // Blush
  "#C7D8CD", // Mint
  "#C8D4E6", // Mist
  "#F4CFB8", // Peach
  "#10B981", // Emerald
  "#334155", // Slate
];

function isLightColor(hex: string): boolean {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.68;
}

export function ProfileAvatar({
  pattern = "starburst",
  color = "#6C63B8",
  size = 36,
  className = "",
}: {
  pattern?: string;
  color?: string;
  size?: number;
  className?: string;
}) {
  const fg = isLightColor(color) ? "#111318" : "#FFFFFF";
  const iconSize = Math.round(size * 0.58);

  return (
    <div
      className={`inline-flex shrink-0 items-center justify-center rounded-full select-none ${className}`}
      style={{
        width: size,
        height: size,
        backgroundColor: color,
      }}
    >
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {pattern === "starburst" && (
          <g stroke={fg} strokeWidth="1.9" strokeLinecap="round">
            <line x1="12" y1="3" x2="12" y2="21" />
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="5.6" y1="5.6" x2="18.4" y2="18.4" />
            <line x1="18.4" y1="5.6" x2="5.6" y2="18.4" />
            <circle cx="12" cy="3" r="1.4" fill={fg} stroke="none" />
            <circle cx="12" cy="21" r="1.4" fill={fg} stroke="none" />
            <circle cx="3" cy="12" r="1.4" fill={fg} stroke="none" />
            <circle cx="21" cy="12" r="1.4" fill={fg} stroke="none" />
          </g>
        )}
        {pattern === "clover" && (
          <g fill={fg}>
            <circle cx="12" cy="7.2" r="4.2" />
            <circle cx="12" cy="16.8" r="4.2" />
            <circle cx="7.2" cy="12" r="4.2" />
            <circle cx="16.8" cy="12" r="4.2" />
            <circle cx="12" cy="12" r="2.2" fill={color} />
          </g>
        )}
        {pattern === "stairs" && (
          <path
            d="M4 19V14H9V9H14V4H20V19H4Z"
            fill={fg}
          />
        )}
        {pattern === "hourglass" && (
          <path
            d="M5 4H19V8.5L14.5 12L19 15.5V20H5V15.5L9.5 12L5 8.5V4Z"
            fill={fg}
          />
        )}
        {pattern === "grid" && (
          <g fill={fg} stroke={fg} strokeWidth="1.4">
            <line x1="6" y1="6" x2="18" y2="6" />
            <line x1="6" y1="12" x2="18" y2="12" />
            <line x1="6" y1="18" x2="18" y2="18" />
            <line x1="6" y1="6" x2="6" y2="18" />
            <line x1="12" y1="6" x2="12" y2="18" />
            <line x1="18" y1="6" x2="18" y2="18" />
            {[6, 12, 18].map((x) =>
              [6, 12, 18].map((y) => (
                <circle key={`${x}-${y}`} cx={x} cy={y} r="1.8" stroke="none" />
              ))
            )}
          </g>
        )}
        {pattern === "spiky" && (
          <path
            d="M12 2L14.6 5.5L19 4.5L18.5 9L22 12L18.5 15L19 19.5L14.6 18.5L12 22L9.4 18.5L5 19.5L5.5 15L2 12L5.5 9L5 4.5L9.4 5.5L12 2Z"
            fill={fg}
          />
        )}
        {pattern === "cross" && (
          <path
            d="M9 3H15V9H21V15H15V21H9V15H3V9H9V3Z"
            fill={fg}
          />
        )}
        {pattern === "bridge" && (
          <path
            d="M4 4H9.5V9.5H14.5V4H20V20H14.5V14.5H9.5V20H4V4Z"
            fill={fg}
          />
        )}
        {pattern === "diamond" && (
          <g fill={fg}>
            <polygon points="12,2 22,12 12,22 2,12" />
            <polygon points="12,7.5 16.5,12 12,16.5 7.5,12" fill={color} />
          </g>
        )}
        {pattern === "orbit" && (
          <g stroke={fg} strokeWidth="2" fill="none">
            <circle cx="12" cy="12" r="8" />
            <circle cx="12" cy="12" r="3" fill={fg} />
            <circle cx="18.2" cy="6.2" r="2.2" fill={fg} stroke="none" />
          </g>
        )}
      </svg>
    </div>
  );
}

interface AvatarChoice {
  pattern: AvatarPattern;
  color: string;
}

const PRESET_CLUSTERS: AvatarChoice[][] = [
  // Row 1 (5)
  [
    { pattern: "starburst", color: "#6E4359" },
    { pattern: "clover", color: "#E4C2D8" },
    { pattern: "starburst", color: "#F4CFB8" },
    { pattern: "spiky", color: "#D97757" },
    { pattern: "clover", color: "#7B5062" },
  ],
  // Row 2 (7)
  [
    { pattern: "hourglass", color: "#6C63B8" },
    { pattern: "stairs", color: "#C7D8CD" },
    { pattern: "bridge", color: "#C8D4E6" },
    { pattern: "clover", color: "#6B9BD2" },
    { pattern: "starburst", color: "#E9A84C" },
    { pattern: "grid", color: "#DC645D" },
    { pattern: "diamond", color: "#5D9482" },
  ],
  // Row 3 (7 - center spotlight!)
  [
    { pattern: "stairs", color: "#E4C2D8" },
    { pattern: "grid", color: "#F4CFB8" },
    { pattern: "clover", color: "#D97757" },
    { pattern: "starburst", color: "#6C63B8" },
    { pattern: "spiky", color: "#5D9482" },
    { pattern: "clover", color: "#8079C8" },
    { pattern: "bridge", color: "#C7D8CD" },
  ],
  // Row 4 (5)
  [
    { pattern: "starburst", color: "#C8D4E6" },
    { pattern: "spiky", color: "#7F74C9" },
    { pattern: "grid", color: "#C7D8CD" },
    { pattern: "bridge", color: "#E9A84C" },
    { pattern: "orbit", color: "#DC645D" },
  ],
  // Row 5 (3)
  [
    { pattern: "hourglass", color: "#DC645D" },
    { pattern: "cross", color: "#E4C2D8" },
    { pattern: "clover", color: "#10B981" },
  ],
];

interface ClaudeAvatarPickerProps {
  pattern: string;
  color: string;
  onChange: (pattern: string, color: string) => void;
}

export function ClaudeAvatarPicker({ pattern, color, onChange }: ClaudeAvatarPickerProps) {
  const [rows, setRows] = useState<AvatarChoice[][]>(PRESET_CLUSTERS);

  const handleShuffle = () => {
    const nextRows = rows.map((row) =>
      row.map(() => ({
        pattern: AVATAR_PATTERNS[Math.floor(Math.random() * AVATAR_PATTERNS.length)],
        color: AVATAR_BG_COLORS[Math.floor(Math.random() * AVATAR_BG_COLORS.length)],
      }))
    );
    setRows(nextRows);
    const center = nextRows[2][3];
    onChange(center.pattern, center.color);
  };

  return (
    <div className="flex flex-col items-center gap-4">
      {/* Honeycomb circular cluster inspired by Claude Desktop */}
      <div className="flex flex-col items-center gap-2 py-1">
        {rows.map((row, rIdx) => {
          const isOuterRow = rIdx === 0 || rIdx === rows.length - 1;
          return (
            <div key={rIdx} className="flex items-center justify-center gap-2.5">
              {row.map((item, cIdx) => {
                const isSelected = item.pattern === pattern && item.color === color;
                const isEdge =
                  isOuterRow || cIdx === 0 || cIdx === row.length - 1;
                const sz = isSelected ? 52 : isEdge ? 38 : 44;
                return (
                  <motion.button
                    key={`${rIdx}-${cIdx}`}
                    type="button"
                    whileHover={{ scale: 1.12 }}
                    whileTap={{ scale: 0.94 }}
                    onClick={() => onChange(item.pattern, item.color)}
                    className="relative flex items-center justify-center rounded-full cursor-pointer"
                    style={{
                      opacity: isSelected ? 1 : isEdge ? 0.65 : 0.95,
                      padding: isSelected ? 3 : 0,
                      border: isSelected
                        ? "2px solid var(--fw-text-primary)"
                        : "2px solid transparent",
                    }}
                  >
                    <ProfileAvatar pattern={item.pattern} color={item.color} size={sz} />
                  </motion.button>
                );
              })}
            </div>
          );
        })}
      </div>

      {/* Custom background color strip + Shuffle */}
      <div className="flex w-full flex-wrap items-center justify-between gap-3 pt-1">
        <button
          type="button"
          onClick={handleShuffle}
          className="fw-btn-secondary flex items-center gap-1.5 px-3 py-1.5 text-[12px] cursor-pointer"
        >
          <Shuffle size={13} />
          <span>Embaralhar</span>
        </button>

        <div className="flex flex-wrap items-center gap-1.5">
          {AVATAR_BG_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => onChange(pattern, c)}
              className="h-5 w-5 rounded-full cursor-pointer transition-transform hover:scale-110"
              style={{
                backgroundColor: c,
                outline: color === c ? "2px solid var(--fw-text-primary)" : "none",
                outlineOffset: 2,
              }}
              title="Cor de fundo do avatar"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
