"use client";

import { LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { authClient } from "../client";

type SignInError = { status?: number; code?: string; message?: string };

/** Turn a sign-in failure into a message that says what to do next. */
export function describeSignInError(error: SignInError): string {
  const code = (error.code ?? "").toUpperCase();
  if (error.status === 429) return "Too many attempts. Wait 15 minutes and try again.";
  if (error.status === 403 || code.includes("ORIGIN")) {
    return "Log in from the app's main address. This one doesn't match the APP_URL the app was set up with.";
  }
  if (error.status === 401 || error.status === 400)
    return "That email and password don't match. Try again.";
  if (!error.status)
    return "Can't reach Study Buddy. Check your internet connection and try again.";
  return "The server hit a problem. If you run this deployment, check its logs: it's usually a missing or invalid environment variable.";
}

export function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setPending(true);
    setError(null);

    let signInError: SignInError | null = null;
    try {
      const result = await authClient.signIn.email({
        email: String(form.get("email") ?? "").trim(),
        password: String(form.get("password") ?? ""),
        rememberMe: true,
      });
      signInError = result.error;
    } catch {
      signInError = {}; // network failure: no status
    }

    if (signInError) {
      setPending(false);
      setError(describeSignInError(signInError));
      return;
    }
    router.replace("/today");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
      <Field label="Email" htmlFor="email">
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
        />
      </Field>
      <Field label="Password" htmlFor="password">
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
      </Field>
      {error ? (
        <p
          role="alert"
          className="border-danger bg-danger-subtle text-fg rounded-md border px-3 py-2 text-sm"
        >
          {error}
        </p>
      ) : null}
      <Button type="submit" disabled={pending} className="mt-2">
        {pending ? <LoaderCircle className="animate-spin" aria-hidden /> : null}
        Log in
      </Button>
    </form>
  );
}
