import { useEffect, useState } from 'react';
import Image from 'next/image';

interface Service {
  title: string;
  description: string;
  bgColor: string;
  iconColor: string;
  buttonText: string;
  buttonColor: string;
  emoji: string;
  issues?: string[];
  solutions?: string[];
  surgicalProcedures?: {
    name: string;
    priceRange: string;
    alternativeRange: string;
    description: string;
  }[];
}

const Services = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [selectedProcedure, setSelectedProcedure] = useState<string>('');
  const [isClient, setIsClient] = useState(false);

  // Set client-side flag
  useEffect(() => {
    setIsClient(true);
  }, []);

  // Close modal on Escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsModalOpen(false);
      }
    };
    
    if (isModalOpen) {
      document.addEventListener('keydown', handleEscape);
      document.body.style.overflow = 'hidden';
    }
    
    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = 'unset';
    };
  }, [isModalOpen]);

  const openModal = (service: Service) => {
    setSelectedService(service);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setSelectedService(null);
    setSelectedProcedure('');
  };

  const openWhatsApp = (message: string) => {
    const encodedMessage = encodeURIComponent(message);
    const whatsappUrl = `https://wa.me/923356372826?text=${encodedMessage}`;
    window.open(whatsappUrl, '_blank');
  };

  const handleEarConditionContact = (buttonType: 'consultation' | 'contact') => {
    const message = "Can I get more information about the ear conditions?";
    if(buttonType==='consultation') window.location.assign('/patient/book-appointment?service=Ear%20Consultation#appointment-form'); else openWhatsApp(message);
  };

  const handleSurgicalProcedureContact = (buttonType: 'consultation' | 'contact') => {
    if (!selectedProcedure) {
      alert('Please select a surgical procedure first.');
      return;
    }
    
    const message = `I would like to schedule a consultation for: ${selectedProcedure}`;
    if(buttonType==='consultation') window.location.assign('/patient/book-appointment?service='+encodeURIComponent(selectedProcedure)+'#appointment-form'); else openWhatsApp(message);
  };

  const handleGeneralServiceContact = (serviceName: string, buttonType: 'consultation' | 'contact') => {
    const message = `I would like to schedule a consultation for: ${serviceName}`;
    if(buttonType==='consultation') window.location.assign('/patient/book-appointment?service='+encodeURIComponent(serviceName)+'#appointment-form'); else openWhatsApp(message);
  };

  const handleBookAppointment = () => {
    const message = "I would like to book an appointment for an on-site checkup. Please let me know your available times.";
    window.location.assign('/patient/book-appointment#appointment-form');
  };

  const servicesData: Service[] = [
    {
      title: "Surgical Consultations (Procedures)",
      description: "Expert surgical consultations and minimally invasive procedures for ENT conditions",
      bgColor: "bg-gradient-to-br from-indigo-100 to-blue-100",
      iconColor: "text-indigo-600",
      buttonText: "Learn More",
      buttonColor: "bg-indigo-500 hover:bg-indigo-600",
      emoji: "🔬",
      surgicalProcedures: [
        {
          name: "Submandibular Gland Excision",
          priceRange: "Rs. 1,20,000 to 2,50,000",
          alternativeRange: "1,50,000 to 3,00,000",
          description: "Surgical removal of submandibular salivary gland for various conditions"
        },
        {
          name: "Bronchoscopy",
          priceRange: "Rs. 60,000 to 1,20,000",
          alternativeRange: "80,000 to 1,50,000",
          description: "Diagnostic and therapeutic procedure to examine the airways"
        },
        {
          name: "Tympanoplasty Thyroglossal Cyst / Sinus Surgery",
          priceRange: "Rs. 1,00,000 to 2,00,000",
          alternativeRange: "1,20,000 to 2,20,000",
          description: "Combined procedure for ear drum repair and thyroglossal cyst removal"
        },
        {
          name: "Rhinoplasty",
          priceRange: "Rs. 1,20,000 to 2,40,000",
          alternativeRange: "1,40,000 to 2,60,000",
          description: "Cosmetic and functional nose surgery for breathing and appearance"
        },
        {
          name: "Tympanoplasty",
          priceRange: "Rs. 1,30,000 to 2,50,000",
          alternativeRange: "1,50,000 to 2,80,000",
          description: "Surgical repair of eardrum and small bones of the middle ear"
        },
        {
          name: "Mastoid Exploration",
          priceRange: "Rs. 1,50,000 to 3,00,000",
          alternativeRange: "",
          description: "Surgical exploration of the mastoid area behind the ear, when clinically indicated."
        },
        {
          name: "Tonsillectomy",
          priceRange: "Rs. 1,00,000 to 2,00,000",
          alternativeRange: "1,20,000 to 2,30,000",
          description: "Complete surgical removal of tonsils for chronic conditions"
        },
        {
          name: "Septoplasty",
          priceRange: "Rs. 1,00,000 to 2,00,000",
          alternativeRange: "1,20,000 to 2,40,000",
          description: "Surgical correction of deviated nasal septum for improved breathing"
        },
        {
          name: "Esophagoscopy",
          priceRange: "Rs. 50,000 to 1,00,000",
          alternativeRange: "70,000 to 1,20,000",
          description: "Endoscopic examination of the esophagus for diagnostic purposes"
        }
      ]
    },
    {
      title: "Ear Conditions",
      description: "Hearing Loss, Ear Infections, Tinnitus, Vertigo, Wax Removal",
      bgColor: "bg-gradient-to-br from-amber-100 to-yellow-100",
      iconColor: "text-amber-600",
      buttonText: "Learn More",
      buttonColor: "bg-amber-500 hover:bg-amber-600",
      emoji: "👂",
      issues: [
        "Hearing Loss - Gradual or sudden loss of hearing ability",
        "Ear Infections - Bacterial or viral infections causing pain and discomfort",
        "Tinnitus - Persistent ringing or buzzing sounds in the ears",
        "Vertigo - Dizziness and balance problems",
        "Wax Removal - Excessive earwax buildup causing blockage"
      ],
      solutions: [
        "Comprehensive hearing assessments and audiometry tests",
        "Advanced hearing aid fitting and consultation",
        "Professional ear cleaning and wax removal procedures",
        "Tinnitus management therapy and sound therapy",
        "Balance disorder evaluation and treatment",
        "Infection treatment with appropriate medications"
      ]
    },
    {
      title: "Nose Conditions",
      description: "Sinusitis, Deviated Septum, Nasal Polyp, Nosebleeds",
      bgColor: "bg-gradient-to-br from-blue-100 to-cyan-100",
      iconColor: "text-blue-600",
      buttonText: "Learn More",
      buttonColor: "bg-blue-500 hover:bg-blue-600",
      emoji: "👃",
      issues: [
        "Sinusitis - Inflammation of sinus cavities causing pain and congestion",
        "Deviated Septum - Crooked nasal septum affecting breathing",
        "Nasal Polyps - Non-cancerous growths in nasal passages",
        "Nosebleeds - Frequent or severe bleeding from the nose",
        "Allergic Rhinitis - Seasonal or chronic nasal allergies"
      ],
      solutions: [
        "Endoscopic sinus surgery and balloon sinuplasty",
        "Septoplasty procedures to correct deviated septum",
        "Nasal polyp removal and medical management",
        "Cauterization and treatment for recurrent nosebleeds",
        "Allergy testing and immunotherapy treatments",
        "Advanced nasal irrigation and medication therapy"
      ]
    },
    {
      title: "Throat",
      description: "Tonsillitis, Voice Disorders, Swallowing Issues, Thyroid Concerns",
      bgColor: "bg-gradient-to-br from-rose-100 to-pink-100",
      iconColor: "text-rose-600",
      buttonText: "Learn More",
      buttonColor: "bg-rose-500 hover:bg-rose-600",
      emoji: "🗣️",
      issues: [
        "Tonsillitis - Recurring infections and inflammation of tonsils",
        "Voice Disorders - Hoarseness, vocal cord problems, and speech issues",
        "Swallowing Difficulties - Dysphagia and throat obstruction",
        "Thyroid Concerns - Thyroid nodules and goiter management",
        "Chronic Sore Throat - Persistent throat pain and irritation"
      ],
      solutions: [
        "Tonsillectomy and adenoidectomy procedures",
        "Voice therapy and vocal cord treatment",
        "Swallowing assessment and rehabilitation",
        "Thyroid evaluation and fine needle aspiration",
        "Throat culture and targeted antibiotic therapy",
        "Laryngoscopy and endoscopic throat examinations"
      ]
    },
    {
      title: "Online Video Consultations",
      description: "Live online doctor consultations via email and telephone, as well as video and in-person",
      bgColor: "bg-gradient-to-br from-purple-100 to-violet-100",
      iconColor: "text-purple-600",
      buttonText: "Learn More",
      buttonColor: "bg-purple-500 hover:bg-purple-600",
      emoji: "💻",
      issues: [
        "Remote Health Concerns - Need for medical advice from ENT specialists",
        "Follow-up Consultations - Post-treatment monitoring and care",
        "Medication Management - Prescription reviews and adjustments",
        "Health Screening - Preventive care and health assessments",
        "Chronic Disease Management - Ongoing care for long-term conditions"
      ],
      solutions: [
        "Secure HD video consultations with certified doctors",
        "Digital prescription services and medication delivery",
        "Electronic health record access and sharing",
        "Real-time symptom assessment and diagnosis",
        "24/7 telemedicine support and emergency consultations",
        "Integration with wearable devices for health monitoring"
      ]
    },
    {
      title: "On-Site Checkups & Procedures",
      description: "Come see a healthcare on-hand consultant doctor located at our convenient office",
      bgColor: "bg-gradient-to-br from-emerald-100 to-green-100",
      iconColor: "text-emerald-600",
      buttonText: "Book Appointment",
      buttonColor: "bg-emerald-500 hover:bg-emerald-600",
      emoji: "logo",
      issues: [
        "Comprehensive Health Checkups - Full body examinations and screenings",
        "Diagnostic Procedures - Advanced testing and imaging services",
        "Preventive Care - Vaccinations and health maintenance",
        "Specialist Consultations - Expert medical opinions and treatments",
        "Emergency Care - Urgent medical attention and first aid"
      ],
      solutions: [
        "State-of-the-art medical facility with modern equipment",
        "Experienced healthcare professionals and specialists",
        "Complete diagnostic services including lab tests and imaging",
        "Same-day appointments and walk-in consultations",
        "Comprehensive treatment plans and follow-up care",
        "Insurance processing and flexible payment options"
      ]
    }
  ];

  return (
    <section id="services" className="py-20 bg-gradient-to-b from-white to-slate-50">
      <div className="max-w-7xl mx-auto px-6">
        {/* Section Header */}
        <div className="text-center mb-16">
          <h2 className="text-4xl lg:text-5xl font-bold text-slate-900 mb-4">
            Our Services
          </h2>
          <p className="text-lg text-slate-600 max-w-2xl mx-auto">
            Comprehensive healthcare solutions tailored to your needs
          </p>
        </div>

        {/* Services Grid - Fixed Layout */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {servicesData.map((service, index) => (
            <div 
              key={index} 
              className="group bg-white rounded-2xl p-8 shadow-lg hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2"
            >
              {/* Icon */}
              <div className={`w-20 h-20 ${service.bgColor} rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300`}>
                {isClient && service.emoji === "logo" ? (
                  <div className="w-16 h-16 rounded-xl overflow-hidden">
                    <Image
                      src="/assets/logo.jpg"
                      alt="Medical Clinic Logo"
                      width={64}
                      height={64}
                      className="w-full h-full object-cover"
                      quality={100}
                    />
                  </div>
                ) : (
                  <span className="text-4xl">{service.emoji === "logo" ? "🏥" : service.emoji}</span>
                )}
              </div>
              
              {/* Title */}
              <h3 className="text-2xl font-bold text-slate-900 mb-3">
                {service.title}
              </h3>
              
              {/* Description */}
              <p className="text-slate-600 leading-relaxed mb-6">
                {service.description}
              </p>
              
              {/* Button */}
              <button 
                onClick={() => {
                  if (service.buttonText === 'Learn More') {
                    openModal(service);
                  } else if (service.buttonText === 'Book Appointment') {
                    handleBookAppointment();
                  }
                }}
                className={`${service.buttonColor} text-white font-semibold py-3 px-6 rounded-xl transition-all duration-300 w-full group-hover:shadow-lg`}
              >
                {service.buttonText}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Modal */}
      {isModalOpen && selectedService && (
        <div 
          className="fixed inset-0 backdrop-blur-sm bg-white/30 flex items-center justify-center p-4 z-50"
          onClick={closeModal}
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-title"
          aria-describedby="modal-description"
        >
          <div 
            className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <div className="flex items-center space-x-4">
                <div className={`w-12 h-12 ${selectedService.bgColor} rounded-xl flex items-center justify-center`}>
                  {isClient && selectedService.emoji === "logo" ? (
                    <div className="w-10 h-10 rounded-lg overflow-hidden">
                      <Image
                        src="/assets/logo.jpg"
                        alt="Medical Clinic Logo"
                        width={40}
                        height={40}
                        className="w-full h-full object-cover"
                        quality={100}
                      />
                    </div>
                  ) : (
                    <span className="text-2xl">{selectedService.emoji === "logo" ? "🏥" : selectedService.emoji}</span>
                  )}
                </div>
                <h2 id="modal-title" className="text-2xl font-bold text-slate-900">
                  {selectedService.title}
                </h2>
              </div>
              <button
                onClick={closeModal}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                aria-label="Close modal"
              >
                <svg className="w-6 h-6 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6" id="modal-description">
              {selectedService.surgicalProcedures ? (
                /* Surgical Procedures Section */
                <div>
                  <div className="mb-6">
                    <h3 className="text-xl font-semibold text-slate-900 mb-2 flex items-center">
                      <span className="w-8 h-8 bg-indigo-100 text-indigo-600 rounded-lg flex items-center justify-center mr-3 text-sm font-bold">
                        🔬
                      </span>
                      Available Surgical Procedures
                    </h3>
                    <p className="text-slate-600 mb-4">
                      Dr Sharif Shahid Endoscopic ENT Head & Neck Surgery Clinic, Multan
                    </p>
                    
                    {/* Procedure Selection Dropdown */}
                    <div className="mb-6">
                      <label className="block text-sm font-medium text-slate-700 mb-2">
                        Select a procedure for consultation:
                      </label>
                      <select
                        value={selectedProcedure}
                        onChange={(e) => setSelectedProcedure(e.target.value)}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white"
                      >
                        <option value="">Choose a surgical procedure...</option>
                        {selectedService.surgicalProcedures?.map((procedure, index) => (
                          <option key={index} value={procedure.name}>
                            {procedure.name} - {procedure.priceRange}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {selectedService.surgicalProcedures.map((procedure, index) => (
                      <div key={index} className="bg-gradient-to-br from-indigo-50 to-blue-50 rounded-xl p-6 border border-indigo-100">
                        <h4 className="text-lg font-bold text-slate-900 mb-3">
                          {procedure.name}
                        </h4>
                        
                        <div className="mb-4">
                          <p className="text-sm text-slate-600 mb-2">Estimated cost</p>
                          <div className="space-y-1">
                            <p className="text-indigo-600 font-semibold">{procedure.priceRange}</p>
                            {procedure.alternativeRange && <p className="text-slate-500 text-sm line-through">{procedure.alternativeRange}</p>}
                          </div>
                        </div>
                        
                        <p className="text-slate-700 leading-relaxed text-sm">
                          {procedure.description}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {/* Issues Section */}
                  <div>
                    <h3 className="text-xl font-semibold text-slate-900 mb-4 flex items-center">
                      <span className="w-8 h-8 bg-red-100 text-red-600 rounded-lg flex items-center justify-center mr-3 text-sm font-bold">
                        !
                      </span>
                      Common Issues We Treat
                    </h3>
                    <ul className="space-y-3">
                      {selectedService.issues?.map((issue, index) => (
                        <li key={index} className="flex items-start space-x-3">
                          <div className="w-2 h-2 bg-red-400 rounded-full mt-2 flex-shrink-0"></div>
                          <span className="text-slate-700 leading-relaxed">{issue}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Solutions Section */}
                  <div>
                    <h3 className="text-xl font-semibold text-slate-900 mb-4 flex items-center">
                      <span className="w-8 h-8 bg-green-100 text-green-600 rounded-lg flex items-center justify-center mr-3 text-sm font-bold">
                        ✓
                      </span>
                      Our Solutions
                    </h3>
                    <ul className="space-y-3">
                      {selectedService.solutions?.map((solution, index) => (
                        <li key={index} className="flex items-start space-x-3">
                          <div className="w-2 h-2 bg-green-400 rounded-full mt-2 flex-shrink-0"></div>
                          <span className="text-slate-700 leading-relaxed">{solution}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              {/* Call to Action */}
              <div className="mt-8 p-6 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border border-blue-100">
                <h4 className="text-lg font-semibold text-slate-900 mb-2">
                  Ready to Get Started?
                </h4>
                <p className="text-slate-600 mb-4">
                  Contact our healthcare professionals today to discuss your specific needs and create a personalized treatment plan.
                </p>
                <div className="flex flex-col sm:flex-row gap-3">
                  <button 
                    onClick={() => {
                      if (selectedService?.title === "Ear Conditions") {
                        handleEarConditionContact('consultation');
                      } else if (selectedService?.title === "Surgical Consultations (Procedures)") {
                        handleSurgicalProcedureContact('consultation');
                      } else if (selectedService?.title) {
                        handleGeneralServiceContact(selectedService.title, 'consultation');
                      }
                    }}
                    className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-6 rounded-lg transition-colors"
                  >
                    Schedule Consultation
                  </button>
                  {/* <button 
                    onClick={() => {
                      if (selectedService?.title === "Ear Conditions") {
                        handleEarConditionContact('contact');
                      } else if (selectedService?.title === "Surgical Consultations (Procedures)") {
                        handleSurgicalProcedureContact('contact');
                      }
                    }}
                    className="bg-white hover:bg-gray-50 text-blue-600 font-semibold py-3 px-6 rounded-lg border border-blue-200 transition-colors"
                  >
                    Contact Us Now
                  </button> */}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default Services;