"use client";
import {
  CalendarDaysIcon,
  DocumentCheckIcon,
  PhoneIcon,
  UserGroupIcon
} from '@heroicons/react/24/outline';

const BookingProcess = () => {
  const steps = [
    {
      step: "01",
      title: "Choose Service",
      description: "Select from home visits, video consultations, or clinic appointments based on your needs.",
      icon: CalendarDaysIcon,
      color: "blue"
    },
    {
      step: "02", 
      title: "Fill Details",
      description: "Provide your personal information, preferred date and time, and medical requirements.",
      icon: DocumentCheckIcon,
      color: "green"
    },
    {
      step: "03",
      title: "Confirmation Call",
      description: "Our team will call you within 30 minutes to confirm your appointment details.",
      icon: PhoneIcon,
      color: "purple"
    },
    {
      step: "04",
      title: "Meet Your Doctor",
      description: "Connect with your assigned healthcare professional at the scheduled time.",
      icon: UserGroupIcon,
      color: "orange"
    }
  ];

  const faqs = [
    {
      question: "How quickly can I get an appointment?",
      answer: "We offer same-day appointments for urgent cases and emergency services are available 24/7. Regular appointments can be scheduled within 1-3 days."
    },
    {
      question: "What payment methods do you accept?",
      answer: "We accept cash, bank transfers, mobile payments (JazzCash, EasyPaisa), and major credit/debit cards. Payment can be made before or after the service."
    },
    {
      question: "Can I reschedule my appointment?",
      answer: "Yes, you can reschedule your appointment up to 2 hours before the scheduled time by calling our support team at 0335 6372826."
    },
    {
      question: "Do you provide services outside Multan?",
      answer: "Currently, our clinic visit services are available within Multan city limits. However, video consultations are available nationwide."
    }
  ];

  return (
    <section className="py-20 bg-white">
      <div className="max-w-7xl mx-auto px-6">
        
        {/* How It Works */}
        <div className="mb-20">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              How Our Booking Process Works
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Simple, fast, and secure. Get connected with healthcare professionals in just 4 easy steps.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {steps.map((step, index) => (
              <div key={index} className="relative">
                {/* Connection Line */}
                {index < steps.length - 1 && (
                  <div className="hidden lg:block absolute top-16 left-full w-full h-0.5 bg-gray-200 z-0">
                    <div className="absolute right-0 top-1/2 transform -translate-y-1/2 w-3 h-3 bg-gray-300 rounded-full"></div>
                  </div>
                )}
                
                <div className="relative z-10 text-center">
                  {/* Step Number */}
                  <div className={`w-16 h-16 bg-${step.color}-600 text-white rounded-full flex items-center justify-center text-xl font-bold mx-auto mb-4 shadow-lg`}>
                    {step.step}
                  </div>
                  
                  {/* Icon */}
                  <div className={`w-12 h-12 bg-${step.color}-100 rounded-xl flex items-center justify-center mx-auto mb-4`}>
                    <step.icon className={`w-6 h-6 text-${step.color}-600`} />
                  </div>
                  
                  {/* Content */}
                  <h3 className="text-xl font-bold text-gray-900 mb-3">{step.title}</h3>
                  <p className="text-gray-600 leading-relaxed">{step.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* FAQ Section */}
        <div className="bg-gray-50 rounded-3xl p-8 md:p-12">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Frequently Asked Questions
            </h2>
            <p className="text-lg text-gray-600">
              Get answers to common questions about our booking process and services.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {faqs.map((faq, index) => (
              <div key={index} className="bg-white rounded-2xl p-6 shadow-sm">
                <div className="flex items-start space-x-4">
                  <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0 mt-1">
                    <span className="text-blue-600 font-bold text-sm">Q</span>
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-900 mb-3">{faq.question}</h4>
                    <p className="text-gray-600 leading-relaxed">{faq.answer}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Emergency Contact */}
        <div className="mt-16 bg-gradient-to-r from-red-500 to-red-600 rounded-3xl p-8 text-center text-white">
          <div className="flex items-center justify-center space-x-3 mb-4">
            <div className="w-12 h-12 bg-white bg-opacity-20 rounded-xl flex items-center justify-center">
              <PhoneIcon className="w-6 h-6 text-white" />
            </div>
            <h3 className="text-2xl font-bold">Our Services</h3>
          </div>
          <p className="text-red-100 mb-6 max-w-2xl mx-auto">
           For medical services that require professional attention, visit our clinic or contact us for an appointment.
           Our qualified doctor is available during clinic hours to provide expert consultation, diagnosis, and treatment for all ENT-related conditions
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button className="bg-white text-red-600 font-semibold py-3 px-8 rounded-xl hover:bg-red-50 transition-colors">
              Call Emergency: 0335 6372826
              
            </button>
            <button className="bg-transparent border-2 border-white text-white font-semibold py-3 px-8 rounded-xl hover:bg-white hover:text-red-600 transition-colors">
              WhatsApp Emergency
            </button>
          </div>
        </div>

        {/* Final CTA */}
        <div className="text-center mt-16">
          <div className="bg-blue-600 rounded-3xl p-8 text-white">
            <h3 className="text-3xl font-bold mb-4">Ready to Book Your Appointment?</h3>
            <p className="text-blue-100 mb-8 max-w-2xl mx-auto text-lg">
              Don't wait for your health concerns to worsen. Book your appointment now and get the care you deserve.
            </p>
            <button className="bg-white text-blue-600 font-semibold py-4 px-12 rounded-xl hover:bg-blue-50 transition-colors shadow-lg">
              Start Booking Process
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default BookingProcess;
