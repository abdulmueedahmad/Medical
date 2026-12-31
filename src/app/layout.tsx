import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Header from "@/components/shared/header";
import Footer from "@/components/shared/footer";
import ClinicChat from "@/components/ClinicChat";
import ClinicInstall from "@/components/ClinicInstall";
import ClinicNewYearGreeting from "@/components/ClinicNewYearGreeting";
import Script from "next/script";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL('https://www.drsharifentclinic.com'),
  title: { default: 'Dr Sharif Shahid | ENT Clinic in Multan', template: '%s | Dr Sharif ENT Clinic' },
  description: 'Information about Dr Sharif Shahid’s ENT clinic in Multan, ear, nose and throat consultations, clinic location and appointment enquiries.',
  robots: { index: false, follow: false },
  icons: {icon:[{url:'/clinic-brand-icon-v2-192.png',sizes:'192x192',type:'image/png'},{url:'/clinic-brand-icon-v2-512.png',sizes:'512x512',type:'image/png'}],apple:[{url:'/clinic-brand-icon-v2-180.png',sizes:'180x180',type:'image/png'}]},
  openGraph: { type: 'website', siteName: 'Dr Sharif ENT Clinic', locale: 'en_PK', images: [{url:'/assets/doctor.jpg',alt:'Dr Sharif ENT Clinic'}] },
  twitter: {card:'summary_large_image',images:['/assets/doctor.jpg']},
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <Script id="clinic-install-capture" strategy="beforeInteractive">{`window.addEventListener('beforeinstallprompt',function(e){if(typeof e.prompt==='function'){e.preventDefault();window.__clinicInstallEvent=e;}});window.addEventListener('appinstalled',function(){window.__clinicInstallEvent=null;});`}</Script>
        {/* Third-party analytics disabled on the clinic site until a privacy-reviewed consent mechanism exists. */}
        <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-lg focus:bg-white focus:p-3 focus:text-teal-900">Skip to main content</a>
        <Header />
        <ClinicNewYearGreeting />
        <ClinicInstall />
        <main id="main-content" className="min-h-screen">
          {children}
        </main>
        <Footer />
        <nav aria-label="Website policies" className="flex flex-wrap justify-center gap-5 bg-white px-4 py-4 text-sm text-gray-800">
          <a href="/patient-portal" className="underline">Patient portal</a>
          <a href="/privacy-policy" className="underline">Privacy Policy</a>
          <a href="/terms-of-service" className="underline">Terms of Service</a>
        </nav>
        <ClinicChat />
        <Script src="/clinic-patient-booking.js" strategy="afterInteractive" />
        <Script id="clinic-offline-registration" strategy="afterInteractive">{`if ("serviceWorker" in navigator && window.isSecureContext) { navigator.serviceWorker.register("/sw.js", {scope:"/"}).catch(function(){console.warn("Offline clinic mode unavailable")}); }`}</Script>
      </body>
    </html>
  );
}
