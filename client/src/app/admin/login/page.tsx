"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useAuth } from "@/features/auth/auth-context";
import { readableApiError } from "@/lib/api";
import { useToast } from "@/components/toast-provider";

export default function AdminLoginPage() {
  const { session, loginAs, authMessage } = useAuth();
  const toast = useToast();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submitLock = useRef(false);

  useEffect(() => { if (session?.user.role === "admin") router.replace("/admin"); }, [session, router]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitLock.current) return;
    submitLock.current = true;
    setError(""); setBusy(true);
    try { await loginAs(email.trim(), password, "admin"); toast.success("Signed in to the Admin Portal."); router.replace("/admin"); }
    catch (loginError) { const message = await readableApiError(loginError); setError(message); toast.error(message); }
    finally { submitLock.current = false; setBusy(false); }
  }

  return <main className="min-h-screen bg-[#f8fafc] px-5 py-6 text-[#1e293b] sm:px-8">
    <header className="mx-auto flex max-w-7xl items-center justify-between"><Link href="/" className="flex items-center gap-3"><span className="grid size-11 place-items-center rounded-2xl bg-[#15803d] text-lg font-bold text-white">S</span><span><span className="block text-base font-bold">Saaf Karachi</span><span className="block text-[11px] text-slate-500">Admin portal</span></span></Link><Link href="/" className="text-sm font-semibold text-slate-500 hover:text-green-800">Back to home</Link></header>
    <div className="mx-auto grid min-h-[calc(100vh-6rem)] max-w-6xl items-center gap-12 py-12 lg:grid-cols-[1fr_0.9fr]">
      <section className="hidden lg:block"><p className="inline-flex rounded-full bg-[#d1fae5] px-3 py-2 text-xs font-bold uppercase tracking-widest text-green-900">City operations</p><h1 className="mt-6 max-w-xl text-5xl font-semibold leading-tight tracking-tight">Coordinate a clear, thoughtful response.</h1><p className="mt-5 max-w-lg text-base leading-7 text-slate-500">Review submitted reports, confirm valid issues, and connect approved complaints with available workers.</p></section>
      <section className="mx-auto w-full max-w-md rounded-[1.75rem] border border-slate-100 bg-white p-6 shadow-[0_28px_70px_-48px_rgba(15,23,42,0.35)] sm:p-9">
        <div className="mb-7"><p className="text-xs font-bold uppercase tracking-[0.16em] text-green-700">Administrator access</p><h2 className="mt-2 text-2xl font-semibold tracking-tight">Sign in to operations</h2><p className="mt-2 text-sm leading-6 text-slate-500">Use an administrator account to continue.</p></div>
        {(error || authMessage) && <div role="alert" className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">{error || authMessage}</div>}
        <form onSubmit={onSubmit} className="space-y-5"><label className="block"><span className="mb-2 block text-sm font-semibold text-slate-700">Email address</span><input type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-green-600 focus:ring-4 focus:ring-green-50" /></label><label className="block"><span className="mb-2 block text-sm font-semibold text-slate-700">Password</span><input type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-green-600 focus:ring-4 focus:ring-green-50" /></label><button type="submit" disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#15803d] px-4 py-3.5 text-sm font-semibold text-white hover:bg-green-800 disabled:opacity-60">{busy && <span className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent" />}{busy ? "Signing in…" : "Sign in"}</button></form>
      </section>
    </div>
  </main>;
}
