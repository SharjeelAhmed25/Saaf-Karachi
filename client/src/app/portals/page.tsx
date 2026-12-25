import Link from "next/link";

export default function PortalSelectionPage() {
  return (
    <main className="min-h-screen bg-[#f8fafc] px-5 py-6 text-[#1e293b] sm:px-8 lg:px-12">
      <div className="mx-auto flex min-h-[calc(100vh-3rem)] max-w-7xl flex-col">
        <header className="flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-3" aria-label="Saaf Karachi home">
            <span className="grid size-11 place-items-center rounded-2xl bg-[#15803d] text-lg font-bold text-white">S</span>
            <span><span className="block text-base font-bold">Saaf Karachi</span><span className="block text-[11px] text-slate-500">Civic cleanliness, together</span></span>
          </Link>
          <Link href="/" className="shrink-0 text-sm font-semibold text-slate-500 transition hover:text-green-800">Back to home</Link>
        </header>

        <section className="mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center py-12 sm:py-16">
          <div className="mb-9 max-w-2xl text-center sm:mb-11">
            <p className="inline-flex items-center gap-2 rounded-full bg-[#d1fae5] px-3.5 py-2 text-xs font-bold uppercase tracking-[0.14em] text-green-900"><span className="size-1.5 rounded-full bg-[#15803d]" />Citizen services</p>
            <h1 className="mt-5 text-3xl font-semibold tracking-tight sm:text-4xl lg:text-5xl">Choose your portal</h1>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-slate-500 sm:text-base">Report waste concerns in your neighborhood and follow each update through resolution.</p>
          </div>

          <article className="w-full max-w-lg rounded-[1.75rem] border border-emerald-200 bg-white p-6 shadow-[0_28px_70px_-48px_rgba(21,128,61,0.3)] sm:p-8">
            <div className="flex items-start gap-4">
              <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-[#d1fae5] text-lg font-bold text-[#15803d]" aria-hidden="true">C</span>
              <div className="min-w-0 pt-0.5">
                <h2 className="text-xl font-semibold tracking-tight text-slate-900">Citizen Portal</h2>
                <p className="mt-2 text-sm leading-6 text-slate-600">Submit a neighborhood report, keep its location and details together, and track the response from review to resolution.</p>
              </div>
            </div>
            <div className="mt-6 flex flex-wrap gap-2 border-t border-slate-100 pt-5">
              <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-medium text-green-900">Submit reports</span>
              <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-medium text-green-900">Track progress</span>
            </div>
            <Link href="/login" className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#15803d] px-4 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-green-800 focus:outline-none focus:ring-4 focus:ring-green-100">
              Continue as citizen <span aria-hidden="true">→</span>
            </Link>
          </article>

          <p className="mt-6 text-center text-xs leading-5 text-slate-400">Your reports and updates stay together in one place.</p>
        </section>

        <footer className="flex flex-col items-center justify-between gap-3 border-t border-slate-200 py-5 text-xs text-slate-500 sm:flex-row">
          <span>Saaf Karachi · Smart waste management and civic monitoring</span>
          <Link href="/staff-access" className="font-medium text-slate-400 transition hover:text-green-800">Staff Access</Link>
        </footer>
      </div>
    </main>
  );
}
