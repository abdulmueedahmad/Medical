import React from 'react';
import { 
  ExclamationTriangleIcon,
  PhoneIcon,
  TruckIcon,
  ClockIcon,
  HeartIcon,
  ShieldCheckIcon,
  UserGroupIcon,
  MapPinIcon
} from '@heroicons/react/24/outline';

const EmergencyCarePage = () => {
  const emergencyServices = [
    {
      title: "24/7 Emergency Response",
      description: "Round-the-clock emergency medical response team",
      icon: ClockIcon,
      responseTime: "5-15 minutes"
    },
    {
      title: "Critical Care Management",
      description: "Advanced life support and critical care interventions",
      icon: HeartIcon,
      responseTime: "Immediate"
    },
    {
      title: "Ambulance Services",
      description: "Fully equipped ambulances with trained paramedics",
      icon: TruckIcon,
      responseTime: "8-20 minutes"
    },
    {
      title: "Trauma Care",
      description: "Specialized trauma care and emergency surgery coordination",
      icon: ShieldCheckIcon,
      responseTime: "Immediate"
    }
  ];

  const emergencyConditions = [
    "Heart Attack / Chest Pain",
    "Stroke Symptoms",
    "Severe Breathing Difficulties", 
    "Major Trauma / Accidents",
    "Severe Allergic Reactions",
    "Poisoning / Overdose",
    "Severe Burns",
    "Unconsciousness",
    "Severe Bleeding",
    "Seizures"
  ];

  const responseTeam = [
    {
      role: "Emergency Physicians",
      description: "Board-certified emergency medicine doctors",
      availability: "24/7 On-call"
    },
    {
      role: "Paramedics",
      description: "Advanced life support certified paramedics",
      availability: "24/7 Active"
    },
    {
      role: "Emergency Nurses",
      description: "Critical care trained emergency nurses",
      availability: "24/7 Standby"
    },
    {
      role: "Trauma Specialists",
      description: "Specialized trauma and critical care experts",
      availability: "On-call"
    }
  ];

  return (
    <div className="min-h-screen bg-white">
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-red-50 to-rose-100 py-20">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <div className="flex items-center space-x-3 mb-6">
                <div className="w-16 h-16 bg-red-500 rounded-2xl flex items-center justify-center">
                  <ExclamationTriangleIcon className="w-8 h-8 text-white" />
                </div>
                <div>
                  <h1 className="text-4xl lg:text-5xl font-bold text-gray-900">
                    Emergency Medical Care
                  </h1>
                  <p className="text-xl text-red-600 font-medium">
                    Urgent Healthcare When You Need It
                  </p>
                </div>
              </div>
              <p className="text-lg text-gray-600 mb-8 leading-relaxed">
                Round-the-clock emergency medical services for urgent health conditions requiring 
                immediate medical attention. Our rapid response team is equipped to handle critical 
                situations with advanced life support capabilities.
              </p>
              <div className="bg-red-100 border-l-4 border-red-500 p-6 mb-8 rounded-r-xl">
                <div className="flex items-center">
                  <ExclamationTriangleIcon className="w-6 h-6 text-red-500 mr-3" />
                  <p className="text-red-800 font-semibold">
                    For life-threatening emergencies, call immediately:
                  </p>
                </div>
                <p className="text-3xl font-bold text-red-600 mt-2">0335 6372826</p>
              </div>
              <div className="flex flex-col sm:flex-row gap-4">
                <button className="bg-red-600 hover:bg-red-700 text-white font-semibold py-4 px-8 rounded-xl transition-colors flex items-center justify-center">
                  <PhoneIcon className="w-5 h-5 mr-2" />
                  Call Emergency Line
                </button>
                <button className="bg-white border-2 border-red-600 text-red-600 hover:bg-red-50 font-semibold py-4 px-8 rounded-xl transition-colors flex items-center justify-center">
                  <MapPinIcon className="w-5 h-5 mr-2" />
                  Find Nearest Hospital
                </button>
              </div>
            </div>
            <div className="relative">
              <div className="bg-white rounded-3xl p-8 shadow-2xl">
                <div className="text-center mb-6">
                  <h3 className="text-2xl font-bold text-gray-900 mb-2">Emergency Response Times</h3>
                  <p className="text-gray-600">Average response times in urban areas</p>
                </div>
                <div className="grid grid-cols-2 gap-6">
                  <div className="text-center">
                    <div className="w-12 h-12 bg-red-100 rounded-xl flex items-center justify-center mx-auto mb-3">
                      <PhoneIcon className="w-6 h-6 text-red-600" />
                    </div>
                    <p className="font-semibold text-gray-900">Phone Response</p>
                    <p className="text-2xl font-bold text-red-600">&lt; 2 min</p>
                  </div>
                  <div className="text-center">
                    <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center mx-auto mb-3">
                      <TruckIcon className="w-6 h-6 text-blue-600" />
                    </div>
                    <p className="font-semibold text-gray-900">Ambulance</p>
                    <p className="text-2xl font-bold text-blue-600">8-20 min</p>
                  </div>
                  <div className="text-center col-span-2">
                    <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center mx-auto mb-3">
                      <HeartIcon className="w-6 h-6 text-green-600" />
                    </div>
                    <p className="font-semibold text-gray-900">Critical Care</p>
                    <p className="text-xl font-bold text-green-600">Immediate</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Emergency Services */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              Emergency Services Available
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Comprehensive emergency medical services with rapid response capabilities and advanced medical equipment.
            </p>
          </div>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {emergencyServices.map((service, index) => (
              <div key={index} className="bg-white rounded-2xl p-8 shadow-lg hover:shadow-xl transition-shadow">
                <div className="flex items-center space-x-4 mb-6">
                  <div className="w-14 h-14 bg-red-100 rounded-xl flex items-center justify-center">
                    <service.icon className="w-7 h-7 text-red-600" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-gray-900">{service.title}</h3>
                    <p className="text-red-600 font-medium">Response: {service.responseTime}</p>
                  </div>
                </div>
                <p className="text-gray-600">{service.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Emergency Conditions */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              When to Call Emergency Services
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Call our emergency line immediately if you or someone else is experiencing any of these conditions.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {emergencyConditions.map((condition, index) => (
              <div key={index} className="bg-gradient-to-br from-red-50 to-rose-100 rounded-xl p-6 border-l-4 border-red-500">
                <div className="flex items-center space-x-3">
                  <ExclamationTriangleIcon className="w-6 h-6 text-red-500 flex-shrink-0" />
                  <span className="font-medium text-gray-900">{condition}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Response Team */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              Our Emergency Response Team
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Highly trained medical professionals ready to respond to emergency situations 24/7.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {responseTeam.map((member, index) => (
              <div key={index} className="bg-white rounded-2xl p-8 shadow-lg">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-2xl font-bold text-gray-900">{member.role}</h3>
                  <span className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm font-medium">
                    {member.availability}
                  </span>
                </div>
                <p className="text-gray-600">{member.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-r from-red-600 to-rose-600">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <h2 className="text-4xl font-bold text-white mb-6">
            Emergency? Don't Wait - Call Now!
          </h2>
          <p className="text-xl text-red-100 mb-8">
            Every second counts in an emergency. Our team is standing by 24/7 to provide immediate medical assistance.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button className="bg-white text-red-600 font-semibold py-4 px-8 rounded-xl hover:bg-gray-100 transition-colors text-xl">
              🚨 CALL EMERGENCY: 0335 6372826
            </button>
            <button className="bg-transparent border-2 border-white text-white font-semibold py-4 px-8 rounded-xl hover:bg-white hover:text-red-600 transition-colors">
              Non-Emergency Consultation
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};

export default EmergencyCarePage;
