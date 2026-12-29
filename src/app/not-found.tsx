import Link from 'next/link';

export default function NotFound() {
  return (
    <section className="mx-auto flex min-h-[55vh] max-w-xl flex-col items-start justify-center gap-5 px-6 py-16">
      <p className="font-semibold text-teal-700">Page not found</p>
      <h1 className="text-3xl font-bold tracking-tight text-slate-900">This page is unavailable.</h1>
      <p className="leading-relaxed text-slate-600">The link may have changed. You can return to the clinic homepage or contact our team for help.</p>
      <div className="flex flex-wrap gap-3">
        <Link href="/" className="rounded-lg bg-teal-700 px-5 py-3 font-semibold text-white hover:bg-teal-800">Clinic home</Link>
        <Link href="/patient/contact-us" className="rounded-lg border border-slate-300 px-5 py-3 font-semibold text-slate-800">Contact the clinic</Link>
      </div>
    </section>
  );
}
