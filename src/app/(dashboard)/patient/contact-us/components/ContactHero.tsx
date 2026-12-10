"use client";

import {
  ChatBubbleLeftRightIcon,
  ClockIcon,
  EnvelopeIcon,
  HeartIcon,
  MapPinIcon,
  PhoneIcon
} from '@heroicons/react/24/outline';

const ContactHero = () => {
  const quickContacts = [
    {
      icon: PhoneIcon,
      title: "Contact Us",
      info: "0335 6372826",
      description: "24/7 Emergency Line",
      color: "blue",
      action: "https://wa.me/923356372826",
      isExternal: true
    },
    {
      icon: EnvelopeIcon,
      title: "Email Us",
      info: "drnhm920@gmail.com",
      description: "Open your email app to send a message",
      color: "green",
      action: "mailto:drnhm920@gmail.com?subject=ENT%20Clinic%20Inquiry",
      isExternal: false
    },
    {
      icon: MapPinIcon,
      title: "Visit Us",
      info: "Multan, Pakistan",
      description: "Main Healthcare Center",
      color: "purple",
      action: "https://g.page/r/CfogwzEoj55oEBM",
      isExternal: true
    },
    {
      icon: ClockIcon,
      title: "Working Hours",
      info: "Mon-Sat: 4:00 PM - 9:00 PM",
      // description: "Always here for you",
      color: "orange",
      action: null,
      isExternal: false
    }
  ];

  return (
    <section className="relative bg-gradient-to-br from-blue-600 via-blue-700 to-cyan-600 py-20 overflow-hidden">
      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-10">
        <div className="absolute top-0 left-0 w-96 h-96 bg-white rounded-full -translate-x-48 -translate-y-48"></div>
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-white rounded-full translate-x-48 translate-y-48"></div>
      </div>
      
      <div className="relative max-w-7xl mx-auto px-6">
        <div className="text-center mb-16">
          <div className="flex justify-center mb-6">
            <div className="w-20 h-20 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm">
              <ChatBubbleLeftRightIcon className="w-10 h-10 text-white" />
            </div>
          </div>
          
          <h1 className="text-5xl md:text-6xl font-bold text-white mb-6">
            Get in <span className="text-cyan-300">Touch</span>
          </h1>
          
          <p className="text-xl text-blue-100 max-w-3xl mx-auto mb-8">
            We're here to provide you with exceptional healthcare services. 
            Reach out to us anytime for medical consultations, emergency care, 
            or general inquiries about our ENT healthcare services.
          </p>
          
          <div className="flex items-center justify-center space-x-2 text-blue-100">
            <HeartIcon className="w-5 h-5 text-red-400" />
            <span className="text-lg">Your health is our priority</span>
            <HeartIcon className="w-5 h-5 text-red-400" />
          </div>
        </div>

        {/* Quick Contact Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {quickContacts.map((contact, index) => {
            const CardWrapper = contact.action ? 'a' : 'div';
            const cardProps = contact.action ? {
              href: contact.action,
              target: contact.isExternal ? '_blank' : undefined,
              rel: contact.isExternal ? 'noopener noreferrer' : undefined
            } : {};
            
            return (
              <CardWrapper 
                key={index}
                {...cardProps}
                className={`bg-white/10 backdrop-blur-sm rounded-2xl p-6 border border-white/20 hover:bg-white/20 transition-all duration-300 group ${
                  contact.action ? 'cursor-pointer hover:scale-105' : ''
                }`}
              >
              <div className={`w-12 h-12 bg-${contact.color}-500/20 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300`}>
                <contact.icon className={`w-6 h-6 text-${contact.color}-300`} />
              </div>
              
              <h3 className="text-lg font-semibold text-white mb-2">
                {contact.title}
              </h3>
              
              <p className="text-cyan-200 font-medium mb-1">
                {contact.info}
              </p>
              
              <p className="text-blue-200 text-sm">
                {contact.description}
              </p>
            </CardWrapper>
            );
          })}
        </div>

        {/* Emergency Notice */}
        <div className="mt-12 text-center">
          <div className="inline-flex items-center space-x-3 bg-red-500/20 border border-red-400/30 rounded-full px-6 py-3 backdrop-blur-sm">
            <div className="w-3 h-3 bg-red-400 rounded-full animate-pulse"></div>
            <span className="text-white font-medium">
              For medical emergencies, Contact Us immediately at 0335 6372826
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ContactHero;
