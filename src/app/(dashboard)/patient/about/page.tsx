import type { Metadata } from 'next';
export const metadata: Metadata={title:'About the ENT Clinic in Multan',description:'Learn about Dr Sharif ENT Clinic in Multan and its approach to ear, nose and throat care.',alternates:{canonical:'/patient/about'},robots:{index:true,follow:true},openGraph:{url:'/patient/about',title:'About Dr Sharif ENT Clinic',description:'Learn about the clinic in Multan.',images:[{url:'/assets/doctor.jpg',alt:'Dr Sharif ENT Clinic'}]}};
import AboutHero from './components/AboutHero';
import MissionVision from './components/MissionVision';
import OurStory from './components/OurStory';
// import TeamSection from './components/TeamSection';
import StatsSection from './components/StatsSection';
import WhyChooseUsAbout from './components/WhyChooseUsAbout';

const AboutUsPage = () => {
  return (
    <div className="min-h-screen bg-white">
      {/* Hero Section */}
      <AboutHero />
      
      {/* Our Story */}
      <OurStory />
      
      {/* Mission & Vision */}
      <MissionVision />
      
      {/* Statistics */}
      <StatsSection />
      
      {/* Team Section
      <TeamSection /> */}
      
      {/* Why Choose Us */}
      <WhyChooseUsAbout />
    </div>
  );
};

export default AboutUsPage;
