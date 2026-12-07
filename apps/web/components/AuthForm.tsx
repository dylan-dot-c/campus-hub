"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ArrowRightIcon, CheckCircleIcon, EnvelopeSimpleIcon, EyeIcon, EyeSlashIcon, LockSimpleIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Student } from "../../../packages/domain/src/schemas/student";

const inputClass = "h-10 w-full rounded-md border border-input bg-card pl-10 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30";

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [status, setStatus] = useState<"idle" | "submitting" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");

  const signup = mode === "signup";
  const eligibleEmail = signup && Student.shape.email.safeParse(email).success;
  const filled = email.trim() !== "" && password !== "";
  const submitting = status === "submitting";

  function edit(setValue: (value: string) => void, value: string) {
    setValue(value);
    if (status === "error") setStatus("idle");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!filled || submitting) return;
    setStatus("submitting");

    try {
      const response = await fetch(signup ? "/api/students" : "/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (response.ok) {
        router.push(signup ? "/profile/edit" : "/feed");
        router.refresh();
        return;
      }
      const data = await response.json().catch(() => null);
      setErrorMessage(data?.error?.message ?? "Something went wrong");
    } catch {
      setErrorMessage("Could not reach the server. Try again later.");
    }
    setStatus("error");
  }

  return (
    <form onSubmit={submit} aria-busy={submitting} className="mt-5 space-y-4">
      <fieldset disabled={submitting} className="space-y-4">
        <div>
          <label htmlFor="auth-email" className="mb-1.5 block text-sm font-medium">CUNY email</label>
          <div className="relative">
            <EnvelopeSimpleIcon aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              id="auth-email"
              name="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(event) => edit(setEmail, event.target.value)}
              placeholder="you@baruch.cuny.edu"
              aria-describedby={eligibleEmail ? "auth-email-hint" : undefined}
              className={inputClass + " pr-3"}
            />
          </div>
          {signup && (
            <p id="auth-email-hint" aria-live="polite" className="mt-1 text-xs font-medium text-success-foreground empty:mt-0">
              {eligibleEmail && (
                <span className="inline-flex items-center gap-1">
                  <CheckCircleIcon aria-hidden="true" weight="fill" className="size-3.5" />
                  Eligible .cuny.edu address
                </span>
              )}
            </p>
          )}
        </div>
        <div>
          <label htmlFor="auth-password" className="mb-1.5 block text-sm font-medium">Password</label>
          <div className="relative">
            <LockSimpleIcon aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              id="auth-password"
              name="password"
              type={passwordVisible ? "text" : "password"}
              required
              autoComplete={signup ? "new-password" : "current-password"}
              value={password}
              onChange={(event) => edit(setPassword, event.target.value)}
              aria-describedby={signup ? "auth-password-hint" : undefined}
              className={inputClass + " pr-11"}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={passwordVisible ? "Hide password" : "Show password"}
              aria-controls="auth-password"
              onClick={() => setPasswordVisible(!passwordVisible)}
              className="absolute top-1/2 right-1.5 -translate-y-1/2 text-muted-foreground"
            >
              {passwordVisible ? <EyeSlashIcon aria-hidden="true" /> : <EyeIcon aria-hidden="true" />}
            </Button>
          </div>
          {signup && <p id="auth-password-hint" className="mt-1 text-xs text-muted-foreground">At least 8 characters</p>}
        </div>
      </fieldset>

      {status === "error" && <p role="alert" className="text-sm text-destructive">{errorMessage}</p>}

      <Button type="submit" size="lg" disabled={!filled || submitting} className="h-10 w-full">
        {signup ? (submitting ? "Creating account…" : "Create Account") : (submitting ? "Logging in…" : "Log In")}
        {!submitting && <ArrowRightIcon aria-hidden="true" data-icon="inline-end" />}
      </Button>
    </form>
  );
}
