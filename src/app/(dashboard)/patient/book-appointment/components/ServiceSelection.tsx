"use client";
import {
  BuildingOfficeIcon,
  CheckCircleIcon,
  ClockIcon,
  CurrencyDollarIcon,
  HomeIcon,
  VideoCameraIcon
} from '@heroicons/react/24/outline';
import { useState } from 'react';

const ServiceSelection = () => {
  const [selectedService, setSelectedService] = useState('home-visit');

  const services = [
    {
      id: 'home-visit',
      title: 'Hearing Aid & Device Fitting',
      description: 'Expert care for hearing improvement and maintenance',
      icon: HomeIcon,
      price: 'PKR 2,000',
      duration: '45-60 min',
      features: [
        'Detailed hearing assessment',
        'Customized device selection',
        'Fitting and adjustment',
        'Follow-up care',
        'Personalized care plan'
      ],
      availability: 'Available 6 days a week',
      color: 'blue'
    },
    {
      id: 'video-consultation',
      title: 'Video Consultation',
      description: 'Secure online consultation with doctors',
      icon: VideoCameraIcon,
      price: 'PKR 2,000',
      duration: '15-30 min',
      features: [
        'HD video call with certified doctors',
        'Secure and encrypted connection',
        'Digital prescription provided',
        'Medical records access',
        'Follow-up consultation included'
      ],
      availability: 'Available 24/7',
      color: 'green'
    },
    {
      id: 'clinic-visit',
      title: 'Clinic Appointment',
      description: 'Visit our modern healthcare facility',
      icon: BuildingOfficeIcon,
      price: 'PKR 2,000',
      duration: '30-45 min',
      features: [
        'State-of-the-art medical equipment',
        'Comprehensive health screening',
        'Laboratory tests available on-site',
        'Specialist consultations',
        'Immediate treatment if required'
      ],
      availability: 'Mon-Sat: 4 PM - 8 PM',
      color: 'purple'
    }
  ];

  const handleContinueWithService = () => {
    const selectedServiceData = services.find(service => service.id === selectedService);
    
    if (!selectedServiceData) {
      alert('Please select a service first.');
      return;
    }

    // Construct WhatsApp message with service details
    const message = `
🏥 *Service Booking Request*

📋 *Selected Service:* ${selectedServiceData.title}
📝 *Description:* ${selectedServiceData.description}
💰 *Price:* ${selectedServiceData.price}
⏰ *Duration:* ${selectedServiceData.duration}
📅 *Availability:* ${selectedServiceData.availability}

✅ *What's Included:*
${selectedServiceData.features.map(feature => `• ${feature}`).join('\n')}

I would like to book this service. Please confirm availability and next steps.

Sent from the appointment booking form 🩺
`;

    // WhatsApp number and URL
    const phoneNumber = "923072027492";
    const encodedMessage = encodeURIComponent(message);
    const whatsappUrl = `https://wa.me/${phoneNumber}?text=${encodedMessage}`;

    // Open WhatsApp
    window.open(whatsappUrl, '_blank');
  };

  return (
    <section className="py-20 bg-gray-50">
      <div className="max-w-7xl mx-auto px-6">
        <div className="text-center mb-16">
          <h2 className="text-4xl font-bold text-gray-900 mb-4">
            Choose Your Appointment Type
          </h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Select the type of healthcare service that best fits your needs and schedule.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {services.map((service) => (
            <div
              key={service.id}
              className={`relative bg-white rounded-2xl p-8 shadow-lg hover:shadow-xl transition-all duration-300 cursor-pointer border-2 ${
                selectedService === service.id
                  ? `border-${service.color}-500 ring-4 ring-${service.color}-100`
                  : 'border-gray-200 hover:border-gray-300'
              }`}
              onClick={() => setSelectedService(service.id)}
            >
              {/* Selection Indicator */}
              {selectedService === service.id && (
                <div className={`absolute -top-3 -right-3 w-8 h-8 bg-${service.color}-500 rounded-full flex items-center justify-center`}>
                  <CheckCircleIcon className="w-5 h-5 text-white" />
                </div>
              )}

              {/* Service Header */}
              <div className="flex items-center space-x-4 mb-6">
                <div className={`w-16 h-16 bg-${service.color}-100 rounded-2xl flex items-center justify-center`}>
                  <service.icon className={`w-8 h-8 text-${service.color}-600`} />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-gray-900">{service.title}</h3>
                  <p className="text-gray-600">{service.description}</p>
                </div>
              </div>

              {/* Pricing and Duration */}
              <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="text-center p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center justify-center mb-2">
                    <CurrencyDollarIcon className="w-5 h-5 text-gray-600 mr-1" />
                    <span className="text-sm font-medium text-gray-600">Starting from</span>
                  </div>
                  <p className={`text-lg font-bold text-${service.color}-600`}>{service.price}</p>
                </div>
                <div className="text-center p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center justify-center mb-2">
                    <ClockIcon className="w-5 h-5 text-gray-600 mr-1" />
                    <span className="text-sm font-medium text-gray-600">Duration</span>
                  </div>
                  <p className="text-lg font-bold text-gray-900">{service.duration}</p>
                </div>
              </div>

              {/* Features */}
              <div className="mb-6">
                <h4 className="font-semibold text-gray-900 mb-3">What's Included:</h4>
                <div className="space-y-2">
                  {service.features.map((feature, index) => (
                    <div key={index} className="flex items-start space-x-2">
                      <CheckCircleIcon className={`w-4 h-4 text-${service.color}-500 flex-shrink-0 mt-0.5`} />
                      <span className="text-sm text-gray-700">{feature}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Availability */}
              <div className={`p-3 bg-${service.color}-50 rounded-lg text-center`}>
                <p className={`text-sm font-medium text-${service.color}-700`}>
                  {service.availability}
                </p>
              </div>

              {/* Select Button */}
              <button
                className={`w-full mt-6 py-3 px-6 rounded-xl font-semibold transition-colors ${
                  selectedService === service.id
                    ? `bg-${service.color}-600 text-white`
                    : `bg-gray-100 text-gray-700 hover:bg-${service.color}-100 hover:text-${service.color}-700`
                }`}
              >
                {selectedService === service.id ? 'Selected' : 'Select This Service'}
              </button>
            </div>
          ))}
        </div>

        {/* Continue Button */}
        <div className="text-center mt-12">
          <button 
            onClick={handleContinueWithService}
            className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-4 px-12 rounded-xl transition-all duration-300 transform hover:scale-105 shadow-lg hover:shadow-xl"
          >
            Continue with Selected Service
          </button>
        </div>
      </div>
    </section>
  );
};

export default ServiceSelection;
