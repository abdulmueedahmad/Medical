'use client';

import { useState } from 'react';

const FAQs = () => {
  const [openItems, setOpenItems] = useState<number[]>([]); // All items are closed by default

  const faqData = [
    {
      question: "What is home care services for seniors?",
      answer: "Home care provides a wide range of medical and personal services to seniors in the comfort of their own homes, including skilled nursing, personal care attendants, physiotherapy, telemedicine, and home-based lab tests.\n\nHome care is important in Pakistani society because it allows children to complete their parental commitments while balancing family and profession. It matches with our principles of respect and care for the elderly, allowing seniors to preserve their dignity and independence in a familiar environment."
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
      question: "What are the common home care services?",
      answer: "Home care services are tailored to individual needs, typically assisting with everyday duties such as bathing, dressing, grooming, and medication administration. Nursing care is also widely available, offering specialised services like as wound treatment and IV monitoring. These services allow people to preserve their independence and well-being at home, which is especially helpful for people who have chronic illnesses or are recovering from surgery."
    },
    {
      question: "Are Health At Home's nurses reliable and trustworthy?",
      answer: "Yes, absolutely. All our nurses and caregivers undergo rigorous background checks and are trained to international standards. We ensure they have the necessary medical qualifications and demonstrate the empathy and professionalism required for quality home healthcare. Our commitment to reliability and trustworthiness is what sets us apart in the industry."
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