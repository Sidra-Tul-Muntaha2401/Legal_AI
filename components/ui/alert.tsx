import { AlertTriangle, CheckCircle2, Info, XCircle } from "lucide-react";
import * as React from "react";

import { cn } from "@/lib/utils";

const styles = {
  info: ["border-blue-200 bg-blue-50 text-blue-900", Info],
  warning: ["border-amber-200 bg-amber-50 text-amber-900", AlertTriangle],
  error: ["border-red-200 bg-red-50 text-red-900", XCircle],
  success: ["border-emerald-200 bg-emerald-50 text-emerald-900", CheckCircle2],
} as const;

export function Alert({ variant = "info", title, children, className }: { variant?: keyof typeof styles; title?: string; children?: React.ReactNode; className?: string }) {
  const [cls, Icon] = styles[variant];
  return (
    <div role={variant === "error" ? "alert" : "status"} className={cn("flex gap-3 rounded-md border p-3 text-sm", cls, className)}>
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
      <div className="min-w-0 space-y-1">
        {title && <p className="font-medium">{title}</p>}
        {children && <div className="leading-relaxed">{children}</div>}
      </div>
    </div>
  );
}
