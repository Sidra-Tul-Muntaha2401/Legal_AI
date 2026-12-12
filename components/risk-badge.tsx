import { Badge } from "@/components/ui/badge";
import type { Importance, RiskLevel } from "@/types/api";

const MAP = {
  HIGH: ["high", "High"],
  MEDIUM: ["medium", "Medium"],
  LOW: ["low", "Low"],
  NEEDS_REVIEW: ["review", "Needs review"],
} as const;

export function RiskBadge({ level }: { level: RiskLevel | Importance }) {
  const [variant, label] = MAP[level] ?? MAP.NEEDS_REVIEW;
  return <Badge variant={variant}>{label}</Badge>;
}
