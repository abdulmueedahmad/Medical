'use client';

import Link from 'next/link';

export default function ClinicError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <section className="mx-auto flex min-h-[55vh] max-w-xl flex-col items-start justify-center gap-5 px-6 py-16">
      <p className="font-semibold text-teal-700" role="status">Temporary interruption</p>
      <h1 className="text-3xl font-bold tracking-tight text-slate-900">We couldn’t load this page.</h1>
      <p className="leading-relaxed text-slate-600">If you were submitting an appointment or payment, check its status with the clinic before submitting again.</p>
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={reset} className="rounded-lg bg-teal-700 px-5 py-3 font-semibold text-white hover:bg-teal-800">Try again</button>
        <Link href="/patient/contact-us" className="rounded-lg border border-slate-300 px-5 py-3 font-semibold text-slate-800">Contact the clinic</Link>
      </div>
    </section>
  );
}
