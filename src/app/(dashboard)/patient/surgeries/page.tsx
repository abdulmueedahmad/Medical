import Link from 'next/link';
import { surgeries } from '@/lib/clinic-surgeries.mjs';

export const metadata = { title: 'Surgeries & Prices | Dr. Sharif ENT Clinic', description: 'View estimated ENT surgery costs and request a surgical consultation.' };

export default function SurgeriesPage() {
  const format = (n: number) => n.toLocaleString('en-PK');
  return (
    <main className="min-h-screen bg-slate-50 px-4 py-12 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 rounded-2xl bg-teal-900 p-8 text-white sm:p-12">
          <p className="mb-3 text-sm font-semibold uppercase tracking-wider text-teal-100">Dr. Sharif ENT Clinic</p>
          <h1 className="text-3xl font-bold sm:text-5xl">Surgeries &amp; Prices</h1>
          <p className="mt-4 max-w-2xl text-teal-50">Explore available ENT procedures, estimated costs and request an appointment for a surgical consultation.</p>
        </div>
        <p className="mb-8 rounded-xl border border-teal-200 bg-teal-50 p-4 text-sm text-teal-950">Prices are estimates, not final quotations. Your doctor will assess your suitability, explain risks and alternatives, and confirm the treatment plan and final charges. Booking a consultation does not confirm a surgery date.</p>
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {surgeries.map(s => (
            <article key={s.id} className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-xl font-semibold text-slate-900">{s.name}</h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">{s.description}</p>
              <p className="mt-6 text-xs font-medium uppercase tracking-wide text-slate-500">Estimated procedure cost</p>
              <p className="mb-6 mt-1 text-xl font-bold text-teal-800">PKR {format(s.minPrice)} – {format(s.maxPrice)}</p>
              <Link className="mt-auto rounded-lg bg-teal-800 px-4 py-3 text-center font-semibold text-white hover:bg-teal-900" href={'/patient/book-appointment?surgery='+encodeURIComponent(s.id)+'&service='+encodeURIComponent(s.name)+'#appointment-form'}>Book surgical consultation</Link>
            </article>
          ))}
        </div>
      </div>
    </main>
  );
}
