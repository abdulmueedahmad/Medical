"use client";

import ContactFAQ from './components/ContactFAQ';
import ContactForm from './components/ContactForm';
import ContactHero from './components/ContactHero';
import ContactInfo from './components/ContactInfo';
import EmergencyContact from './components/EmergencyContact';
import LocationMap from './components/LocationMap';

const ContactUsPage = () => {
  return (
    <div className="min-h-screen bg-white">
      {/* Hero Section */}
      <ContactHero />
      
      {/* Contact Information & Form */}
      <div className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            <ContactInfo />
            <ContactForm />
          </div>
        </div>
      </div>
      
      {/* Emergency Contact */}
      <EmergencyContact />
      
      {/* Location & Map */}
      <LocationMap />
      
      {/* FAQ Section */}
      <ContactFAQ />
    </div>
  );
};

export default ContactUsPage;
