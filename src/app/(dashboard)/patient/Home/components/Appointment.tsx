'use client';
import WhatsAppContactLabel from '@/components/shared/WhatsAppContactLabel';
import { CalendarIcon } from '@heroicons/react/24/outline';

const Appointment = () => {
  const handleContactUs = () => {
    const phoneNumber = "+923356372826"; // WhatsApp phone number
    const whatsappUrl = `https://wa.me/${phoneNumber.replace(/[^0-9]/g, '')}`;
    window.open(whatsappUrl, '_blank');
  };

  return (
    <div>
      {/* Yellow Banner Section */}
      <div className="bg-yellow-400 py-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3 sm:gap-4">
            <div className="w-8 h-8 shrink-0 bg-black rounded flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
              </svg>
            </div>
            <div>
              <h2 className="text-lg font-bold text-black">GET PREMIUM CARE IN YOUR CITY</h2>
              <p className="text-sm text-black">How we can help you today?</p>
            </div>
          </div>
          <button 
            onClick={handleContactUs}
            className="inline-flex w-full sm:w-auto sm:shrink-0 min-h-12 items-center justify-center gap-2 bg-transparent border-2 border-black text-black font-semibold py-3 px-4 sm:px-6 rounded hover:bg-black hover:text-yellow-400 transition duration-300"
          >
            <WhatsAppContactLabel />
          </button>
        </div>
      </div>

      {/* Main Content Section */}
      <div className="bg-gray-50 py-12">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            
            {/* Appointments Section */}
            <div className="lg:col-span-1 bg-white rounded-lg p-8 shadow-sm">
              <h3 className="text-2xl font-bold text-gray-900 mb-6">Appointments</h3>
              <p className="text-gray-600 mb-6 leading-relaxed">
                Get expert ENT care without delay. Book your appointment online today.
              </p>
              <button 
                onClick={() => window.location.assign('/patient/book-appointment#appointment-form')}
                className="flex items-center bg-blue-600 text-white font-semibold py-3 px-6 rounded-lg hover:bg-blue-700 transition duration-300 w-full justify-center"
              >
                <CalendarIcon className="w-5 h-5 mr-2" />
                Book Appointment
              </button>
              <a href="/patient/online-payment" className="mt-3 flex items-center justify-center rounded-lg border border-green-600 px-4 py-3 font-semibold text-green-700 hover:bg-green-50 transition-colors">Online Payment</a>
              <p className="mt-2 text-center text-sm text-gray-600">Routine checkup · PKR 2,000 · JazzCash or Easypaisa</p>
            </div>

            {/* Medical Services Information */}
            <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Emergency Care */}
              <div className="bg-white rounded-lg p-6 shadow-sm border-l-4 border-red-500">
                <div className="flex items-center mb-4">
                  <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mr-4">
                    <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v3m0 0v3m0-3h3m-3 0H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-900">Emergency Care</h4>
                    <p className="text-sm text-red-600 font-medium">Call Rescue 1122</p>
                  </div>
                </div>
                <p className="text-gray-600 text-sm leading-relaxed">
                  The clinic is not an emergency facility. In an emergency, call Rescue 1122 or visit the nearest emergency department; do not wait for an appointment.
                </p>
              </div>

              {/* Specialist Consultations */}
              <div className="bg-white rounded-lg p-6 shadow-sm border-l-4 border-blue-500">
                <div className="flex items-center mb-4">
                  <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mr-4">
                    <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-900">Specialist Consultations</h4>
                    <p className="text-sm text-blue-600 font-medium">Expert Care</p>
                  </div>
                </div>
                <p className="text-gray-600 text-sm leading-relaxed">
                  Access to experienced ENT specialists providing expert diagnosis and personalized treatment for ear, nose, and throat conditions. Receive professional care and tailored solutions for your specific ENT health needs.
                </p>
              </div>

              {/* Lab Tests & Diagnostics */}
              <div className="bg-white rounded-lg p-6 shadow-sm border-l-4 border-green-500">
                <div className="flex items-center mb-4">
                  <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mr-4">
                    <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
                    </svg>
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-900">ENT Diagnostics & Testing</h4>
                    <p className="text-sm text-green-600 font-medium">Accurate Results</p>
                  </div>
                </div>
                <p className="text-gray-600 text-sm leading-relaxed">
                  Comprehensive diagnostic services for ear, nose, and throat conditions — including hearing tests, sinus imaging, endoscopy, and allergy assessments — ensuring accurate diagnosis and effective treatment planning.
                </p>
              </div>

              {/* Preventive Care */}
              <div className="bg-white rounded-lg p-6 shadow-sm border-l-4 border-purple-500">
                <div className="flex items-center mb-4">
                  <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center mr-4">
                    <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <div>
                    <h4 className="font-semibold text-gray-900">Preventive Care</h4>
                    <p className="text-sm text-purple-600 font-medium">Stay Healthy</p>
                  </div>
                </div>
                <p className="text-gray-600 text-sm leading-relaxed">
                 Comprehensive ENT screenings and checkups to detect ear, nose, and throat issues early. Prevent infections, hearing loss, and sinus complications with regular evaluations — because early care ensures lasting wellness.
                </p>
              </div>

            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Appointment;
