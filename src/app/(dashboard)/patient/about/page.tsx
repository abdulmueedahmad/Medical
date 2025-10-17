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
