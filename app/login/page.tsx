"use client";
import { Loader2, Mail } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";

import { Logo } from "@/components/layout/logo";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { supabaseBrowser } from "@/lib/supabase-browser";
import { supabaseConfigured } from "@/lib/supabase-config";

function LoginForm() {
  const params = useSearchParams();
  const next = params.get("next") ?? "/dashboard";
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(params.get("error") ? "That sign-in link is invalid or has expired. Please request a new one." : null);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setState("sending");
    const { error } = await supabaseBrowser().auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
    });
    if (error) {
      setError(/rate|security purposes/i.test(error.message) ? "Too many emails were requested. Please wait a minute and try again." : error.message);
      setState("idle");
    } else setState("sent");
  }

  if (!supabaseConfigured()) {
    return (
      <Alert variant="warning" title="Sign-in is not set up yet">
        Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in .env.local (or in Vercel), then restart. See README step 2.
      </Alert>
    );
  }
  if (state === "sent") {
    return (
      <Alert variant="success" title="Check your email">
        We sent a sign-in link to <b>{email}</b>. Open it in this same browser. It can take a minute to arrive; check your spam folder too.
      </Alert>
    );
  }
  return (
    <form onSubmit={send} className="space-y-4">
      <label className="block text-sm font-medium" htmlFor="email">
        Email address
      </label>
      <input
        id="email"
        type="email"
        required
        autoComplete="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className="w-full rounded-md border border-border bg-card px-3 py-2 text-sm"
        placeholder="you@example.com"
      />
      {error && <Alert variant="error">{error}</Alert>}
      <Button type="submit" className="w-full" disabled={state === "sending"}>
        {state === "sending" ? <Loader2 className="animate-spin" /> : <Mail />} Email me a sign-in link
      </Button>
    </form>
  );
}

export default function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <div className="mb-4">
            <Logo />
          </div>
          <CardTitle>Sign in</CardTitle>
          <CardDescription>No password needed. We email you a one-time link. Your documents are private to your account.</CardDescription>
        </CardHeader>
        <CardContent>
          <Suspense>
            <LoginForm />
          </Suspense>
        </CardContent>
      </Card>
    </div>
  );
}
