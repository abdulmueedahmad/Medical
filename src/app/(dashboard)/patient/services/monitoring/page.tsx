'use client';
import WhatsAppContactLabel from '@/components/shared/WhatsAppContactLabel';
import {
  BellAlertIcon,
  ChartBarIcon,
  DevicePhoneMobileIcon,
  DocumentChartBarIcon,
  HeartIcon,
  ShieldCheckIcon,
  UserGroupIcon
} from '@heroicons/react/24/outline';
import { useState } from 'react';

const HealthMonitoringPage = () => {
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedPlanDetails, setSelectedPlanDetails] = useState<any>(null);

  const handleContactUs = () => {
    const phoneNumber = "+923356372826"; // WhatsApp phone number for contact
    const whatsappUrl = `https://wa.me/${phoneNumber.replace(/[^0-9]/g, '')}`;
    window.open(whatsappUrl, '_blank');
  };

  const handlePlanSelection = (planName: string) => {
    const plan = monitoringPlans.find(p => p.name === planName);
    setSelectedPlan(planName);
    setSelectedPlanDetails(plan);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setSelectedPlanDetails(null);
  };

  const handleProceedWithWhatsApp = () => {
    window.location.assign('/patient/book-appointment?service='+encodeURIComponent(selectedPlan||'Monitoring')+'#appointment-form');
    closeModal();
  };
  const monitoringServices = [
  {
    title: "Hearing and Ear Health Monitoring",
    description: "Regular assessment of hearing levels and ear health conditions",
    icon: HeartIcon,
    features: ["Audiometry tracking", "Ear infection follow-up", "Tinnitus monitoring", "Hearing aid performance checks"]
  },
  {
    title: "Chronic ENT Condition Management",
    description: "Ongoing care for sinusitis, allergies, throat infections, and voice disorders",
    icon: ChartBarIcon,
    features: ["Medication reminders", "Symptom tracking", "Progress evaluation", "Doctor consultations"]
  },
  {
    title: "Remote ENT Consultations",
    description: "Virtual consultations and follow-ups through secure online platforms",
    icon: DevicePhoneMobileIcon,
    features: ["Video consultations", "Prescription updates", "Report sharing", "Follow-up scheduling"]
  },
  {
    title: "ENT Health Analytics",
    description: "Detailed analysis of ENT-related health data and treatment outcomes",
    icon: DocumentChartBarIcon,
    features: ["Hearing trend reports", "Allergy pattern insights", "Voice health tracking", "Personalized treatment recommendations"]
  }
];

  const monitoringPlans = [
    {
      name: "Basic Monitoring",
      price: "PKR 2,000",
      // duration: "per month",
      features: [
        "Daily vital signs check",
        "Weekly health reports",
        "Basic medication reminders",
        "Emergency contact alerts",
        "Mobile app access"
      ],
      popular: false
    },
    {
      name: "Comprehensive Care",
      price: "PKR 3,000",
      // duration: "per month", 
      features: [
        "24/7 continuous monitoring",
        "Real-time health alerts",
        "Advanced analytics",
        "Monthly doctor consultations",
        "Family dashboard access",
        "Wearable device included"
      ],
      popular: true
    },
    {
      name: "Premium Health",
      price: "PKR 4,000",
      // duration: "per month",
      features: [
        "All Comprehensive features",
        "Dedicated health coordinator",
        "Weekly video consultations",
        "Advanced predictive analytics",
        "Priority emergency response",
        "Multiple device support"
      ],
      popular: false
    }
  ];

 const conditions = [
  "Chronic Sinusitis Management",
  "Hearing Loss and Tinnitus Care",
  "Allergy and Nasal Congestion Treatment",
  "Tonsillitis and Throat Infection Care",
  "Voice and Speech Disorder Therapy",
  "Ear Infection and Discharge Management",
  "Balance and Vertigo Monitoring",
  "Post-Surgery ENT Recovery"
];


  return (
    <div className="min-h-screen bg-white">
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-teal-50 to-cyan-100 py-20">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <div className="flex items-center space-x-3 mb-6">
                <div className="w-16 h-16 bg-teal-500 rounded-2xl flex items-center justify-center">
                  <ChartBarIcon className="w-8 h-8 text-white" />
                </div>
                <div>
                  <h1 className="text-4xl lg:text-5xl font-bold text-gray-900">
                    Health Monitoring
                  </h1>
                  <p className="text-xl text-teal-600 font-medium">
                    Stay Healthy with Continuous Care
                  </p>
                </div>
              </div>
              <p className="text-lg text-gray-600 mb-8 leading-relaxed">
                Advanced health monitoring solutions that track your vital signs, manage chronic conditions, 
                and provide real-time health insights. Stay connected with your healthcare team 24/7 through 
                our comprehensive monitoring platform.
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                {/* <button className="bg-teal-600 hover:bg-teal-700 text-white font-semibold py-4 px-8 rounded-xl transition-colors flex items-center justify-center">
                  <ChartBarIcon className="w-5 h-5 mr-2" />
                  Start Monitoring
                </button> */}
                {/* <button className="bg-white border-2 border-teal-600 text-teal-600 hover:bg-teal-50 font-semibold py-4 px-8 rounded-xl transition-colors flex items-center justify-center">
                  <DevicePhoneMobileIcon className="w-5 h-5 mr-2" />
                  View Demo
                </button> */}
              </div>
            </div>
            <div className="relative">
              <div className="bg-white rounded-3xl p-8 shadow-2xl">
                <div className="text-center mb-6">
                  <h3 className="text-2xl font-bold text-gray-900 mb-2">Monitoring Features</h3>
                  <p className="text-gray-600">Real-time health tracking capabilities</p>
                </div>
                <div className="grid grid-cols-2 gap-6">
                  <div className="text-center">
                    <div className="w-12 h-12 bg-teal-100 rounded-xl flex items-center justify-center mx-auto mb-3">
                      <HeartIcon className="w-6 h-6 text-teal-600" />
                    </div>
                    <p className="font-semibold text-gray-900">Vital Signs</p>
                    <p className="text-2xl font-bold text-teal-600">24/7</p>
                  </div>
                  <div className="text-center">
                    <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center mx-auto mb-3">
                      <BellAlertIcon className="w-6 h-6 text-blue-600" />
                    </div>
                    <p className="font-semibold text-gray-900">Alerts</p>
                    <p className="text-2xl font-bold text-blue-600">Instant</p>
                  </div>
                  <div className="text-center col-span-2">
                    <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center mx-auto mb-3">
                      <UserGroupIcon className="w-6 h-6 text-green-600" />
                    </div>
                    <p className="font-semibold text-gray-900">Care Team</p>
                    <p className="text-xl font-bold text-green-600">Always Connected</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Monitoring Services */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              Comprehensive Health Monitoring Services
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Advanced monitoring solutions designed to keep you healthy and provide peace of mind for you and your family.
            </p>
          </div>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {monitoringServices.map((service, index) => (
              <div key={index} className="bg-white rounded-2xl p-8 shadow-lg hover:shadow-xl transition-shadow">
                <div className="flex items-center space-x-4 mb-6">
                  <div className="w-14 h-14 bg-teal-100 rounded-xl flex items-center justify-center">
                    <service.icon className="w-7 h-7 text-teal-600" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-gray-900">{service.title}</h3>
                  </div>
                </div>
                <p className="text-gray-600 mb-6">{service.description}</p>
                <div className="space-y-3">
                  {service.features.map((feature, fIndex) => (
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

      {/* Monitoring Plans */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              Choose Your Monitoring Plan
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Flexible monitoring plans designed to meet your specific health needs and budget.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {monitoringPlans.map((plan, index) => (
              <div key={index} className={`rounded-2xl p-8 shadow-lg hover:shadow-xl transition-all duration-300 relative cursor-pointer ${
                selectedPlan === plan.name 
                  ? 'bg-gradient-to-br from-teal-100 to-cyan-200 border-2 border-teal-600 transform scale-105' 
                  : selectedPlan && selectedPlan !== plan.name
                    ? 'bg-white border-2 border-transparent hover:border-teal-200'
                    : plan.popular 
                      ? 'bg-gradient-to-br from-teal-50 to-cyan-100 border-2 border-teal-500' 
                      : 'bg-white border-2 border-transparent hover:border-teal-200'
              }`}>
                {plan.popular && (
                  <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                    <span className="bg-teal-500 text-white px-4 py-2 rounded-full text-sm font-medium">
                      Most Popular
                    </span>
                  </div>
                )}
                <div className="text-center mb-8">
                  <h3 className="text-2xl font-bold text-gray-900 mb-2">{plan.name}</h3>
                  <div className="flex items-baseline justify-center">
                    <span className="text-4xl font-bold text-teal-600">{plan.price}</span>
                    {/* <span className="text-gray-600 ml-2">/{plan.duration}</span> */}
                  </div>
                </div>
                <div className="space-y-4 mb-8">
                  {plan.features.map((feature, fIndex) => (
                    <div key={fIndex} className="flex items-center space-x-3">
                      <ShieldCheckIcon className="w-5 h-5 text-green-500 flex-shrink-0" />
                      <span className="text-gray-700">{feature}</span>
                    </div>
                  ))}
                </div>
                <button 
                  onClick={() => handlePlanSelection(plan.name)}
                  className={`w-full py-4 px-6 rounded-xl font-semibold transition-all duration-300 ${
                    selectedPlan === plan.name
                      ? 'bg-teal-700 text-white shadow-lg transform scale-105'
                      : selectedPlan && selectedPlan !== plan.name
                        ? 'bg-gray-100 hover:bg-teal-600 hover:text-white text-gray-900 hover:shadow-lg hover:transform hover:scale-105'
                        : plan.popular 
                          ? 'bg-teal-600 hover:bg-teal-700 text-white hover:shadow-lg hover:transform hover:scale-105' 
                          : 'bg-gray-100 hover:bg-teal-600 hover:text-white text-gray-900 hover:shadow-lg hover:transform hover:scale-105'
                  }`}
                >
                  {selectedPlan === plan.name ? '✓ Selected' : `Proceed with ${plan.name}`}
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Conditions We Monitor */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              Conditions We Monitor
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Specialized monitoring programs for various health conditions and chronic diseases.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {conditions.map((condition, index) => (
              <div key={index} className="bg-white rounded-xl p-6 shadow-lg hover:shadow-xl transition-shadow text-center">
                <div className="w-12 h-12 bg-teal-100 rounded-xl flex items-center justify-center mx-auto mb-4">
                  <HeartIcon className="w-6 h-6 text-teal-600" />
                </div>
                <span className="font-medium text-gray-900">{condition}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-r from-teal-600 to-cyan-600">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <h2 className="text-4xl font-bold text-white mb-6">
            Start Your Health Monitoring Journey
          </h2>
          <p className="text-xl text-teal-100 mb-8">
            Take control of your health with our advanced monitoring solutions. Get started today and experience peace of mind.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            {/* <button className="bg-white text-teal-600 font-semibold py-4 px-8 rounded-xl hover:bg-gray-100 transition-colors">
              Start Free Trial
            </button> */}
            <button 
              onClick={handleContactUs}
              className="bg-transparent border-2 border-white text-white font-semibold py-4 px-8 rounded-xl hover:bg-white hover:text-teal-600 transition-colors"
            >
              <WhatsAppContactLabel />
            </button>
          </div>
        </div>
      </section>

      {/* Beautiful Modal */}
      {isModalOpen && selectedPlanDetails && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backdropFilter: 'blur(8px)' }}
        >
          {/* Backdrop */}
          <div 
            className="absolute inset-0 bg-transparent"
            onClick={closeModal}
          ></div>
          
          {/* Modal Content */}
          <div className="relative bg-white rounded-3xl shadow-2xl max-w-md w-full mx-4 transform transition-all duration-300 scale-100">
            {/* Close Button */}
            <button
              onClick={closeModal}
              className="absolute top-4 right-4 w-8 h-8 bg-gray-100 hover:bg-gray-200 rounded-full flex items-center justify-center transition-colors z-10"
            >
              <svg className="w-4 h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>

            {/* Header */}
            <div className="bg-gradient-to-r from-teal-500 to-cyan-500 rounded-t-3xl p-6 text-center">
              <div className="w-16 h-16 bg-white bg-opacity-20 rounded-full flex items-center justify-center mx-auto mb-4">
                <ShieldCheckIcon className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-2xl font-bold text-white mb-2">Plan Selected!</h3>
              <p className="text-teal-100">You've chosen the perfect monitoring plan</p>
            </div>

            {/* Content */}
            <div className="p-6">
              <div className="text-center mb-6">
                <h4 className="text-xl font-bold text-gray-900 mb-2">{selectedPlanDetails.name}</h4>
                <div className="flex items-baseline justify-center mb-4">
                  <span className="text-3xl font-bold text-teal-600">{selectedPlanDetails.price}</span>
                </div>
              </div>

              {/* Features Preview */}
              <div className="mb-6">
                <p className="text-sm font-medium text-gray-700 mb-3">What's included:</p>
                <div className="space-y-2">
                  {selectedPlanDetails.features.slice(0, 3).map((feature: string, index: number) => (
                    <div key={index} className="flex items-center space-x-2">
                      <div className="w-2 h-2 bg-teal-500 rounded-full"></div>
                      <span className="text-sm text-gray-600">{feature}</span>
                    </div>
                  ))}
                  {selectedPlanDetails.features.length > 3 && (
                    <div className="flex items-center space-x-2">
                      <div className="w-2 h-2 bg-teal-500 rounded-full"></div>
                      <span className="text-sm text-gray-600">+ {selectedPlanDetails.features.length - 3} more features</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="space-y-3">
                <button
                  onClick={handleProceedWithWhatsApp}
                  className="w-full bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-600 hover:to-cyan-600 text-white font-semibold py-4 px-6 rounded-xl transition-all duration-300 transform hover:scale-105 shadow-lg"
                >
                  Continue via WhatsApp
                </button>
                <button
                  onClick={closeModal}
                  className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium py-3 px-6 rounded-xl transition-colors"
                >
                  Choose Different Plan
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default HealthMonitoringPage;
