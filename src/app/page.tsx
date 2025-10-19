'use client';
import Appointment from "./(dashboard)/patient/Home/components/Appointment";
import FAQs from "./(dashboard)/patient/Home/components/FAQs";
import HeroSection from "./(dashboard)/patient/Home/components/Herosection";
import Services from "./(dashboard)/patient/Home/components/Services";
import Trusted from "./(dashboard)/patient/Home/components/Trusted";
import WhyChooseUs from "./(dashboard)/patient/Home/components/WhyChooseUs";

export default function Home() {
  return (
    <div>
      <HeroSection />
      <Appointment />
      <WhyChooseUs />
      <Services />
      <Trusted />
      <FAQs />
    </div>
  );
}
