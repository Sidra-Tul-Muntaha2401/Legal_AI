import { ArrowRight, CalendarClock, FileSearch, Languages, MessagesSquare, Scale, ShieldAlert } from "lucide-react";
import Link from "next/link";

import { Logo } from "@/components/layout/logo";
import { Button } from "@/components/ui/button";

const FEATURES = [
  { icon: FileSearch, title: "Clause-by-clause analysis", text: "Payment, termination, confidentiality, liability and more, each linked to the original wording and page." },
  { icon: ShieldAlert, title: "Risks that deserve attention", text: "Terms flagged as High, Medium, Low or Needs review, with the practical consequence and a question for your lawyer." },
  { icon: CalendarClock, title: "Obligations and dates", text: "Who must do what, by when: notice periods, payment days, renewal and end dates." },
  { icon: Languages, title: "English and Urdu", text: "Every explanation in plain English and simple Urdu, with proper right-to-left layout." },
  { icon: MessagesSquare, title: "Ask your document", text: "Chat with the document. Answers quote the clause and page, and say plainly when the document is silent." },
  { icon: Scale, title: "General legal assistant", text: "Preliminary information on Pakistani legal topics (Federal and Punjab focus), with links to official sources." },
];

export default function Landing() {
  return (
    <div className="bg-card">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <Logo />
        <Button asChild variant="outline">
          <Link href="/dashboard">Open app</Link>
        </Button>
      </header>

      <section className="mx-auto max-w-6xl px-6 pb-16 pt-12 sm:pt-20">
        <p className="mb-4 inline-flex rounded-full border border-border px-3 py-1 text-xs font-medium text-muted-foreground">For Pakistan · English and اردو</p>
        <h1 className="max-w-3xl text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">Understand your documents. Identify what deserves attention. Know what to ask next.</h1>
        <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted-foreground">
          LegalSaathi AI reads employment contracts, rental and service agreements, NDAs, court notices and other PDF, Word or photographed documents, and explains them in plain English and simple Urdu.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button asChild size="lg">
            <Link href="/documents/upload">
              Analyze a document <ArrowRight />
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="/assistant">Ask a legal question</Link>
          </Button>
        </div>
        <p dir="rtl" lang="ur" className="urdu mt-8 max-w-2xl text-muted-foreground sm:ml-0">
          اپنی دستاویز کو سمجھیں، اہم باتوں کو پہچانیں، اور جانیں کہ وکیل سے کیا پوچھنا ہے۔
        </p>
      </section>

      <section className="border-y border-border bg-background">
        <div className="mx-auto grid max-w-6xl gap-px px-6 py-14 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <div key={title} className="p-4">
              <Icon className="mb-3 size-5 text-primary" aria-hidden />
              <h2 className="font-semibold">{title}</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-12">
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-5 text-sm leading-relaxed text-amber-950">
          <p className="font-medium">Important</p>
          <p className="mt-1">
            LegalSaathi AI provides preliminary legal information and document assistance. It is not legal advice, not formal legal representation, and not a substitute
            for a qualified Pakistani lawyer. AI output can be wrong; always check the original document.
          </p>
        </div>
        <p className="mt-8 text-xs text-muted-foreground">
          LegalSaathi AI · Local single-user version · <Link href="/about" className="underline">About and disclaimer</Link>
        </p>
      </section>
    </div>
  );
}
