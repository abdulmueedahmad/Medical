'use client';
import WhatsAppContactLabel from '@/components/shared/WhatsAppContactLabel';
import Image from 'next/image';
import { useRouter } from 'next/navigation';

const AboutHero = () => {
  const router = useRouter();

  const handleContactUs = () => {
    const phoneNumber = "+923356372826"; // WhatsApp phone number
    const whatsappUrl = `https://wa.me/${phoneNumber.replace(/[^0-9]/g, '')}`;
    window.open(whatsappUrl, '_blank');
  };

  const handleOurServices = () => {
    router.push('/#services');
  };

  return (
    <section className="relative min-h-0 lg:min-h-[700px] bg-gradient-to-br from-blue-50 via-white to-green-50 overflow-hidden">
      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-5">
        <div className="absolute top-20 left-20 w-32 h-32 bg-blue-500 rounded-full blur-3xl"></div>
        <div className="absolute bottom-20 right-20 w-40 h-40 bg-green-500 rounded-full blur-3xl"></div>
        <div className="absolute top-1/2 left-1/3 w-24 h-24 bg-purple-500 rounded-full blur-2xl"></div>
      </div>

      <div className="relative z-10 container mx-auto px-6 py-20 max-w-7xl">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          
          {/* Left Content */}
          <div className="space-y-8">
            <div className="space-y-4">
              <span className="inline-block px-4 py-2 bg-blue-100 text-blue-700 rounded-full text-sm font-semibold">
                About Health at Clinic
              </span>
              <h1 className="text-4xl lg:text-6xl font-bold text-gray-900 leading-tight">
                Bringing Quality 
                <span className="text-blue-600"> Healthcare</span> to Your 
                <span className="text-green-600"> City</span>
              </h1>
            </div>
            
            <p className="text-xl text-gray-600 leading-relaxed max-w-2xl">
              For over a decade, we’ve been committed to transforming healthcare in Multan. Our mission is simple: to provide exceptional medical care in a trusted and comfortable clinical setting, ensuring every patient receives personalized attention and quality treatment.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4">
              <button 
                onClick={handleOurServices}
                className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-4 px-8 rounded-xl transition-colors shadow-lg"
              >
                Our Services
              </button>
              <button 
                onClick={handleContactUs}
                className="bg-white hover:bg-gray-50 text-blue-600 font-semibold py-4 px-8 rounded-xl border-2 border-blue-200 transition-colors"
              >
                <WhatsAppContactLabel />
              </button>
            </div>
            
            {/* Quick Stats */}
            <div className="grid grid-cols-2 gap-3 sm:gap-6 pt-8 border-t border-gray-200">
              <div className="text-center">
                <div className="text-3xl font-bold text-blue-600">16</div>
                <div className="text-sm text-gray-600">Years Experience</div><div className="text-xs text-gray-500">Clinic-reported</div>
              </div>
              <div className="text-center">
                <div className="text-3xl font-bold text-green-600">500,000+</div>
                <div className="text-sm text-gray-600">Patients Served</div><div className="text-xs text-gray-500">Clinic-reported</div>
              </div>
              {/* <div className="text-center">
                <div className="text-3xl font-bold text-purple-600">24/7</div>
                <div className="text-sm text-gray-600">Available Care</div>
              </div> */}
            </div>
          </div>
          
          {/* Right Image */}
          <div className="relative">
            <div className="relative z-10">
              {/* Main Image Container */}
              <div className="relative overflow-hidden rounded-3xl shadow-2xl bg-white p-2">
                <div className="relative h-[300px] sm:h-[420px] lg:h-[500px] rounded-2xl overflow-hidden">
                  <Image
                    src="/assets/doctor.jpg"
                    alt="Professional healthcare team providing medical services"
                    fill
                    className="object-cover object-center"
                    priority
                  />
                  {/* Overlay for better text contrast */}
                  <div className="absolute inset-0 bg-gradient-to-t from-blue-900/20 to-transparent"></div>
                </div>
              </div>
              
              {/* Floating Cards */}
              <div className="absolute -top-6 -left-6 bg-white rounded-2xl shadow-xl p-4 border border-gray-100">
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
                    <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <div>
                    <div className="font-semibold text-gray-900">Certified Care</div>
                    <div className="text-sm text-gray-600">Licensed Professionals</div>
                  </div>
                </div>
              </div>
              
              <div className="absolute -bottom-6 -right-6 bg-white rounded-2xl shadow-xl p-4 border border-gray-100">
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                    <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <div>
                    <div className="font-semibold text-gray-900">Quick Response</div>
                    <div className="text-sm text-gray-600">Same Day Service</div>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Background Decorations */}
            <div className="absolute -top-8 -right-8 w-32 h-32 bg-blue-200 rounded-full opacity-20 blur-2xl"></div>
            <div className="absolute -bottom-8 -left-8 w-28 h-28 bg-green-200 rounded-full opacity-20 blur-2xl"></div>
          </div>
          
        </div>
      </div>
    </section>
  );
};

export default AboutHero;
