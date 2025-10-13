'use client';
import HeroSection from "./(dashboard)/patient/Home/components/Herosection";
import Appointment from "./(dashboard)/patient/Home/components/Appointment";
import WhyChooseUs from "./(dashboard)/patient/Home/components/WhyChooseUs";
import Services from "./(dashboard)/patient/Home/components/Services";
import Trusted from "./(dashboard)/patient/Home/components/Trusted";
import FAQs from "./(dashboard)/patient/Home/components/FAQs";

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
