"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { Notice } from "@/components/citizen-ui";
import { useAuth } from "@/features/auth/auth-context";

const links = [
  { href: "/citizen", label: "Overview", icon: "▦" },
  { href: "/citizen/complaints", label: "My complaints", icon: "≡" },
  { href: "/citizen/complaints/new", label: "Report an issue", icon: "+" },
];

export function CitizenShell({ children }: { children: ReactNode }) {
  const { session, authStatus, authError, retrySessionCheck, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (authStatus !== "ready") return;
    if (!session) router.replace("/login");
    else if (session.user.role !== "citizen") {
      logout("This account does not have citizen access. Sign in with a citizen account.");
      router.replace("/login");
    }
  }, [authStatus, session, router, logout]);

  if (authStatus === "checking") return <main className="grid min-h-screen place-items-center bg-slate-50"><div className="flex items-center gap-3 text-sm font-medium text-slate-500"><span className="size-5 animate-spin rounded-full border-2 border-green-700 border-t-transparent" />Checking your citizen session…</div></main>;
  if (authStatus === "error") return <main className="grid min-h-screen place-items-center bg-slate-50 px-5"><div className="w-full max-w-lg"><Notice onRetry={retrySessionCheck}>{authError}</Notice><Link href="/login" className="mt-4 inline-flex text-sm font-semibold text-green-800">Go to citizen sign in</Link></div></main>;
  if (!session || session.user.role !== "citizen") return <main className="grid min-h-screen place-items-center bg-slate-50"><div className="text-sm font-medium text-slate-500">Opening citizen sign in…</div></main>;

  return <div className="min-h-screen bg-slate-50 lg:flex">
    <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-100 bg-white px-5 py-6 lg:flex">
      <Link href="/" className="flex items-center gap-3 px-2"><span className="grid size-10 place-items-center rounded-2xl bg-green-700 text-lg font-bold text-white">S</span><span><span className="block text-sm font-bold tracking-tight text-slate-800">Saaf Karachi</span><span className="block text-[11px] text-slate-400">Citizen portal</span></span></Link>
      <p className="mb-3 mt-11 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">Your space</p>
      <nav className="space-y-1">{links.map((link) => { const active = link.href === "/citizen" ? pathname === link.href : pathname.startsWith(link.href); return <Link key={link.href} href={link.href} className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition ${active ? "bg-emerald-50 text-green-800" : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"}`}><span className="grid size-6 place-items-center rounded-md text-base" aria-hidden="true">{link.icon}</span>{link.label}</Link>; })}</nav>
      <div className="mt-auto rounded-2xl bg-[#f0fdf4] p-4"><p className="text-xs font-semibold text-green-900">A cleaner city, together</p><p className="mt-1 text-[11px] leading-5 text-green-800/70">Every report helps the right team find the right place.</p></div>
    </aside>
    <div className="min-w-0 flex-1">
      <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-100 bg-white/95 px-4 backdrop-blur sm:px-7 lg:px-10"><div className="flex items-center gap-3 lg:hidden"><span className="grid size-9 place-items-center rounded-xl bg-green-700 text-sm font-bold text-white">S</span><span className="text-sm font-bold text-slate-800">Saaf Karachi</span></div><div className="hidden text-xs font-medium text-slate-400 lg:block">Citizen services <span className="px-1.5">/</span> Karachi</div><div className="ml-auto flex items-center gap-3"><div className="hidden text-right sm:block"><p className="text-xs font-semibold text-slate-700">{session.user.name}</p><p className="text-[10px] capitalize text-slate-400">{session.user.role}</p></div><span className="grid size-9 place-items-center rounded-full bg-emerald-100 text-xs font-bold text-green-800" aria-hidden="true">{session.user.name.trim().charAt(0).toUpperCase()}</span><button onClick={() => { logout(); router.replace("/login"); }} className="rounded-xl px-3 py-2 text-xs font-semibold text-slate-500 hover:bg-slate-50 hover:text-slate-800">Sign out</button></div></header>
      <nav className="flex gap-2 overflow-x-auto border-b border-slate-100 bg-white px-4 py-2 lg:hidden">{links.map((link) => <Link key={link.href} href={link.href} className={`shrink-0 rounded-lg px-3 py-2 text-xs font-semibold ${pathname === link.href || (link.href !== "/citizen" && pathname.startsWith(link.href)) ? "bg-emerald-50 text-green-800" : "text-slate-500"}`}>{link.label}</Link>)}</nav>
      <main className="mx-auto w-full max-w-6xl px-4 py-7 sm:px-7 sm:py-9 lg:px-10">{children}</main>
    </div>
  </div>;
}
