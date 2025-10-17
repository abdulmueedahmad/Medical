'use client';

import { useState } from 'react';

const FAQs = () => {
  const [openItems, setOpenItems] = useState<number[]>([]); // All items are closed by default

  const faqData = [
    {
      question: "What services are available for seniors at the clinic?",
      answer: "The clinic offers a wide range of medical and personal care services for seniors, including regular checkups, physiotherapy, teleconsultations, and diagnostic lab tests.\n\nProviding quality senior care is deeply valued in our society, as it helps families fulfill their responsibilities toward their elders while managing daily life and work. This approach reflects our commitment to respect and compassion for the elderly, allowing seniors to maintain their dignity, independence, and comfort in a trusted clinical environment."
    },
    {
      question: "What makes us different from other home care agencies in Pakistan?",
      answer: "Health At Home holds its nurses and attendants to the highest levels of dependability and trust. Our staff is comprised of skilled individuals that have undergone trainings of international standards. We prioritise our clients' well-being and safety, ensuring that our carers not only have medical knowledge but also demonstrate empathy and dependability in their care. We are committed to offering dependable and trustworthy nursing and attendant services to provide your peace of mind."
    },
    {
      question: "Do you offer emergency services?",
      answer: "No, we don't cater to patients in emergency situations. In such an emergency, please call the ambulance and take the patient to the nearest hospital as soon as possible."
    },
    {
      question: "What are the common clinic services?",
      answer: "Clinic services are tailored to meet individual patient needs, typically including consultations, diagnosis, treatment, and follow-up care. Additional services such as physiotherapy, wound management, and IV therapy are also available to support recovery and overall well-being.\n\nThese services help patients maintain their health, independence, and comfort under professional medical supervision — especially beneficial for those managing chronic conditions or recovering from illness or surgery."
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