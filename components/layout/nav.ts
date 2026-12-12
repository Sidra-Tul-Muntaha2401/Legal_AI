import { FileSearch, FolderOpen, History, Info, LayoutDashboard, Scale } from "lucide-react";

export const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/documents/upload", label: "Document Analysis", icon: FileSearch },
  { href: "/assistant", label: "Legal Assistant", icon: Scale },
  { href: "/documents", label: "My Documents", icon: FolderOpen },
  { href: "/history", label: "Analysis History", icon: History },
  { href: "/about", label: "Settings / About", icon: Info },
] as const;

/** Which nav item is active for a path ("/documents/upload" must not also light up "/documents"). */
export function activeHref(pathname: string): string | undefined {
  if (pathname.startsWith("/analysis")) return "/history";
  if (pathname.startsWith("/chat")) return "/documents";
  const matches = NAV_ITEMS.filter((i) => pathname === i.href || pathname.startsWith(i.href + "/"));
  return matches.sort((a, b) => b.href.length - a.href.length)[0]?.href;
}
