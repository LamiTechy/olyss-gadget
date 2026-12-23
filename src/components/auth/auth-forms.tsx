"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";

function GoogleButton({ callbackUrl }: { callbackUrl: string }) {
  return (
    <Button
      type="button"
      variant="secondary"
      size="lg"
      className="w-full"
      onClick={() => void signIn("google", { callbackUrl })}
    >
      <span aria-hidden className="font-display text-base font-extrabold text-accent">
        G
      </span>
      Continue with Google
    </Button>
  );
}

function AuthCard({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <div className="mx-auto mt-6 w-full max-w-md rounded-2xl border border-line bg-raised p-5 shadow-card sm:p-6">
      <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink">
        {title}
      </h1>
      <p className="mt-1 text-sm leading-relaxed text-ink-2">{subtitle}</p>
      <div className="mt-5">{children}</div>
      {footer && <div className="mt-5 border-t border-line pt-4 text-sm text-ink-2">{footer}</div>}
    </div>
  );
}

export function LoginForm({
  callbackUrl = "/account",
  googleEnabled = false,
}: {
  callbackUrl?: string;
  googleEnabled?: boolean;
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });
      if (res?.error) {
        setError("That email and password do not match. Check them and try again.");
        setLoading(false);
        return;
      }
      router.push(callbackUrl || "/account");
      router.refresh();
    } catch {
      setError("Could not sign in right now. Please try again.");
      setLoading(false);
    }
  }

  return (
    <AuthCard
      title="Welcome back"
      subtitle="Sign in to see your orders, warranty records and synced wishlist."
      footer={
        <>
          New to Olyss?{" "}
          <Link
            href={`/register${callbackUrl && callbackUrl !== "/account" ? `?callbackUrl=${encodeURIComponent(callbackUrl)}` : ""}`}
            className="font-semibold text-accent hover:underline"
          >
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <Field label="Email" htmlFor="login-email" required>
          <Input
            id="login-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
        </Field>
        <Field label="Password" htmlFor="login-password" required>
          <Input
            id="login-password"
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Your password"
          />
        </Field>
        <div className="flex justify-end">
          <Link href="/forgot-password" className="text-xs font-semibold text-accent hover:underline">
            Forgot password?
          </Link>
        </div>
        {error && (
          <p role="alert" className="rounded-xl bg-danger-soft px-3 py-2 text-sm font-semibold text-danger">
            {error}
          </p>
        )}
        <Button type="submit" size="lg" className="w-full" loading={loading}>
          Sign in
        </Button>
      </form>

      {googleEnabled && (
        <>
          <div className="my-4 flex items-center gap-3 text-xs text-ink-3">
            <span className="h-px flex-1 bg-line" />
            or
            <span className="h-px flex-1 bg-line" />
          </div>
          <GoogleButton callbackUrl={callbackUrl} />
        </>
      )}
    </AuthCard>
  );
}

export function RegisterForm({
  callbackUrl = "/account",
  googleEnabled = false,
}: {
  callbackUrl?: string;
  googleEnabled?: boolean;
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone, password }),
      });
      const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
      if (!res.ok || !data?.ok) {
        setError(data?.error ?? "Could not create your account. Please try again.");
        setLoading(false);
        return;
      }
      const login = await signIn("credentials", { email, password, redirect: false });
      if (login?.error) {
        router.push("/login");
        return;
      }
      router.push(callbackUrl || "/account");
      router.refresh();
    } catch {
      setError("Could not create your account right now. Please try again.");
      setLoading(false);
    }
  }

  return (
    <AuthCard
      title="Create your account"
      subtitle="Optional — you can always check out as a guest. An account keeps orders, addresses and warranty records together."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-accent hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        <Field label="Full name" htmlFor="reg-name" required>
          <Input
            id="reg-name"
            required
            minLength={2}
            maxLength={80}
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Adaeze Okafor"
          />
        </Field>
        <Field label="Email" htmlFor="reg-email" required>
          <Input
            id="reg-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
        </Field>
        <Field label="Phone (optional)" htmlFor="reg-phone">
          <Input
            id="reg-phone"
            type="tel"
            autoComplete="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="0803 000 4411"
          />
        </Field>
        <Field label="Password" htmlFor="reg-password" required hint="At least 8 characters.">
          <Input
            id="reg-password"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Field>
        {error && (
          <p role="alert" className="rounded-xl bg-danger-soft px-3 py-2 text-sm font-semibold text-danger">
            {error}
          </p>
        )}
        <Button type="submit" size="lg" className="w-full" loading={loading}>
          Create account
        </Button>
      </form>

      {googleEnabled && (
        <>
          <div className="my-4 flex items-center gap-3 text-xs text-ink-3">
            <span className="h-px flex-1 bg-line" />
            or
            <span className="h-px flex-1 bg-line" />
          </div>
          <GoogleButton callbackUrl={callbackUrl} />
        </>
      )}
    </AuthCard>
  );
}

