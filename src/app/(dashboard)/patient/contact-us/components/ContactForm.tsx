"use client";

import {
  ChatBubbleLeftRightIcon,
  EnvelopeIcon,
  ExclamationTriangleIcon,
  PaperAirplaneIcon,
  PhoneIcon,
  UserIcon
} from '@heroicons/react/24/outline';
import React, { useState } from 'react';

const ContactForm = () => {
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    subject: '',
    priority: 'general',
    message: ''
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [consent, setConsent] = useState(false);
  const [notice, setNotice] = useState('');
  const [wa, setWa] = useState('');
  const booking = ['Appointment Booking','Medical Consultation'].includes(formData.subject);

  const subjects = [
    'General Inquiry',
    'Appointment Booking',
    'Medical Consultation',
    'Feedback & Complaints',
    
  ];

  const priorities = [
    { value: 'general', label: 'General', color: 'blue', desc: 'Non-urgent inquiry' },
    { value: 'urgent', label: 'Urgent', color: 'yellow', desc: 'Needs quick response' },
    { value: 'emergency', label: 'Emergency', color: 'red', desc: 'Immediate attention required' }
  ];

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (booking) {
      if (!consent || isSubmitting) return;
      setIsSubmitting(true);setNotice('');setWa('');
      try {
        const r=await fetch('/api/clinic/book',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...formData,service:formData.subject,symptoms:formData.message,urgency:formData.priority,consent})});
        const d=await r.json();if(!r.ok)throw Error(d.error||'Unable to save appointment');
        setNotice('Request saved. Queue #'+d.queueNumber+'. Reference: '+d.id+'. Clinic staff will confirm your appointment.');
        setWa('https://wa.me/923072027492?text='+encodeURIComponent('Appointment queue #'+d.queueNumber+'. Reference: '+d.id+'. Please confirm my appointment.'));
      } catch(e){setNotice(e instanceof Error?e.message:'Unable to save appointment');}finally{setIsSubmitting(false);}
      return;
    }
    setIsSubmitting(true);

    // Construct WhatsApp message
    const message = `
💬 *New Contact Inquiry*

👤 *Name:* ${formData.firstName} ${formData.lastName}
📧 *Email:* ${formData.email}
📞 *Phone:* ${formData.phone || 'N/A'}

📌 *Subject:* ${formData.subject}
⚡ *Priority:* ${formData.priority}
📝 *Message:* ${formData.message}
`;

    const encodedMessage = encodeURIComponent(message);
    const phoneNumber = "923072027492"; // without + sign
    const whatsappURL = `https://wa.me/${phoneNumber}?text=${encodedMessage}`;

    // Redirect user to WhatsApp
    window.open(whatsappURL, "_blank");

    // Optional: Reset form after redirect
    setFormData({
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      subject: '',
      priority: 'general',
      message: ''
    });

    setIsSubmitting(false);
  };

  return (
    <div className="bg-white rounded-2xl shadow-xl p-4 sm:p-8 border border-gray-100">
      <div className="text-center mb-8">
        <div className="w-16 h-16 bg-blue-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <ChatBubbleLeftRightIcon className="w-8 h-8 text-blue-600" />
        </div>
        <h2 className="text-3xl font-bold text-gray-900 mb-2">
          Send us a Message
        </h2>
        <p className="text-gray-600">
          Fill out the form below and we'll get back to you as soon as possible
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Personal Information */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              First Name *
            </label>
            <div className="relative">
              <UserIcon className="absolute left-3 top-3.5 w-5 h-5 text-gray-400" />
              <input
                type="text"
                name="firstName"
                value={formData.firstName}
                onChange={handleInputChange}
                className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                placeholder="Enter your first name"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Last Name *
            </label>
            <input
              type="text"
              name="lastName"
              value={formData.lastName}
              onChange={handleInputChange}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
              placeholder="Enter your last name"
              required
            />
          </div>
        </div>

        {/* Contact Information */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Email Address *
            </label>
            <div className="relative">
              <EnvelopeIcon className="absolute left-3 top-3.5 w-5 h-5 text-gray-400" />
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                placeholder="your.email@example.com"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Phone Number
            </label>
            <div className="relative">
              <PhoneIcon className="absolute left-3 top-3.5 w-5 h-5 text-gray-400" />
              <input
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleInputChange}
                className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                placeholder="0335 6372826"
              />
            </div>
          </div>
        </div>

        {/* Subject */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Subject *
          </label>
          <select
            name="subject"
            value={formData.subject}
            onChange={handleInputChange}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
            required
          >
            <option value="">Select a subject</option>
            {subjects.map((subject) => (
              <option key={subject} value={subject}>
                {subject}
              </option>
            ))}
          </select>
        </div>

        {/* Priority */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-3">
            Priority Level *
          </label>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {priorities.map((priority) => (
              <label key={priority.value} className="cursor-pointer">
                <input
                  type="radio"
                  name="priority"
                  value={priority.value}
                  checked={formData.priority === priority.value}
                  onChange={handleInputChange}
                  className="sr-only"
                />
                <div
                  className={`p-4 border-2 rounded-lg transition-colors ${
                    formData.priority === priority.value
                      ? `border-${priority.color}-500 bg-${priority.color}-50`
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className="text-center">
                    <p className="font-semibold text-gray-900">
                      {priority.label}
                    </p>
                    <p className="text-sm text-gray-600">{priority.desc}</p>
                  </div>
                </div>
              </label>
            ))}
          </div>
        </div>

        {/* Message */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Message *
          </label>
          <textarea
            name="message"
            value={formData.message}
            onChange={handleInputChange}
            rows={5}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
            placeholder="Please describe your inquiry or concern in detail..."
            required
          />
        </div>

        {/* Emergency Notice */}
        {formData.priority === 'emergency' && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="flex items-start space-x-3">
              <ExclamationTriangleIcon className="w-6 h-6 text-red-600 flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="text-red-800 font-semibold mb-1">
                  Medical Emergency
                </h4>
                <p className="text-red-700 text-sm">
                  For immediate medical emergencies, please Contact Us directly at{' '}
                  <a href="tel:03356372826" className="font-semibold underline">
                    0335 6372826
                  </a>{' '}
                  or visit the nearest emergency room.
                </p>
              </div>
            </div>
          </div>
        )}

        {booking && <label className="flex items-start gap-2 text-sm text-gray-700"><input type="checkbox" required checked={consent} onChange={e=>setConsent(e.target.checked)}/> I consent to secure storage of my appointment details. Clinical notes are restricted to the doctor.</label>}
        {notice && <p role="status" className="p-3 bg-blue-50 rounded-lg text-blue-900">{notice}</p>}
        {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className="block text-green-700 underline font-semibold">Continue on WhatsApp (optional)</a>}
        {/* Submit Button */}
        <button
          type="submit"
          disabled={isSubmitting || (booking && (!!wa || !consent))}
          className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold py-4 px-6 rounded-xl transition-colors shadow-lg hover:shadow-xl flex items-center justify-center space-x-2"
        >
          {isSubmitting ? (
            <>
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              <span>Sending Message...</span>
            </>
          ) : (
            <>
              <PaperAirplaneIcon className="w-5 h-5" />
              <span>Send Message</span>
            </>
          )}
        </button>

        <p className="text-sm text-gray-600 text-center">
          We typically respond to all inquiries within 24 hours during business days
        </p>
      </form>
    </div>
  );
};

export default ContactForm;
