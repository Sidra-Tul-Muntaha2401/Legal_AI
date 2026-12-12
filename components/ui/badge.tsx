import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";

import { cn } from "@/lib/utils";

const badgeVariants = cva("inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap", {
  variants: {
    variant: {
      default: "border-transparent bg-accent text-primary",
      outline: "border-border text-muted-foreground",
      high: "border-red-200 bg-red-50 text-red-700",
      medium: "border-amber-200 bg-amber-50 text-amber-800",
      low: "border-emerald-200 bg-emerald-50 text-emerald-700",
      review: "border-slate-300 bg-slate-100 text-slate-700",
    },
  },
  defaultVariants: { variant: "default" },
});

export function Badge({ className, variant, ...props }: React.HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
