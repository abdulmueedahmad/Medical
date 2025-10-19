"use client";
import {
  CalendarDaysIcon,
  ClockIcon
} from '@heroicons/react/24/outline';
import { useState } from 'react';

const BookingHero = () => {
  const [selectedBookingType, setSelectedBookingType] = useState<string | null>(null);

  const handleContactUs = () => {
    const phoneNumber = "+923356372826"; // WhatsApp phone number
    const whatsappUrl = `https://wa.me/${phoneNumber.replace(/[^0-9]/g, '')}`;
    window.open(whatsappUrl, '_blank');
  };

  const handleBookingSelection = (bookingType: string) => {
    setSelectedBookingType(bookingType);
  };

  const handleContinueBooking = () => {
    if (!selectedBookingType) {
      alert('Please select a booking type first.');
      return;
    }

    let phoneNumber = "";
    let message = "";

    if (selectedBookingType === "Clinic Visit") {
      phoneNumber = "+923072027492";
      message = "I would like to book a clinic visit appointment.";
    } else if (selectedBookingType === "Video Call") {
      phoneNumber = "+923356372826";
      message = "I would like to book a video call appointment.";
    }

    const whatsappUrl = `https://wa.me/${phoneNumber.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(message)}`;
    window.open(whatsappUrl, '_blank');
  };
  const quickStats = [
    {
      icon: CalendarDaysIcon,
      title: "Same Day",
      subtitle: "Appointments",
      color: "blue"
    },
    {
      icon: ClockIcon,
      title: "Mon to Sat:\n4 PM to 8 PM",
      subtitle: "Availability",
      color: "green"
    },
    // {
    //   icon: CheckCircleIcon,
    //   title: "100+",
    //   subtitle: "Qualified Doctors",
    //   color: "purple"
    // }
  ];

  return (
    <section className="relative bg-gradient-to-br from-blue-50 via-white to-cyan-50 py-20 overflow-hidden">
      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-5">
        <div className="absolute top-10 left-10 w-32 h-32 bg-blue-500 rounded-full blur-3xl"></div>
        <div className="absolute bottom-10 right-10 w-40 h-40 bg-cyan-500 rounded-full blur-3xl"></div>
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          
          {/* Left Content */}
          <div>
            <div className="flex items-center space-x-3 mb-6">
              <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center">
                <CalendarDaysIcon className="w-8 h-8 text-white" />
              </div>
              <div>
                <h1 className="text-4xl lg:text-5xl font-bold text-gray-900">
                  Book Your
                </h1>
                <p className="text-4xl lg:text-5xl font-bold text-blue-600">
                  Appointment
                </p>
              </div>
            </div>
            
            <p className="text-lg text-gray-600 mb-8 leading-relaxed max-w-lg">
              Schedule your healthcare appointment with our qualified professionals. 
              Choose from home visits, video consultations, or clinic appointments 
              at your convenience.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 mb-12">
              <button 
                onClick={handleContactUs}
                className="bg-white hover:bg-gray-50 text-blue-600 font-semibold py-4 px-8 rounded-xl border-2 border-blue-200 transition-colors"
              >
                Contact Us
              </button>
              {/* <button className="bg-white border-2 border-blue-600 text-blue-600 hover:bg-blue-50 font-semibold py-4 px-8 rounded-xl transition-colors flex items-center justify-center">
                <PhoneIcon className="w-5 h-5 mr-2" />
                Call: 0335 6372826
              </button> */}
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-3 gap-6">
              {quickStats.map((stat, index) => (
                <div key={index} className="text-center">
                  <div className={`w-12 h-12 bg-${stat.color}-100 rounded-xl flex items-center justify-center mx-auto mb-2`}>
                    <stat.icon className={`w-6 h-6 text-${stat.color}-600`} />
                  </div>
                  <p className="font-bold text-gray-900 text-lg">{stat.title}</p>
                  <p className="text-sm text-gray-600">{stat.subtitle}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Right Content - Appointment Preview Card */}
          <div className="relative">
            <div className="bg-white rounded-3xl p-8 shadow-2xl border border-gray-100">
              <div className="text-center mb-6">
                <h3 className="text-2xl font-bold text-gray-900 mb-2">Quick Booking</h3>
                <p className="text-gray-600">Select your preferred appointment type</p>
              </div>

              <div className="space-y-4">
                {/* Service Options */}
                <div className="grid grid-cols-1 gap-3">
                  <div 
                    onClick={() => handleBookingSelection("Clinic Visit")}
                    className={`p-4 border-2 rounded-xl cursor-pointer transition-all duration-300 ${
                      selectedBookingType === "Clinic Visit" 
                        ? 'border-blue-500 bg-blue-100 transform scale-105 shadow-lg' 
                        : 'border-blue-200 bg-blue-50 hover:border-blue-400'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
                          <CalendarDaysIcon className="w-5 h-5 text-white" />
                        </div>
                        <div>
                          <p className="font-semibold text-gray-900">Clinic Visit</p>
                          <p className="text-sm text-gray-600">Starting from PKR 2,000</p>
                        </div>
                      </div>
                      {selectedBookingType === "Clinic Visit" && (
                        <div className="w-6 h-6 bg-blue-600 rounded-full flex items-center justify-center">
                          <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                          </svg>
                        </div>
                      )}
                    </div>
                  </div>

                  <div 
                    onClick={() => handleBookingSelection("Video Call")}
                    className={`p-4 border-2 rounded-xl cursor-pointer transition-all duration-300 ${
                      selectedBookingType === "Video Call" 
                        ? 'border-green-500 bg-green-100 transform scale-105 shadow-lg' 
                        : 'border-gray-200 hover:border-green-400'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-green-600 rounded-lg flex items-center justify-center">
                          <ClockIcon className="w-5 h-5 text-white" />
                        </div>
                        <div>
                          <p className="font-semibold text-gray-900">Video Call</p>
                          <p className="text-sm text-gray-600">Starting from PKR 2,000</p>
                        </div>
                      </div>
                      {selectedBookingType === "Video Call" && (
                        <div className="w-6 h-6 bg-green-600 rounded-full flex items-center justify-center">
                          <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                          </svg>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* <div className="p-4 border-2 border-gray-200 rounded-xl hover:border-blue-400 transition-colors cursor-pointer">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-purple-600 rounded-lg flex items-center justify-center">
                        <CheckCircleIcon className="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900">Emergency Care</p>
                        <p className="text-sm text-gray-600">Available 24/7</p>
                      </div>
                    </div>
                  </div> */}
                </div>

                <button 
                  onClick={handleContinueBooking}
                  className={`w-full font-semibold py-3 px-6 rounded-xl transition-all duration-300 ${
                    selectedBookingType 
                      ? 'bg-blue-600 hover:bg-blue-700 text-white transform hover:scale-105 shadow-lg' 
                      : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                  }`}
                  disabled={!selectedBookingType}
                >
                  {selectedBookingType ? `Continue with ${selectedBookingType}` : 'Select an option to continue'}
                </button>
              </div>
            </div>

            {/* Decorative Elements */}
            <div className="absolute -top-4 -right-4 w-24 h-24 bg-blue-100 rounded-full opacity-60 blur-xl"></div>
            <div className="absolute -bottom-6 -left-6 w-32 h-32 bg-cyan-100 rounded-full opacity-40 blur-xl"></div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default BookingHero;
