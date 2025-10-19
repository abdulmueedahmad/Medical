'use client';
import {
  BuildingOfficeIcon,
  CalendarIcon,
  CheckCircleIcon,
  ClockIcon,
  HeartIcon,
  UserGroupIcon
} from '@heroicons/react/24/outline';

const ComprehensiveClinicalCarePage = () => {
  const handleScheduleVisit = () => {
    const phoneNumber = "+923072027492"; // WhatsApp phone number for scheduling
    const whatsappUrl = `https://wa.me/${phoneNumber.replace(/[^0-9]/g, '')}`;
    window.open(whatsappUrl, '_blank');
  };

  const handleContactUs = () => {
    const phoneNumber = "+923356372826"; // WhatsApp phone number for general contact
    const whatsappUrl = `https://wa.me/${phoneNumber.replace(/[^0-9]/g, '')}`;
    window.open(whatsappUrl, '_blank');
  };
  const features = [
    "Comprehensive Medical Consultations",
    "Advanced Diagnostic Services", 
    "Specialized ENT Treatments",
    "Post-operative Follow-up Care",
    "Chronic Disease Management",
    "Preventive Health Screenings",
    "Video Consultations",
    "Medical Care"
  ];

  const clinicalServices = [
    {
      title: "Expert Medical Consultations",
      description: "Comprehensive evaluations by experienced physicians",
      qualifications: ["Board-Certified Doctors", "Specialized Training", "15+ Years Experience"]
    },
    {
      title: "Advanced Diagnostic Services",
      description: "State-of-the-art testing and imaging facilities",
      qualifications: ["Modern Equipment", "Certified Technicians", "Accurate Results"]
    },
    {
      title: "Specialized Treatment Plans",
      description: "Personalized care tailored to individual needs",
      qualifications: ["Evidence-Based Medicine", "Patient-Centered Approach", "Continuous Monitoring"]
    }
  ];

  return (
    <div className="min-h-screen bg-white">
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-green-50 to-emerald-100 py-20">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <div className="flex items-center space-x-3 mb-6">
                <div className="w-16 h-16 bg-green-500 rounded-2xl flex items-center justify-center">
                  <BuildingOfficeIcon className="w-8 h-8 text-white" />
                </div>
                <div>
                  <h1 className="text-4xl lg:text-5xl font-bold text-gray-900">
                    Comprehensive Clinical Care
                  </h1>
                  <p className="text-xl text-green-600 font-medium">
                    Expert Medical Care at Our Clinic
                  </p>
                </div>
              </div>
              <p className="text-lg text-gray-600 mb-8 leading-relaxed">
                Experience exceptional healthcare in our modern, well-equipped clinical facility. 
                Our experienced medical professionals provide comprehensive care with advanced 
                diagnostic tools and personalized treatment plans tailored to your specific needs.
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                <button 
                  onClick={handleScheduleVisit}
                  className="bg-green-600 hover:bg-green-700 text-white font-semibold py-4 px-8 rounded-xl transition-colors flex items-center justify-center"
                >
                  <CalendarIcon className="w-5 h-5 mr-2" />
                  Schedule Clinic Visit
                </button>
                {/* <button 
                  onClick={handleContactUs}
                  className="bg-white border-2 border-green-600 text-green-600 hover:bg-green-50 font-semibold py-4 px-8 rounded-xl transition-colors flex items-center justify-center"
                >
                  <PhoneIcon className="w-5 h-5 mr-2" />
                  Contact Us: 0335 6372826
                </button> */}
              </div>
            </div>
            <div className="relative">
              <div className="bg-white rounded-3xl p-8 shadow-2xl">
                <div className="grid grid-cols-2 gap-6">
                  <div className="text-center">
                    <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center mx-auto mb-3">
                      <HeartIcon className="w-6 h-6 text-green-600" />
                    </div>
                    <p className="font-semibold text-gray-900">Starting from</p>
                    <p className="text-2xl font-bold text-green-600">PKR 2,000</p>
                  </div>
                  <div className="text-center">
                    <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center mx-auto mb-3">
                      <ClockIcon className="w-6 h-6 text-blue-600" />
                    </div>
                    <p className="font-semibold text-gray-900">Duration</p>
                    <p className="text-2xl font-bold text-blue-600">30-60 min</p>
                  </div>
                  <div className="text-center col-span-2">
                    <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center mx-auto mb-3">
                      <UserGroupIcon className="w-6 h-6 text-purple-600" />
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

      {/* Services Included */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              What's Included in Our Clinical Care
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Comprehensive healthcare services delivered by qualified professionals in our modern clinical facility.
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature, index) => (
              <div key={index} className="bg-white rounded-xl p-6 shadow-lg hover:shadow-xl transition-shadow">
                <div className="flex items-center space-x-3">
                  <CheckCircleIcon className="w-6 h-6 text-green-500 flex-shrink-0" />
                  <span className="font-medium text-gray-900">{feature}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Our Caregivers */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              Our Clinical Excellence
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Our medical facility combines advanced technology with experienced professionals to deliver exceptional healthcare services.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {clinicalServices.map((service, index) => (
              <div key={index} className="bg-gradient-to-br from-blue-50 to-indigo-100 rounded-2xl p-8">
                <h3 className="text-2xl font-bold text-gray-900 mb-4">{service.title}</h3>
                <p className="text-gray-600 mb-6">{service.description}</p>
                <div>
                  <h4 className="font-semibold text-gray-900 mb-3">Key Features:</h4>
                  <ul className="space-y-2">
                    {service.qualifications.map((qual, qIndex) => (
                      <li key={qIndex} className="flex items-center space-x-2">
                        <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                        <span className="text-gray-700">{qual}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-r from-green-600 to-emerald-600">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <h2 className="text-4xl font-bold text-white mb-6">
            Ready to Experience Quality Clinical Care?
          </h2>
          <p className="text-xl text-green-100 mb-8">
            Contact us today to discuss your healthcare needs and schedule a consultation at our clinic.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button 
              onClick={handleScheduleVisit}
              className="bg-white text-green-600 font-semibold py-4 px-8 rounded-xl hover:bg-gray-100 transition-colors"
            >
              Schedule Consultation
            </button>
            {/* <button 
              onClick={handleContactUs}
              className="bg-transparent border-2 border-white text-white font-semibold py-4 px-8 rounded-xl hover:bg-white hover:text-green-600 transition-colors"
            >
              Call Now: 0335 6372826
            </button> */}
          </div>
        </div>
      </section>
    </div>
  );
};

export default ComprehensiveClinicalCarePage;
