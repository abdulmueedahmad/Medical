import type { Metadata } from 'next';
import Link from 'next/link';
export const metadata: Metadata={title:'Terms of Service',description:'Terms for using the Dr Sharif ENT Clinic website.',alternates:{canonical:'/terms-of-service'}};
export default function TermsOfService(){return <article className="mx-auto max-w-3xl px-5 py-12 leading-relaxed text-gray-900">
<h1 className="text-3xl font-bold">Terms of Service</h1>
<p className="mt-4">This website is operated by Dr Sharif ENT Clinic in Multan, Pakistan. It provides clinic information, appointment requests and authorized clinical administration.</p>
<h2 className="mt-6 text-xl font-semibold">Appointments and medical information</h2>
<p>Appointment requests are subject to clinic confirmation and availability. Online content and general chat do not replace a consultation, diagnosis or emergency medical assistance. Contact emergency services in an emergency.</p>
<h2 className="mt-6 text-xl font-semibold">Responsible use</h2>
<p>Provide accurate information when using clinic services. Do not impersonate others, submit abusive or misleading content, access accounts or records without permission, or interfere with website security. Staff accounts and backup controls are restricted to authorized personnel.</p>
<h2 className="mt-6 text-xl font-semibold">Payments and availability</h2>
<p>Where payment options are available, verify the clinic's instructions and payment status. A submitted request or reference is not proof of a confirmed appointment or accepted payment. Contact the clinic for clarification, corrections or cancellation arrangements.</p>
<h2 className="mt-6 text-xl font-semibold">Google Drive backup feature</h2>
<p>The proposed backup integration is for authorized clinic operators. Do not use it for unrelated files or unauthorized disclosures. Operators must preserve access to their recovery keys, protect credentials and verify backup restoration. Automatic medical data backups are not currently enabled by this integration.</p>
<h2 className="mt-6 text-xl font-semibold">Privacy and contact</h2>
<p>See our <Link href="/privacy-policy" className="underline">Privacy Policy</Link> for information handling. For assistance call <a href="tel:+923356372826" className="underline">+92 335 6372826</a>.</p>
<p className="mt-6"><Link href="/" className="underline">Return to home</Link></p>
</article>}
