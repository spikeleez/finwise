import { siPix } from "simple-icons";
import { ArrowLeftRight, Banknote, Barcode, CreditCard, Wallet } from "lucide-react";

export type PaymentMethodId =
  | "pix"
  | "credit"
  | "debit"
  | "cash"
  | "boleto"
  | "transfer";

export interface PaymentMethodMeta {
  id: PaymentMethodId;
  label: string;
  shortLabel: string;
  color: string;
  bg: string;
}

export const PAYMENT_METHODS: PaymentMethodMeta[] = [
  {
    id: "pix",
    label: "PIX",
    shortLabel: "PIX",
    color: "#32BCAD",
    bg: "rgba(50, 188, 173, 0.16)",
  },
  {
    id: "credit",
    label: "Cartão de Crédito",
    shortLabel: "Crédito",
    color: "#8B5CF6",
    bg: "rgba(139, 92, 246, 0.16)",
  },
  {
    id: "debit",
    label: "Cartão de Débito",
    shortLabel: "Débito",
    color: "#3B82F6",
    bg: "rgba(59, 130, 246, 0.16)",
  },
  {
    id: "cash",
    label: "Dinheiro",
    shortLabel: "Dinheiro",
    color: "#10B981",
    bg: "rgba(16, 185, 129, 0.16)",
  },
  {
    id: "boleto",
    label: "Boleto",
    shortLabel: "Boleto",
    color: "#F59E0B",
    bg: "rgba(245, 158, 11, 0.16)",
  },
  {
    id: "transfer",
    label: "Transferência / TED",
    shortLabel: "Transf.",
    color: "#94A3B8",
    bg: "rgba(148, 163, 184, 0.16)",
  },
];

export function getPaymentMethodMeta(
  id: string | null | undefined
): PaymentMethodMeta | null {
  if (!id) return null;
  return PAYMENT_METHODS.find((m) => m.id === id) ?? null;
}

export function PaymentMethodIcon({
  method,
  size = 12,
  color,
}: {
  method: string;
  size?: number;
  color?: string;
}) {
  if (method === "pix") {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill={color ?? "#32BCAD"}
        aria-hidden="true"
      >
        <path d={siPix.path} />
      </svg>
    );
  }
  if (method === "credit" || method === "debit") {
    return <CreditCard size={size} style={color ? { color } : undefined} />;
  }
  if (method === "cash") {
    return <Banknote size={size} style={color ? { color } : undefined} />;
  }
  if (method === "boleto") {
    return <Barcode size={size} style={color ? { color } : undefined} />;
  }
  if (method === "transfer") {
    return <ArrowLeftRight size={size} style={color ? { color } : undefined} />;
  }
  return <Wallet size={size} style={color ? { color } : undefined} />;
}

export function PaymentMethodBadge({
  method,
  compact = false,
}: {
  method: string | null | undefined;
  compact?: boolean;
}) {
  const meta = getPaymentMethodMeta(method);
  if (!meta) return null;

  return (
    <span
      className="inline-flex shrink-0 items-center gap-1 rounded-full font-semibold"
      style={{
        backgroundColor: meta.bg,
        color: meta.color,
        padding: compact ? "1px 7px" : "2px 8px",
        fontSize: compact ? "10px" : "10.5px",
        border: `1px solid ${meta.color}33`,
      }}
      title={`Pago via ${meta.label}`}
    >
      <PaymentMethodIcon method={meta.id} size={compact ? 10 : 11} color={meta.color} />
      <span>{meta.shortLabel}</span>
    </span>
  );
}
