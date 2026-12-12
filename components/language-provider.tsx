"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";

import type { Lang } from "@/types/api";

const LanguageContext = createContext<{ lang: Lang; setLang: (l: Lang) => void }>({ lang: "en", setLang: () => {} });
const KEY = "legalsaathi.lang";

/** Language for AI explanations (English or Urdu). The app's own labels stay in English. */
export function LanguageProvider({ children, initial }: { children: React.ReactNode; initial?: Lang }) {
  const [lang, setLangState] = useState<Lang>(initial ?? "en");
  useEffect(() => {
    if (initial) return;
    const saved = window.localStorage.getItem(KEY);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read the saved choice once after hydration
    if (saved === "ur" || saved === "en") setLangState(saved);
  }, [initial]);
  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    window.localStorage.setItem(KEY, l);
  }, []);
  return <LanguageContext.Provider value={{ lang, setLang }}>{children}</LanguageContext.Provider>;
}

export const useLanguage = () => useContext(LanguageContext);
