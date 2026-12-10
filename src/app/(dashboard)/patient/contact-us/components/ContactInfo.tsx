"use client";

import {
  BuildingOfficeIcon,
  ClockIcon,
  EnvelopeIcon,
  MapPinIcon,
  PhoneIcon,
  ShieldCheckIcon,
  UserGroupIcon
} from '@heroicons/react/24/outline';

const ContactInfo = () => {
  const contactDetails = [
    {
      icon: PhoneIcon,
      title: "Phone Number",
      primary: "0335 6372826",
      secondary: "24/7 Emergency Line",
      action: "https://wa.me/923356372826",
      color: "blue",
      isExternal: true
    },
    {
      icon: EnvelopeIcon,
      title: "Email Address",
      primary: "drnhm920@gmail.com",
      secondary: "Open your email app to send a message",
      action: "mailto:drnhm920@gmail.com?subject=ENT%20Clinic%20Inquiry",
      color: "green",
      isExternal: false
    },
    {
      icon: MapPinIcon,
      title: "Location",
      primary: "Multan, Pakistan",
      secondary: "Main Healthcare Center",
      action: "https://g.page/r/CfogwzEoj55oEBM",
      color: "purple",
      isExternal: true
    },
    {
      icon: ClockIcon,
      title: "Working Hours",
      primary: "24/7 Available",
      secondary: "Always here for you",
      action: null,
      color: "orange",
      isExternal: false
    }
  ];

  const officeHours = [
    { day: "Monday - Friday", hours: "4:00 PM - 8:00 PM", type: "regular" },
    { day: "Saturday", hours: "4:00 PM - 6:00 PM", type: "regular" },
    { day: "Sunday", hours: "Closed", type: "regular" },
    { day: "Emergency Services", hours: "24/7 Available", type: "emergency" }
  ];

  const services = [
    // {
    //   icon: HeartIcon,
    //   title: "Home Care Services",
    //   description: "Professional medical care in the comfort of your home"
    // },
    {
      icon: UserGroupIcon,
      title: "Medical Consultations",
      description: "Expert medical advice and treatment plans"
    },
    {
      icon: ShieldCheckIcon,
      title: "Emergency Care",
      description: "Immediate medical response for urgent situations"
    },
    {
      icon: BuildingOfficeIcon,
      title: "Clinic Visits",
      description: "Comprehensive medical examinations at our facility"
    }
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h2 className="text-3xl font-bold text-gray-900 mb-4">
          Contact Information
        </h2>
        <p className="text-lg text-gray-600">
          Get in touch with our healthcare team. We're here to provide you with 
          exceptional medical care and support whenever you need it.
        </p>
      </div>

      {/* Contact Details */}
      <div className="space-y-4">
        {contactDetails.map((contact, index) => {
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
              className={`block bg-white rounded-xl p-6 border border-gray-200 hover:border-blue-300 hover:shadow-md transition-all duration-300 group ${
                contact.action ? 'cursor-pointer hover:scale-[1.02]' : ''
              }`}
            >
            <div className="flex items-start space-x-4">
              <div className={`w-12 h-12 bg-${contact.color}-100 rounded-xl flex items-center justify-center group-hover:bg-${contact.color}-200 transition-colors`}>
                <contact.icon className={`w-6 h-6 text-${contact.color}-600`} />
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-gray-900 mb-1">
                  {contact.title}
                </h3>
                <p className="text-blue-600 font-medium mb-1">
                  {contact.primary}
                </p>
                <p className="text-gray-600 text-sm">
                  {contact.secondary}
                </p>
              </div>
            </div>
            </CardWrapper>
          );
        })}
      </div>

      {/* Office Hours */}
      <div className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-2xl p-6 border border-blue-100">
        <div className="flex items-center space-x-3 mb-6">
          <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center">
            <ClockIcon className="w-5 h-5 text-white" />
          </div>
          <h3 className="text-xl font-bold text-gray-900">Office Hours</h3>
        </div>
        
        <div className="space-y-3">
          {officeHours.map((schedule, index) => (
            <div 
              key={index}
              className={`flex justify-between items-center py-2 px-3 rounded-lg ${
                schedule.type === 'emergency' 
                  ? 'bg-red-100 border border-red-200' 
                  : 'bg-white/70'
              }`}
            >
              <span className={`font-medium ${
                schedule.type === 'emergency' ? 'text-red-800' : 'text-gray-700'
              }`}>
                {schedule.day}
              </span>
              <span className={`font-semibold ${
                schedule.type === 'emergency' ? 'text-red-600' : 'text-blue-600'
              }`}>
                {schedule.hours}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Services Overview */}
      <div className="bg-white rounded-2xl p-6 border border-gray-200">
        <h3 className="text-xl font-bold text-gray-900 mb-6">Our Services</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {services.map((service, index) => (
            <div key={index} className="flex items-start space-x-3 p-3 rounded-lg hover:bg-gray-50 transition-colors">
              <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                <service.icon className="w-4 h-4 text-blue-600" />
              </div>
              <div>
                <h4 className="font-semibold text-gray-900 text-sm mb-1">
                  {service.title}
                </h4>
                <p className="text-gray-600 text-xs">
                  {service.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-gradient-to-r from-green-600 to-blue-600 rounded-2xl p-6 text-white">
        <h3 className="text-xl font-bold mb-4">Need Immediate Help?</h3>
        <p className="text-green-100 mb-6">
          For medical emergencies or urgent care needs, don't hesitate to contact us immediately.
        </p>
        <div className="flex flex-col sm:flex-row gap-3">
          <a
            href="tel:03356372826"
            className="bg-white/20 hover:bg-white/30 text-white font-semibold py-3 px-6 rounded-xl transition-colors text-center backdrop-blur-sm border border-white/20"
          >
            Call Emergency Line
          </a>
          <a
            href="/patient/book-appointment"
            className="bg-white text-blue-600 hover:bg-gray-100 font-semibold py-3 px-6 rounded-xl transition-colors text-center"
          >
            Book Appointment
          </a>
        </div>
      </div>
    </div>
  );
};

export default ContactInfo;
