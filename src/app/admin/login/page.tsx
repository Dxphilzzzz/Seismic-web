"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Activity,
  ArrowLeft,
  Eye,
  EyeOff,
  Gauge,
  Lock,
  ShieldCheck,
  User,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { LoadingScreen } from "@/components/dashboard/LoadingScreen";

export default function AdminLoginPage() {
  const router = useRouter();
  const { user, isAuthLoading, signIn } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isAuthLoading && user) router.replace("/admin");
  }, [isAuthLoading, router, user]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setShowPassword(false);
    setSubmitting(true);

    try {
      await signIn(username, password);
      router.replace("/admin");
    } catch (signInError) {
      setError(
        signInError instanceof Error
          ? signInError.message
          : "Sign-in failed. Try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (isAuthLoading || user) return <LoadingScreen />;

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-10">
      <div className="grid w-full max-w-6xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_30px_80px_rgba(15,23,42,0.12)] lg:grid-cols-[1.1fr_0.9fr]">
        <section className="relative hidden overflow-hidden border-r border-slate-200 bg-[radial-gradient(circle_at_top_left,_rgba(59,130,246,0.16),transparent_35%),linear-gradient(135deg,#f8fbff,#edf5ff)] p-8 lg:flex lg:flex-col lg:justify-between">
          <div className="absolute inset-0 bg-[linear-gradient(rgba(59,130,246,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(59,130,246,0.05)_1px,transparent_1px)] bg-[size:24px_24px]" />
          <div className="relative z-10">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/80 px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Public dashboard
            </Link>

            <div className="mt-8 inline-flex items-center gap-2 rounded-full border border-accent-blue/30 bg-accent-blue/10 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-accent-blue">
              <Gauge className="h-3.5 w-3.5" />
              Operations overview
            </div>

            <h1 className="mt-6 max-w-md text-4xl font-bold leading-tight text-slate-900">
              Monitor seismic activity with confidence.
            </h1>

            <p className="mt-4 max-w-md text-sm leading-6 text-slate-600">
              Review live telemetry, investigate alert events, and manage
              critical sensor conditions from a single command center.
            </p>
          </div>

        </section>

        <section className="flex items-center justify-center bg-slate-50 p-6 sm:p-8">
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <div className="mb-6 flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-accent-blue/20 bg-accent-blue/10">
                <Activity className="h-5 w-5 text-accent-blue" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent-blue/80">
                  Admin Access
                </p>
                <h2 className="text-xl font-bold text-slate-900">
                  Seismic Dashboard Login
                </h2>
              </div>
            </div>

            <div className="mb-5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4" />
                Administrator accounts only.
              </div>
            </div>

            <div className="space-y-5">
              <div>
                <label
                  htmlFor="admin-username"
                  className="mb-2 block text-[11px] font-medium uppercase tracking-[0.2em] text-gray-500"
                >
                  Username
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
                  <input
                    id="admin-username"
                    type="text"
                    autoComplete="username"
                    autoCapitalize="none"
                    spellCheck={false}
                    value={username}
                    onChange={(event) => setUsername(event.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-3 text-sm text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus:border-accent-blue/50"
                    placeholder="Username"
                    required
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="mb-2 block text-[11px] font-medium uppercase tracking-[0.2em] text-gray-500"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
                  <input
                    id="admin-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-12 text-sm text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus:border-accent-blue/50"
                    placeholder="Password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((shown) => !shown)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-gray-500 hover:text-slate-900"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            {error && (
              <div className="mt-5 rounded-xl border border-accent-red/30 bg-accent-red/10 px-3 py-2 text-sm text-accent-red">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="mt-6 w-full rounded-xl border border-accent-blue/30 bg-accent-blue px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? "Signing in..." : "Sign In"}
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}
