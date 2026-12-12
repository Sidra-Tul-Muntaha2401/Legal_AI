import { Scale } from "lucide-react";
import Link from "next/link";

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2.5">
      <span className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
        <Scale className="size-4" aria-hidden />
      </span>
      <span className="font-semibold tracking-tight">
        LegalSaathi <span className="text-muted-foreground font-normal">AI</span>
      </span>
    </Link>
  );
}