export function ForgotForm() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [text, setText] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("loading");
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = (await res.json().catch(() => null)) as { ok?: boolean; message?: string; error?: string } | null;
      if (res.ok && data?.ok) {
        setState("done");
        setText(data.message ?? "Check your email for a reset link.");
      } else {
        setState("error");
        setText(data?.error ?? "Could not send the reset link. Please try again.");
      }
    } catch {
      setState("error");
      setText("Network problem. Please try again.");
    }
  }

  return (
    <AuthCard
      title="Forgot your password?"
      subtitle="Enter your account email and we'll send you a link to choose a new password."
      footer={
        <Link href="/login" className="font-semibold text-accent hover:underline">
          ← Back to sign in
        </Link>
      }
    >
      {state === "done" ? (
        <p role="status" className="rounded-xl bg-success-soft px-3.5 py-3 text-sm font-semibold text-success">
          {text}
        </p>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <Field label="Email" htmlFor="forgot-email" required>
            <Input
              id="forgot-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </Field>
          {state === "error" && (
            <p role="alert" className="rounded-xl bg-danger-soft px-3 py-2 text-sm font-semibold text-danger">
              {text}
            </p>
          )}
          <Button type="submit" size="lg" className="w-full" loading={state === "loading"}>
            Send reset link
          </Button>
        </form>
      )}
    </AuthCard>
  );
}

export function ResetForm({ email, token }: { email: string; token: string }) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [text, setText] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 8) {
      setState("error");
      setText("Password must be at least 8 characters");
      return;
    }
    if (password !== confirm) {
      setState("error");
      setText("Passwords do not match");
      return;
    }
    setState("loading");
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, token, password }),
      });
      const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
      if (res.ok && data?.ok) {
        setState("done");
        setText("Password updated. You can sign in with your new password.");
      } else {
        setState("error");
        setText(data?.error ?? "Could not reset your password. Request a new link.");
      }
    } catch {
      setState("error");
      setText("Network problem. Please try again.");
    }
  }

  if (!email || !token) {
    return (
      <AuthCard
        title="Invalid reset link"
        subtitle="This link is incomplete or has expired."
        footer={
          <Link href="/forgot-password" className="font-semibold text-accent hover:underline">
            Request a new reset link
          </Link>
        }
      >
        <p className="text-sm text-ink-2">
          Open the full link from your email, or request a new one.
        </p>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="Choose a new password"
      subtitle={`Resetting the password for ${email}.`}
      footer={
        <Link href="/login" className="font-semibold text-accent hover:underline">
          ← Back to sign in
        </Link>
      }
    >
      {state === "done" ? (
        <div className="space-y-4">
          <p role="status" className="rounded-xl bg-success-soft px-3.5 py-3 text-sm font-semibold text-success">
            {text}
          </p>
          <Button size="lg" className="w-full" onClick={() => router.push("/login")}>
            Go to sign in
          </Button>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <Field label="New password" htmlFor="reset-password" required hint="At least 8 characters.">
            <Input
              id="reset-password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </Field>
          <Field label="Confirm new password" htmlFor="reset-confirm" required>
            <Input
              id="reset-confirm"
              type="password"
              required
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
            />
          </Field>
          {state === "error" && (
            <p role="alert" className="rounded-xl bg-danger-soft px-3 py-2 text-sm font-semibold text-danger">
              {text}
            </p>
          )}
          <Button type="submit" size="lg" className="w-full" loading={state === "loading"}>
            Save new password
          </Button>
        </form>
      )}
    </AuthCard>
  );
}
