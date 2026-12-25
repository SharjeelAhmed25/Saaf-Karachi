import Link from "next/link";

const staffPortals = [
  {
    title: "Admin Portal",
    description: "Review community reports, coordinate worker assignments, and oversee the city response.",
    href: "/admin/login",
    action: "Admin sign in",
    icon: "A",
    accent: "bg-[#d1fae5]",
  },
  {
    title: "Worker Portal",
    description: "View cleanup tasks assigned to you and share progress with the operations team.",
    href: "/worker/login",
    action: "Worker sign in",
    icon: "W",
    accent: "bg-lime-100",
  },
];

export default function StaffAccessPage() {
  return (
    <main className="min-h-screen bg-[#f8fafc] px-5 py-6 text-[#1e293b] sm:px-8 lg:px-12">
      <div className="mx-auto flex min-h-[calc(100vh-3rem)] max-w-7xl flex-col">
        <header className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3" aria-label="Saaf Karachi home"><span className="grid size-11 place-items-center rounded-2xl bg-[#15803d] text-lg font-bold text-white">S</span><span><span className="block text-base font-bold">Saaf Karachi</span><span className="block text-[11px] text-slate-500">Civic cleanliness, together</span></span></Link>
          <Link href="/" className="text-sm font-semibold text-slate-500 transition hover:text-green-800">← Back to home</Link>
        </header>

        <section className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center py-12 sm:py-16">
          <div className="mx-auto mb-10 max-w-2xl text-center sm:mb-12">
            <p className="inline-flex items-center gap-2 rounded-full bg-[#d1fae5] px-3.5 py-2 text-xs font-bold uppercase tracking-[0.14em] text-green-900"><span className="size-1.5 rounded-full bg-[#15803d]" />Authorized team members</p>
            <h1 className="mt-5 text-3xl font-semibold tracking-tight sm:text-4xl lg:text-5xl">Staff Access</h1>
            <p className="mt-3 text-sm leading-6 text-slate-500 sm:text-base">Choose the staff workspace for your role.</p>
          </div>

          <div className="mx-auto grid w-full max-w-4xl gap-5 md:grid-cols-2">
            {staffPortals.map((portal) => (
              <article key={portal.title} className="flex flex-col rounded-[1.6rem] border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:border-emerald-200 hover:shadow-lg sm:p-8">
                <span className={`grid size-12 place-items-center rounded-2xl text-base font-bold text-[#15803d] ${portal.accent}`}>{portal.icon}</span>
                <h2 className="mt-6 text-xl font-semibold tracking-tight">{portal.title}</h2>
                <p className="mt-3 min-h-14 text-sm leading-6 text-slate-600">{portal.description}</p>
                <Link href={portal.href} className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#15803d] px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-green-800 focus:outline-none focus:ring-4 focus:ring-green-100">{portal.action}<span aria-hidden="true">→</span></Link>
              </article>
            ))}
          </div>
          <p className="mx-auto mt-7 max-w-xl text-center text-xs leading-5 text-slate-400">Staff accounts are checked against their assigned role when they sign in.</p>
        </section>

        <footer className="border-t border-slate-200 py-5 text-center text-xs text-slate-500">Saaf Karachi · Smart waste management and civic monitoring</footer>
      </div>
    </main>
  );
}
