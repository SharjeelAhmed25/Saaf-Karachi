import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen bg-[#f8fafc] text-[#1e293b]">
      <div className="mx-auto flex min-h-screen max-w-7xl flex-col px-5 py-6 sm:px-8 lg:px-12">
        <header className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3"><span className="grid size-11 place-items-center rounded-2xl bg-[#15803d] text-lg font-bold text-white">S</span><span><span className="block text-base font-bold">Saaf Karachi</span><span className="block text-[11px] text-slate-500">Civic cleanliness, together</span></span></Link>
          <Link href="/portals" className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:border-green-200 hover:text-green-800">Login / Get Started</Link>
        </header>
        <section className="grid flex-1 items-center gap-12 py-14 lg:grid-cols-[1.1fr_0.9fr] lg:py-20">
          <div>
            <p className="mb-5 inline-flex items-center gap-2 rounded-full bg-[#d1fae5] px-3.5 py-2 text-xs font-bold uppercase tracking-[0.12em] text-green-900"><span className="size-1.5 rounded-full bg-[#15803d]" />Your neighborhood, in motion</p>
            <h1 className="max-w-3xl text-5xl font-semibold leading-[1.08] tracking-[-0.045em] sm:text-6xl lg:text-[4.5rem]">A cleaner Karachi starts with <span className="text-[#15803d]">being heard.</span></h1>
            <p className="mt-6 max-w-xl text-base leading-7 text-slate-600 sm:text-lg sm:leading-8">Report waste in your area, follow every update, and help connect your community with the people who can make a difference.</p>
            <div className="mt-8 flex flex-wrap items-center gap-4"><Link href="/portals" className="rounded-xl bg-[#15803d] px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-green-900/10 hover:bg-green-800">Login / Get Started <span aria-hidden="true">→</span></Link><span className="text-xs font-medium text-slate-500">Report · Track · Help resolve</span></div>
            <div className="mt-12 flex flex-wrap gap-x-8 gap-y-3 border-t border-slate-200 pt-6 text-xs font-medium text-slate-500"><span>Made for Karachi</span><span>Clear updates at every step</span><span>One connected response</span></div>
          </div>
          <div className="rounded-[2rem] border border-emerald-100 bg-white p-5 shadow-[0_32px_80px_-50px_rgba(21,128,61,0.35)] sm:p-8">
            <div className="flex items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[0.15em] text-green-700">A simple journey</p><h2 className="mt-2 text-2xl font-semibold tracking-tight">From report to resolution</h2></div><span className="grid size-12 place-items-center rounded-2xl bg-[#d1fae5] text-2xl text-green-800" aria-hidden="true">✳</span></div>
            <ol className="mt-7 space-y-3">{[["01", "Tell us what you see", "Add the location and a few details."], ["02", "Follow the response", "See updates as your report is reviewed."], ["03", "Know when it is resolved", "Get a clear status from start to finish."]].map(([number, title, description]) => <li key={number} className="flex gap-4 rounded-2xl bg-slate-50 p-4 sm:p-5"><span className="grid size-9 shrink-0 place-items-center rounded-xl border border-emerald-100 bg-white text-xs font-bold text-green-800">{number}</span><div><h3 className="text-sm font-semibold">{title}</h3><p className="mt-1 text-xs leading-5 text-slate-500">{description}</p></div></li>)}</ol>
            <div className="mt-6 flex items-center gap-3 rounded-xl bg-[#f0fdf4] px-4 py-3"><span className="grid size-8 place-items-center rounded-full bg-white text-[#15803d]">✓</span><p className="text-xs font-medium text-green-900">Your report stays connected to its progress.</p></div>
          </div>
        </section>
        <footer className="flex flex-col gap-2 border-t border-slate-200 py-5 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between"><span>Saaf Karachi · Smart waste management and civic monitoring</span><span className="flex items-center justify-between gap-4 sm:justify-end"><span>For a cleaner, more responsive city.</span><Link href="/staff-access" className="font-medium text-slate-400 transition hover:text-green-800">Staff Access</Link></span></footer>
      </div>
    </main>
  );
}
