"use client";

import Script from 'next/script';
import ContactFAQ from './components/ContactFAQ';
import ContactForm from './components/ContactForm';
import ContactHero from './components/ContactHero';
import ContactInfo from './components/ContactInfo';
import LocationMap from './components/LocationMap';

const ContactUsPage = () => {
  return (
    <div className="min-h-screen bg-white">
      <Script
        id="local-business-schema"
        type="application/ld+json"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "MedicalClinic",
            "name": "Dr Sharif Shahid Endoscopic ENT Head & Neck Surgery Clinic",
            "url": "https://www.drsharifentclinic.com",
            "telephone": "+92 335 6372826",
            "address": {
              "@type": "PostalAddress",
              "streetAddress": "Shop No. 53, Alam Sher Plaza, Nishtar Road, Lalazar Colony",
              "addressLocality": "Multan",
              "addressRegion": "Punjab",
              "addressCountry": "PK"
            },
            "geo": {
              "@type": "GeoCoordinates",
              "latitude": 30.2032938,
              "longitude": 71.446558
            },
            "image": "https://www.drsharifentclinic.com/assets/doctor.jpg",
            "hasMap": "https://g.page/r/CfogwzEoj55oEBM",
            "openingHoursSpecification": [
              {
                "@type": "OpeningHoursSpecification",
                "dayOfWeek": [
                  "Monday",
                  "Tuesday",
                  "Wednesday",
                  "Thursday",
                  "Friday"
                ],
                "opens": "16:00",
                "closes": "20:00"
              },
              {
                "@type": "OpeningHoursSpecification",
                "dayOfWeek": "Saturday",
                "opens": "16:00",
                "closes": "18:00"
              }
            ]
          })
        }}
      />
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
      
      
      {/* Location & Map */}
      <LocationMap />
      
      {/* FAQ Section */}
      <ContactFAQ />
    </div>
  );
};

export default ContactUsPage;
