'use client';
import {
  ChatBubbleLeftRightIcon,
  ClockIcon,
  DocumentTextIcon,
  PhoneIcon,
  ShieldCheckIcon,
  VideoCameraIcon
} from '@heroicons/react/24/outline';
import { surgeries } from '@/lib/clinic-surgeries.mjs';

const MedicalConsultationPage = () => {
  const handleBookConsultation = () => {
    window.location.assign('/patient/book-appointment#appointment-form');
  };
  const consultationTypes = [
    {
      title: "HD Video Consultations",
      description: "Face-to-face consultations via secure video calls",
      icon: VideoCameraIcon,
      features: ["High-definition video quality", "Screen sharing capability", "Secure encrypted connection", "Recording available upon request"]
    },
    {
      title: "Phone Consultations",
      description: "Traditional voice consultations for routine follow-ups",
      icon: PhoneIcon,
      features: ["Available Mon-Sat, 4 PM - 8 PM", "No internet required", "Quick and convenient", "Immediate medical advice"]
    },
    {
      title: "Digital Health Records",
      description: "Access and manage your health records digitally",
      icon: DocumentTextIcon,
      features: ["Secure cloud storage", "Easy access anytime", "Share with specialists", "Track health progress"]
    }
  ];

  const specialties = surgeries;

  const processSteps = [
    {
      step: "1",
      title: "Book Appointment",
      description: "Schedule your consultation at your preferred time"
    },
    {
      step: "2", 
      title: "Receive Link",
      description: "Get secure video call link via SMS/Email"
    },
    {
      step: "3",
      title: "Join Consultation",
      description: "Connect with your doctor at scheduled time"
    },
    {
      step: "4",
      title: "Get Prescription",
      description: "Receive digital prescription and follow-up plan"
    }
  ];

  return (
    <div className="min-h-screen bg-white">
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-blue-50 to-cyan-100 py-20">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <div className="flex items-center space-x-3 mb-6">
                <div className="w-16 h-16 bg-blue-500 rounded-2xl flex items-center justify-center">
                  <VideoCameraIcon className="w-8 h-8 text-white" />
                </div>
                <div>
                  <h1 className="text-4xl lg:text-5xl font-bold text-gray-900">
                    Medical Consultation
                  </h1>
                  <p className="text-xl text-blue-600 font-medium">
                    Online Video & Phone Consultations
                  </p>
                </div>
              </div>
              <p className="text-lg text-gray-600 mb-8 leading-relaxed">
                Connect with our qualified healthcare professionals for your comfort. 
                Get expert medical advice through secure video calls and phone consultations available Mon-Sat, 4 PM - 8 PM.
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                <button 
                  onClick={handleBookConsultation}
                  className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-4 px-8 rounded-xl transition-colors flex items-center justify-center"
                >
                  <VideoCameraIcon className="w-5 h-5 mr-2" />
                  Book Video Consultation
                </button>
                {/* <button className="bg-white border-2 border-blue-600 text-blue-600 hover:bg-blue-50 font-semibold py-4 px-8 rounded-xl transition-colors flex items-center justify-center">
                  <PhoneIcon className="w-5 h-5 mr-2" />
                  Contact Us: 0335 6372826
                </button> */}
              </div>
            </div>
            <div className="relative">
              <div className="bg-white rounded-3xl p-8 shadow-2xl">
                <div className="grid grid-cols-2 gap-6">
                  <div className="text-center">
                    <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center mx-auto mb-3">
                      <DocumentTextIcon className="w-6 h-6 text-blue-600" />
                    </div>
                    <p className="font-semibold text-gray-900">Starting from</p>
                    <p className="text-2xl font-bold text-blue-600">PKR 2,000</p>
                  </div>
                  <div className="text-center">
                    <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center mx-auto mb-3">
                      <ClockIcon className="w-6 h-6 text-green-600" />
                    </div>
                    <p className="font-semibold text-gray-900">Duration</p>
                    <p className="text-2xl font-bold text-green-600">15-45 min</p>
                  </div>
                  <div className="text-center col-span-2">
                    <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center mx-auto mb-3">
                      <ChatBubbleLeftRightIcon className="w-6 h-6 text-purple-600" />
                    </div>
                    <p className="font-semibold text-gray-900">Available</p>
                    <p className="text-xl font-bold text-purple-600">Mon-Sat, 4 PM - 8 PM</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Consultation Types */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              Choose Your Consultation Method
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              We offer multiple ways to connect with our healthcare professionals based on your preference and needs.
            </p>
          </div>
          
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {consultationTypes.map((type, index) => (
              <div key={index} className="bg-white rounded-2xl p-8 shadow-lg hover:shadow-xl transition-shadow">
                <div className="flex items-center space-x-4 mb-6">
                  <div className="w-14 h-14 bg-blue-100 rounded-xl flex items-center justify-center">
                    <type.icon className="w-7 h-7 text-blue-600" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-gray-900">{type.title}</h3>
                  </div>
                </div>
                <p className="text-gray-600 mb-6">{type.description}</p>
                <div className="space-y-3">
                  {type.features.map((feature, fIndex) => (
                    <div key={fIndex} className="flex items-center space-x-2">
                      <ShieldCheckIcon className="w-5 h-5 text-green-500 flex-shrink-0" />
                      <span className="text-gray-700">{feature}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Available Specialties */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              Medical Specialties Available
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Consult with specialists across various medical fields through our telemedicine platform.
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            {specialties.map((specialty) => (
              <div key={specialty.id} className="bg-gradient-to-br from-blue-50 to-indigo-100 rounded-xl p-4 text-center hover:shadow-lg transition-shadow">
                <span className="font-medium text-gray-900">{specialty.name}</span>
                {specialty.id === "mastoid-exploration" && (
                  <div className="mt-2 text-sm text-gray-700">
                    <span className="block">Estimated procedure cost</span>
                    <span className="block font-semibold">PKR {specialty.minPrice.toLocaleString("en-PK")} – {specialty.maxPrice.toLocaleString("en-PK")}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              How Online Consultation Works
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Simple 4-step process to connect with healthcare professionals from anywhere.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {processSteps.map((process, index) => (
              <div key={index} className="text-center">
                <div className="w-16 h-16 bg-blue-600 text-white rounded-full flex items-center justify-center text-2xl font-bold mx-auto mb-4">
                  {process.step}
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-3">{process.title}</h3>
                <p className="text-gray-600">{process.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-r from-blue-600 to-cyan-600">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <h2 className="text-4xl font-bold text-white mb-6">
            Ready for Your Online Consultation?
          </h2>
          <p className="text-xl text-blue-100 mb-8">
            Book your appointment now and connect with qualified healthcare professionals instantly.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button 
              onClick={handleBookConsultation}
              className="bg-white text-blue-600 font-semibold py-4 px-8 rounded-xl hover:bg-gray-100 transition-colors"
            >
              Book Video Consultation
            </button>
            {/* <button 
              onClick={handleBookConsultation}
              className="bg-transparent border-2 border-white text-white font-semibold py-4 px-8 rounded-xl hover:bg-white hover:text-blue-600 transition-colors"
            >
              Call Now: 0335 6372826 */}
            {/* </button> */}
          </div>
        </div>
      </section>
    </div>
  );
};

export default MedicalConsultationPage;
