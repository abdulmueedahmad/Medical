'use client';

import { useState } from 'react';

const FAQs = () => {
  const [openItems, setOpenItems] = useState<number[]>([]); // All items are closed by default

  const faqData = [
    {
      question: "What services are available for seniors at the clinic?",
      answer: "The clinic offers a comprehensive range of ENT services for patients of all ages, including ear cleaning, hearing assessments, sinus treatments, allergy testing, and endoscopic examinations.Providing quality ENT care is especially important for maintaining daily comfort and well-being — from treating hearing difficulties to managing chronic sinus or throat issues. Our commitment to compassionate, patient-centered care ensures every individual receives precise diagnosis, effective treatment, and lasting relief in a trusted clinical environment."
    },
    {
      question: "What makes us different from other ENT care agencies in Pakistan?",
      answer: "At Dr.Shrif’s ENT Clinic, excellence in care begins with listening — truly listening to your concerns. My approach combines advanced diagnostics with compassionate communication to deliver solutions that last. Whether it’s ear infections, nasal allergies, or voice disorders, I aim to provide treatments that restore balance, clarity, and control — helping you get back to living life at your best."
    },
    {
      question: "Do you offer emergency services?",
      answer: "No, we don't cater to patients in emergency situations. In such an emergency, please call the ambulance and take the patient to the nearest hospital as soon as possible."
    },
    {
      question: "What are the common clinic services?",
      answer: "Clinic services are designed to provide comprehensive ENT care tailored to each patient’s unique needs. This includes detailed consultations, advanced diagnostic evaluations, personalized treatment plans, and ongoing follow-up care for lasting results. Additional services such as endoscopic ear and nasal examinations, hearing assessments, allergy testing, and minor ENT procedures are available to ensure precise diagnosis and effective management of conditions."
    },
    {
      question: "Are the clinic’s medical services reliable and trustworthy?",
      answer: "Yes, absolutely. All procedures and treatments at the clinic are conducted with utmost professionalism and care. The doctor is fully qualified and adheres to the highest medical standards to ensure patient safety and satisfaction.\n\nOur commitment to reliability, compassion, and ethical medical practice is what sets the clinic apart, providing patients with confidence and trust in every visit."
    }
  ];

  const toggleItem = (index: number) => {
    setOpenItems(prev => 
      prev.includes(index) 
        ? prev.filter(item => item !== index)
        : [...prev, index]
    );
  };

  return (
    <section className="py-16 bg-gray-50">
      <div className="max-w-4xl mx-auto px-6">
        {/* Section Title */}
        <div className="text-center mb-12">
          <h2 className="text-4xl lg:text-5xl font-bold text-gray-900">
            Frequently Asked Questions
          </h2>
        </div>

        {/* FAQ Items */}
        <div className="space-y-4">
          {faqData.map((faq, index) => (
            <div key={index} className="bg-white rounded-lg shadow-sm border border-gray-200">
              {/* Question Header */}
              <button
                onClick={() => toggleItem(index)}
                className="w-full flex items-center justify-between p-6 text-left hover:bg-gray-50 transition-colors duration-200"
              >
                <h3 className="text-lg font-semibold text-gray-900 pr-4">
                  {faq.question}
                </h3>
                <div className="flex-shrink-0">
                  {openItems.includes(index) ? (
                    // Minus icon
                    <svg className="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
                    </svg>
                  ) : (
                    // Plus icon
                    <svg className="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                  )}
                </div>
              </button>

              {/* Answer Content */}
              {openItems.includes(index) && (
                <div className="px-6 pb-6">
                  <div className="pt-2 border-t border-gray-100">
                    {faq.answer.split('\n\n').map((paragraph, pIndex) => (
                      <p key={pIndex} className="text-gray-600 leading-relaxed mb-4 last:mb-0">
                        {paragraph}
                      </p>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default FAQs;