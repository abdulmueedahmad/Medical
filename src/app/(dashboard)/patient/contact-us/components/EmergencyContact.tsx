"use client";

import {
  ClockIcon,
  ExclamationTriangleIcon,
  HeartIcon,
  PhoneIcon,
  ShieldCheckIcon,
  UserGroupIcon
} from '@heroicons/react/24/outline';

const EmergencyContact = () => {
  const emergencyServices = [
    {
      icon: PhoneIcon,
      title: "Emergency Contact Number",
      contact: "0335 6372826",
      description: "24/7 immediate medical response",
      action: "tel:03356372826",
      color: "red"
    },
    {
      icon: UserGroupIcon,
      title: "Patient Support Desk",
      contact: "Available During Clinic Hours",
      description: "Guidance and assistance for all ENT consultations",
      action: "#",
      color: "blue"
    },
    {
      icon: HeartIcon,
      title: "Critical Care",
      contact: "Immediate Response",
      description: "Life-threatening emergencies",
      action: "tel:03356372826",
      color: "purple"
    }
  ];

  const emergencyTypes = [
    {
      category: "Ear Emergencies",
      symptoms: ["Sudden hearing loss", "Severe ear pain", "Foreign object in ear", "Ear bleeding or discharge"],
      icon: HeartIcon,
      color: "red"
    },
    {
      category: "Nose & Sinus Emergencies",
      symptoms: ["Heavy or persistent nosebleed", "Severe nasal blockage", "Facial swelling or sinus pain", "Foreign object in nose"],
      icon: ShieldCheckIcon,
      color: "blue"
    },
    {
      category: "Throat Emergencies",
      symptoms: ["Difficulty breathing or swallowing", "Severe throat pain", "Tonsil or neck swelling", "Voice loss or hoarseness"],
      icon: ExclamationTriangleIcon,
      color: "orange"
    },
    {
      category: "Allergic & Infection Emergencies",
      symptoms: ["Severe allergic reaction affecting breathing", "High fever with ear or throat infection", "Swelling of Throat or Neck", "Sudden dizziness or vertigo"],
      icon: UserGroupIcon,
      color: "purple"
    }

  ];

  const emergencySteps = [
    {
      step: "1",
      title: "Call Immediately",
      description: "Dial 0335 6372826 for emergency medical assistance"
    },
    {
      step: "2",
      title: "Stay Calm",
      description: "Provide clear information about the emergency situation"
    },
    {
      step: "3",
      title: "Follow Instructions",
      description: "Listen to our medical team's guidance while help is on the way"
    },
    {
      step: "4",
      title: "Prepare for Arrival",
      description: "Ensure easy access for our emergency response team"
    }
  ];

  return (
    <section className="py-20 bg-gradient-to-br from-red-50 via-orange-50 to-yellow-50">
      <div className="max-w-7xl mx-auto px-6">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="flex justify-center mb-6">
            <div className="w-20 h-20 bg-red-600 rounded-2xl flex items-center justify-center">
              <ExclamationTriangleIcon className="w-10 h-10 text-white" />
            </div>
          </div>
          <h2 className="text-4xl font-bold text-gray-900 mb-4">
            Emergency Medical Services
          </h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            When every second counts, our emergency medical team is ready to respond.
            Available 24/7 for all medical emergencies in Multan and surrounding areas.
          </p>
        </div>

        {/* Emergency Contact Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
          {emergencyServices.map((service, index) => (
            <a
              key={index}
              href={service.action}
              className="bg-white rounded-2xl p-6 border-2 border-gray-200 hover:border-red-300 hover:shadow-xl transition-all duration-300 group"
            >
              <div className="text-center">
                <div className={`w-16 h-16 bg-${service.color}-100 rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:bg-${service.color}-200 transition-colors`}>
                  <service.icon className={`w-8 h-8 text-${service.color}-600`} />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">
                  {service.title}
                </h3>
                <p className={`text-${service.color}-600 font-bold text-lg mb-2`}>
                  {service.contact}
                </p>
                <p className="text-gray-600 text-sm">
                  {service.description}
                </p>
              </div>
            </a>
          ))}
        </div>

        {/* Emergency Response Steps */}
        <div className="bg-white rounded-2xl p-8 shadow-xl border border-gray-100 mb-16">
          <div className="text-center mb-8">
            <h3 className="text-2xl font-bold text-gray-900 mb-4">
              What to Do in an Emergency
            </h3>
            <p className="text-gray-600">
              Follow these steps when calling for emergency medical assistance
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {emergencySteps.map((step, index) => (
              <div key={index} className="text-center">
                <div className="w-12 h-12 bg-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-white font-bold text-lg">{step.step}</span>
                </div>
                <h4 className="font-bold text-gray-900 mb-2">{step.title}</h4>
                <p className="text-gray-600 text-sm">{step.description}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Emergency Types */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div>
            <h3 className="text-2xl font-bold text-gray-900 mb-6">
              When to Call Emergency Services
            </h3>
            <div className="space-y-4">
              {emergencyTypes.map((type, index) => (
                <div key={index} className="bg-white rounded-xl p-6 border border-gray-200 hover:shadow-md transition-shadow">
                  <div className="flex items-start space-x-4">
                    <div className={`w-10 h-10 bg-${type.color}-100 rounded-xl flex items-center justify-center flex-shrink-0`}>
                      <type.icon className={`w-5 h-5 text-${type.color}-600`} />
                    </div>
                    <div className="flex-1">
                      <h4 className="font-bold text-gray-900 mb-2">{type.category}</h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                        {type.symptoms.map((symptom, idx) => (
                          <div key={idx} className="flex items-center space-x-2">
                            <div className={`w-1.5 h-1.5 bg-${type.color}-500 rounded-full`}></div>
                            <span className="text-gray-600 text-sm">{symptom}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            {/* Emergency Contact Info */}
            <div className="bg-gradient-to-br from-red-600 to-red-700 rounded-2xl p-8 text-white mb-6">
              <div className="text-center">
                <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <PhoneIcon className="w-8 h-8 text-white" />
                </div>
                <h3 className="text-2xl font-bold mb-2">Emergency Hotline</h3>
                <a
                  href="tel:03356372826"
                  className="text-4xl font-bold text-white hover:text-red-200 transition-colors"
                >
                  0335 6372826
                </a>
                <p className="text-red-100 mt-4">
                  Available 24 hours a day, 7 days a week
                </p>
              </div>
            </div>

            {/* Response Time */}
            <div className="bg-white rounded-2xl p-6 border border-gray-200">
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center">
                  <ClockIcon className="w-5 h-5 text-blue-600" />
                </div>
                <h4 className="text-lg font-bold text-gray-900">Response Time</h4>
              </div>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Emergency Response</span>
                  <span className="font-semibold text-red-600">5-10 minutes</span>
                </div>
                {/* <div className="flex justify-between items-center">
                  <span className="text-gray-600">Mobile Unit Dispatch</span>
                  <span className="font-semibold text-blue-600">3-7 minutes</span>
                </div> */}
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Phone Consultation</span>
                  <span className="font-semibold text-green-600">Immediate</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Important Notice */}
        <div className="mt-12 bg-yellow-50 border border-yellow-200 rounded-2xl p-6">
          <div className="flex items-start space-x-4">
            <ExclamationTriangleIcon className="w-8 h-8 text-yellow-600 flex-shrink-0 mt-1" />
            <div>
              <h4 className="text-lg font-bold text-yellow-800 mb-2">Important Notice</h4>
              <p className="text-yellow-700">
                For life-threatening emergencies, call our emergency hotline immediately.
                Do not use the contact form for urgent medical situations. Our emergency
                medical team is trained to handle all types of medical crises and will
                provide immediate assistance or dispatch our mobile emergency unit to your location.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default EmergencyContact;
