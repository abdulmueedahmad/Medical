'use client';
import Appointment from "./(dashboard)/patient/Home/components/Appointment";
import FAQs from "./(dashboard)/patient/Home/components/FAQs";
import HeroSection from "./(dashboard)/patient/Home/components/Herosection";
import HomeMap from "./(dashboard)/patient/Home/components/HomeMap";
import Services from "./(dashboard)/patient/Home/components/Services";
import WhyChooseUs from "./(dashboard)/patient/Home/components/WhyChooseUs";

export default function Home() {
  return (
    <div>
      <HeroSection />
      <Appointment />
      <section className="mx-auto max-w-6xl px-5 py-8"><div className="flex flex-col gap-4 rounded-2xl border border-teal-200 bg-teal-50 p-6 md:flex-row md:items-center md:justify-between"><div><h2 className="text-xl font-bold text-teal-950">Already booked an appointment?</h2><p className="mt-1 text-sm text-teal-950">View your booking status or doctor-approved visit information with your private access code.</p></div><a href="/patient-portal" className="rounded-lg bg-teal-800 px-5 py-3 text-center font-semibold text-white">Patient portal</a></div></section>
      <WhyChooseUs />
      <Services />
      <HomeMap />
      <FAQs />
    </div>
  );
}
