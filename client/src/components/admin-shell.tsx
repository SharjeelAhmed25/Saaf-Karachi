"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { Notice } from "@/components/citizen-ui";
import { useAuth } from "@/features/auth/auth-context";

const links = [
  { href: "/admin", label: "Overview", icon: "▦" },
  { href: "/admin/complaints", label: "Complaints", icon: "≡" },
];

export function AdminShell({ children }: { children: ReactNode }) {
  const { session, authStatus, authError, retrySessionCheck, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (authStatus !== "ready") return;
    if (!session) router.replace("/admin/login");
    else if (session.user.role !== "admin") {
      logout("This account does not have administrator access. Sign in with an admin account.");
      router.replace("/admin/login");
    }
  }, [authStatus, session, router, logout]);

  if (authStatus === "checking") return <main className="grid min-h-screen place-items-center bg-[#f8fafc]"><div className="flex items-center gap-3 text-sm font-medium text-slate-500"><span className="size-5 animate-spin rounded-full border-2 border-green-700 border-t-transparent" />Checking administrator access…</div></main>;
  if (authStatus === "error") return <main className="grid min-h-screen place-items-center bg-[#f8fafc] px-5"><div className="w-full max-w-lg"><Notice onRetry={retrySessionCheck}>{authError}</Notice><Link href="/admin/login" className="mt-4 inline-flex text-sm font-semibold text-green-800">Go to administrator sign in</Link></div></main>;
  if (!session || session.user.role !== "admin") return <main className="grid min-h-screen place-items-center bg-[#f8fafc]"><div className="text-sm font-medium text-slate-500">Opening administrator sign in…</div></main>;

  return <div className="min-h-screen bg-[#f8fafc] lg:flex">
    <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-100 bg-white px-5 py-6 lg:flex">
      <Link href="/" className="flex items-center gap-3 px-2"><span className="grid size-10 place-items-center rounded-2xl bg-[#15803d] text-lg font-bold text-white">S</span><span><span className="block text-sm font-bold text-slate-800">Saaf Karachi</span><span className="block text-[11px] text-slate-400">Admin portal</span></span></Link>
      <p className="mb-3 mt-11 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">City operations</p>
      <nav className="space-y-1">{links.map((link) => { const active = link.href === "/admin" ? pathname === link.href : pathname.startsWith(link.href); return <Link key={link.href} href={link.href} className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition ${active ? "bg-emerald-50 text-green-800" : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"}`}><span className="grid size-6 place-items-center" aria-hidden="true">{link.icon}</span>{link.label}</Link>; })}</nav>
      <div className="mt-auto rounded-2xl bg-[#f0fdf4] p-4"><p className="text-xs font-semibold text-green-900">Every report matters</p><p className="mt-1 text-[11px] leading-5 text-green-800/70">Review reports and coordinate a timely response.</p></div>
    </aside>
    <div className="min-w-0 flex-1">
      <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-100 bg-white/95 px-4 backdrop-blur sm:px-7 lg:px-10"><div className="flex items-center gap-3 lg:hidden"><span className="grid size-9 place-items-center rounded-xl bg-[#15803d] text-sm font-bold text-white">S</span><span className="text-sm font-bold">Saaf Karachi</span></div><span className="hidden text-xs font-medium text-slate-400 lg:block">Administration <span className="px-1.5">/</span> Karachi</span><div className="ml-auto flex items-center gap-3"><div className="hidden text-right sm:block"><p className="text-xs font-semibold text-slate-700">{session.user.name}</p><p className="text-[10px] text-slate-400">Administrator</p></div><span className="grid size-9 place-items-center rounded-full bg-[#d1fae5] text-xs font-bold text-green-800">{session.user.name.trim().charAt(0).toUpperCase()}</span><button onClick={() => { logout(); router.replace("/admin/login"); }} className="rounded-xl px-3 py-2 text-xs font-semibold text-slate-500 hover:bg-slate-50">Sign out</button></div></header>
      <nav className="flex gap-2 border-b border-slate-100 bg-white px-4 py-2 lg:hidden">{links.map((link) => <Link key={link.href} href={link.href} className={`rounded-lg px-3 py-2 text-xs font-semibold ${pathname === link.href || (link.href !== "/admin" && pathname.startsWith(link.href)) ? "bg-emerald-50 text-green-800" : "text-slate-500"}`}>{link.label}</Link>)}</nav>
      <main className="mx-auto w-full max-w-7xl px-4 py-7 sm:px-7 sm:py-9 lg:px-10">{children}</main>
    </div>
  </div>;
}
