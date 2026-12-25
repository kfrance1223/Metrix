"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { ToggleButton, ToggleButtonGroup } from "@heroui/react";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import { createClient } from "@/lib/supabase/client";

type AuthMode = "magic-link" | "password";
type PasswordTab = "sign-in" | "sign-up";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<AuthMode>("magic-link");
  const [passwordTab, setPasswordTab] = useState<PasswordTab>("sign-in");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleMagicLink = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    });

    setLoading(false);
    if (error) {
      setError(error.message);
      return;
    }
    setSent(true);
  };

  const handlePassword = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const supabase = createClient();

    if (passwordTab === "sign-up") {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
      });
      setLoading(false);
      if (error) {
        setError(error.message);
        return;
      }
      setSent(true);
    } else {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      setLoading(false);
      if (error) {
        setError(error.message);
        return;
      }
      window.location.href = "/";
    }
  };

  const isSignUp = mode === "password" && passwordTab === "sign-up";

  if (sent) {
    return (
      <LoginCard title="Check your email">
        <p className="text-center text-sm text-muted-foreground">
          We sent {mode === "magic-link" ? "a sign-in link" : "a confirmation link"} to{" "}
          <strong className="font-medium break-words text-foreground">{email}</strong>.
        </p>
        <button type="button" onClick={() => { setSent(false); setError(null); }}
          className="mx-auto mt-5 block cursor-pointer text-sm font-medium text-foreground underline">
          Use a different email
        </button>
      </LoginCard>
    );
  }

  let submitLabel = "Email me a link";
  if (mode === "password") submitLabel = isSignUp ? "Create account" : "Sign in";

  return (
    <LoginCard title={isSignUp ? "Create your account" : "Sign in"}>
      <ToggleButtonGroup
        size="sm"
        fullWidth
        selectionMode="single"
        disallowEmptySelection
        selectedKeys={[mode]}
        onSelectionChange={(keys) => {
          const next = Array.from(keys)[0];
          if (next !== undefined) setMode(next as AuthMode);
          setError(null);
        }}
        aria-label="Sign-in method"
        className="mb-5"
      >
        <ToggleButton id="magic-link">Email link</ToggleButton>
        <ToggleButton id="password">
          <ToggleButtonGroup.Separator />
          Password
        </ToggleButton>
      </ToggleButtonGroup>

      <form onSubmit={mode === "magic-link" ? handleMagicLink : handlePassword}
        className="flex flex-col gap-4">
        <Input label="Email" type="email" name="email" autoComplete="email" required
          placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />

        {mode === "password" && (
          <Input label={isSignUp ? "Password (at least 6 characters)" : "Password"}
            type="password" name="password" required minLength={6}
            autoComplete={isSignUp ? "new-password" : "current-password"}
            value={password} onChange={(e) => setPassword(e.target.value)} />
        )}

        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

        <Button type="submit" disabled={loading}>{loading ? "One moment…" : submitLabel}</Button>
      </form>

      {mode === "magic-link" ? (
        <p className="mt-5 text-center text-sm text-muted-foreground">
          New here? We&apos;ll create your account.
        </p>
      ) : (
        <p className="mt-5 text-center text-sm text-muted-foreground">
          {isSignUp ? "Already have an account?" : "New here?"}{" "}
          <button type="button"
            onClick={() => { setPasswordTab(isSignUp ? "sign-in" : "sign-up"); setError(null); }}
            className="cursor-pointer font-medium text-foreground underline">
            {isSignUp ? "Sign in" : "Create an account"}
          </button>
        </p>
      )}
    </LoginCard>
  );
}

function LoginCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <p className="mb-6 text-center font-display text-3xl font-semibold text-foreground">
          Metri<span className="text-accent">X</span>
        </p>
        <div className="rounded-2xl border border-card-border bg-card p-6">
          <h1 className="mb-5 text-center text-lg font-semibold text-foreground">{title}</h1>
          {children}
        </div>
      </div>
    </main>
  );
}
