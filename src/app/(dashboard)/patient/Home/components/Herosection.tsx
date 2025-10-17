'use client';
import { PhoneIcon as Phone } from '@heroicons/react/24/outline';

const HeroSection = () => {
  const doctorImageUrl = "/assets/doctor.jpg";

  const handleContactUs = () => {
    const phoneNumber = "+923356372826"; // WhatsApp phone number
    const whatsappUrl = `https://wa.me/${phoneNumber.replace(/[^0-9]/g, '')}`;
    window.open(whatsappUrl, '_blank');
  }; 

  return (
    <section className="relative h-[650px] bg-gradient-to-br from-blue-50 to-white overflow-hidden">
      
      {/* Content Container */}
      <div className="relative z-10 container mx-auto px-6 max-w-7xl h-full">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 h-full items-center">
          
          {/* Left Content */}
          <div className="flex flex-col justify-center">
            <h1 className="text-5xl lg:text-6xl font-extrabold text-gray-900 leading-tight mb-6">
              Ensuring Top Quality Home Care Services in Multan
            </h1>
            <p className="text-lg text-gray-600 mb-8 max-w-md leading-relaxed">
              Our compassionate and professional staff is here to take care of your loved ones
            </p>
            <button 
              onClick={handleContactUs}
              className="flex items-center bg-blue-800 text-white font-semibold py-3 px-8 rounded-xl shadow-lg hover:bg-blue-900 transition duration-300 w-fit"
            >
              <Phone className="w-5 h-5 mr-3"/>
              Contact Us
            </button>
          </div>
          
          {/* Right Image */}
          <div className="flex items-center justify-center lg:justify-end">
            <div className="relative w-full max-w-lg">
              <div className="relative overflow-hidden rounded-2xl shadow-2xl">
                <img
                  src={doctorImageUrl}
                  alt="Professional healthcare doctor"
                  className="w-full h-auto object-cover object-center"
                />
                {/* Subtle overlay for better integration */}
                <div className="absolute inset-0 bg-gradient-to-t from-blue-900/10 to-transparent"></div>
              </div>
              
              {/* Decorative elements */}
              <div className="absolute -top-4 -right-4 w-24 h-24 bg-blue-100 rounded-full opacity-60 blur-xl"></div>
              <div className="absolute -bottom-6 -left-6 w-32 h-32 bg-green-100 rounded-full opacity-40 blur-xl"></div>
            </div>
          </div>
          
        </div>
      </div>
    </section>
  );
};

export default HeroSection;