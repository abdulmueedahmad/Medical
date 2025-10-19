"use client";

import {
  ChevronDownIcon,
  ChevronUpIcon,
  ClockIcon,
  CurrencyDollarIcon,
  PhoneIcon,
  QuestionMarkCircleIcon,
  ShieldCheckIcon
} from '@heroicons/react/24/outline';
import { useState } from 'react';

const ContactFAQ = () => {
  const [openFAQ, setOpenFAQ] = useState<number | null>(null);

  const faqCategories = [
    {
      title: "General Questions",
      icon: QuestionMarkCircleIcon,
      color: "blue" as const,
      faqs: [
        {
          question: "What are your operating hours?",
          answer: "We operate 24/7 for emergency services. Our regular consultation hours are Monday-Friday 8 AM to 10 PM, Saturday 9 AM to 8 PM, and Sunday 10 AM to 6 PM. Emergency services are always available."
        },
        {
          question: "How quickly can you respond to emergency calls?",
          answer: "Our emergency response team typically arrives within 5-10 minutes for critical emergencies in Multan city. For surrounding areas, response time may be 15-20 minutes depending on location."
        },
        {
          question: "Do you provide services outside of Multan?",
          answer: "Yes, we provide home healthcare services within a 50km radius of Multan. Additional travel charges may apply for locations beyond 25km from our main center."
        }
      ]
    },
    {
      title: "Appointments & Booking",
      icon: ClockIcon,
      color: "green" as const,
      faqs: [
        {
          question: "How can I book an appointment?",
          answer: "You can book appointments through our website, by calling 0335 6372826, or by visiting our center. Online booking is available 24/7 with instant confirmation."
        },
        {
          question: "Can I cancel or reschedule my appointment?",
          answer: "Yes, you can cancel or reschedule up to 2 hours before your appointment time. Please Contact Us or use our online portal to make changes."
        },
        {
          question: "Do you offer same-day appointments?",
          answer: "Yes, we offer same-day appointments based on availability. For urgent medical needs, we prioritize immediate scheduling."
        }
      ]
    },
    {
      title: "Services & Pricing",
      icon: CurrencyDollarIcon,
      color: "purple" as const,
      faqs: [
        {
          question: "What services do you provide?",
          answer: "We offer comprehensive healthcare services, medical consultations, emergency care, health monitoring, medication management, and specialized ENT treatments. All services are provided by qualified medical professionals."
        },
        {
          question: "What are your consultation fees?",
          answer: "Clinic visit consultations range from PKR 2000-2500 depending on the type of service. Video consultations start from PKR 2,000. Emergency services have separate pricing based on urgency and complexity."
        },
        // {
        //   question: "Do you accept insurance?",
        //   answer: "We work with major insurance providers in Pakistan. Please contact us with your insurance details to verify coverage and benefits."
        // }
      ]
    },
    {
      title: "Emergency Services",
      icon: ShieldCheckIcon,
      color: "red" as const,
      faqs: [
        {
          question: "What constitutes a medical emergency?",
          answer: "ENT emergencies include sudden hearing loss, severe ear pain, persistent nosebleeds, throat swelling or breathing difficulty, foreign objects in the ear or nose, and severe allergic reactions affecting the airways."
        },
        // {
        //   question: "Do you have ambulance services?",
        //   answer: "Yes, we have mobile emergency units equipped with advanced life support equipment. Our ambulances are staffed with trained paramedics and can transport patients to hospitals if needed."
        // },
        {
          question: "What should I do while waiting for emergency help?",
          answer: "Stay calm, follow the instructions given by our emergency dispatcher, ensure the patient is in a safe position, and keep the airway clear. Do not move the patient unless absolutely necessary."
        }
      ]
    }
  ];

  const toggleFAQ = (categoryIndex: number, faqIndex: number) => {
    const uniqueIndex = categoryIndex * 100 + faqIndex;
    setOpenFAQ(openFAQ === uniqueIndex ? null : uniqueIndex);
  };

  return (
    <section className="py-20 bg-gray-50">
      <div className="max-w-4xl mx-auto px-6">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="flex justify-center mb-6">
            <div className="w-16 h-16 bg-blue-100 rounded-2xl flex items-center justify-center">
              <QuestionMarkCircleIcon className="w-8 h-8 text-blue-600" />
            </div>
          </div>
          <h2 className="text-4xl font-bold text-gray-900 mb-4">
            Frequently Asked Questions
          </h2>
          <p className="text-xl text-gray-600">
            Find answers to common questions about our healthcare services
          </p>
        </div>

        {/* FAQ Categories */}
        <div className="space-y-8">
          {faqCategories.map((category, categoryIndex) => (
            <div key={categoryIndex} className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
              {/* Category Header */}
              <div className={`bg-gradient-to-r from-${category.color}-500 to-${category.color}-600 p-6`}>
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                    <category.icon className="w-5 h-5 text-black" />
                  </div>
                  <h3 className="text-xl font-bold text-black">{category.title}</h3>
                </div>
              </div>

              {/* FAQ Items */}
              <div className="divide-y divide-gray-100">
                {category.faqs.map((faq, faqIndex) => {
                  const uniqueIndex = categoryIndex * 100 + faqIndex;
                  const isOpen = openFAQ === uniqueIndex;
                  
                  return (
                    <div key={faqIndex}>
                      <button
                        onClick={() => toggleFAQ(categoryIndex, faqIndex)}
                        className="w-full px-6 py-4 text-left hover:bg-gray-50 transition-colors focus:outline-none focus:bg-gray-50"
                      >
                        <div className="flex items-center justify-between">
                          <h4 className="text-lg font-semibold text-gray-900 pr-4">
                            {faq.question}
                          </h4>
                          <div className="flex-shrink-0">
                            {isOpen ? (
                              <ChevronUpIcon className="w-5 h-5 text-gray-500" />
                            ) : (
                              <ChevronDownIcon className="w-5 h-5 text-gray-500" />
                            )}
                          </div>
                        </div>
                      </button>
                      
                      {isOpen && (
                        <div className="px-6 pb-4">
                          <p className="text-gray-600 leading-relaxed">
                            {faq.answer}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Contact CTA */}
        <div className="mt-12 bg-gradient-to-r from-blue-600 to-cyan-600 rounded-2xl p-8 text-center text-white">
          <h3 className="text-2xl font-bold mb-4">Still Have Questions?</h3>
          <p className="text-blue-100 mb-6 max-w-2xl mx-auto">
            Can't find the answer you're looking for? Our friendly customer support team 
            is here to help you with any questions about our healthcare services.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a
              href="tel:03356372826"
              className="inline-flex items-center justify-center space-x-2 bg-white text-blue-600 hover:bg-gray-100 font-semibold py-3 px-6 rounded-xl transition-colors"
            >
              <PhoneIcon className="w-5 h-5" />
              <span>Contact Us Now</span>
            </a>
            <a
              href="https://mail.google.com/mail/?view=cm&fs=1&to=drnhm920@gmail.com"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center space-x-2 bg-white/20 hover:bg-white/30 text-white font-semibold py-3 px-6 rounded-xl transition-colors backdrop-blur-sm border border-white/20"
            >
              <span>Send Email</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ContactFAQ;
