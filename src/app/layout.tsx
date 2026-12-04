import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Header from "@/components/shared/header";
import Footer from "@/components/shared/footer";
import ClinicChat from "@/components/ClinicChat";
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
  title: "Health at Home - Quality Healthcare Services",
  description: "Professional healthcare services delivered to your home. Quality medical care, consultation, and emergency services.",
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
        {/* Third-party analytics disabled on the clinic site until a privacy-reviewed consent mechanism exists. */}
        <Header />
        <main className="min-h-screen">
          {children}
        </main>
        <Footer />
        <ClinicChat />
        <Script id="clinic-offline-registration" strategy="afterInteractive">{`if ("serviceWorker" in navigator && window.isSecureContext) { navigator.serviceWorker.register("/sw.js", {scope:"/"}).catch(function(){console.warn("Offline clinic mode unavailable")}); }`}</Script>
      </body>
    </html>
  );
}
