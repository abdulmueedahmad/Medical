"use client";

import { useState } from 'react';
import { StarIcon, PaperAirplaneIcon, CheckCircleIcon } from '@heroicons/react/24/outline';

interface ReviewFormData {
  name: string;
  email: string;
  phone: string;
  service: string;
  rating: number;
  comment: string;
}

const ReviewForm = () => {
  const [formData, setFormData] = useState<ReviewFormData>({
    name: '',
    email: '',
    phone: '',
    service: '',
    rating: 0,
    comment: ''
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [hoveredRating, setHoveredRating] = useState(0);

  const services = [
    'ENT Consultation',
    'Ear Examination',
    'Throat Treatment',
    'Sinus Treatment',
    'Hearing Test',
    'Allergy Treatment',
    'Surgery',
    'Follow-up Visit',
    'Emergency Care',
    'Other'
  ];

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleRatingClick = (rating: number) => {
    setFormData(prev => ({
      ...prev,
      rating
    }));
  };

  const sendThankYouEmail = async (email: string, name: string) => {
    try {
      // Import the email service utility
      const { emailService } = await import('../../../../../utils/emailService');
      
      // Initialize email service if not already done
      if (!emailService.isReady()) {
        await emailService.initialize('emailjs'); // You can change this to your preferred provider
      }
      
      // Prepare review data for email
      const reviewData = {
        customerName: name,
        customerEmail: email,
        rating: formData.rating,
        service: formData.service,
        reviewText: formData.comment
      };
      
      // Send thank you email to customer
      const thankYouSent = await emailService.sendThankYouEmail(reviewData);
      
      // Send notification to admin
      const adminNotified = await emailService.sendAdminNotification(reviewData);
      
      console.log(`Thank you email sent: ${thankYouSent}`);
      console.log(`Admin notification sent: ${adminNotified}`);
      
      return thankYouSent;
    } catch (error) {
      console.error('Error sending emails:', error);
      return false;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      // Simulate API call to submit review
      await new Promise(resolve => setTimeout(resolve, 2000));

      // Send thank you email
      await sendThankYouEmail(formData.email, formData.name);

      // In a real application, you would:
      // 1. Send the review data to your backend API
      // 2. Store it in a database with 'pending' status
      // 3. Send notification to admin for approval
      // 4. Send thank you email to the client

      console.log('Review submitted:', formData);
      
      setIsSubmitted(true);
      
      // Reset form after successful submission
      setFormData({
        name: '',
        email: '',
        phone: '',
        service: '',
        rating: 0,
        comment: ''
      });

    } catch (error) {
      console.error('Error submitting review:', error);
      alert('There was an error submitting your review. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const isFormValid = () => {
    return formData.name.trim() !== '' &&
           formData.email.trim() !== '' &&
           formData.service !== '' &&
           formData.rating > 0 &&
           formData.comment.trim() !== '';
  };

  if (isSubmitted) {
    return (
      <section className="py-20 bg-white">
        <div className="max-w-4xl mx-auto px-6">
          <div className="text-center bg-green-50 rounded-2xl p-12">
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircleIcon className="w-10 h-10 text-green-600" />
            </div>
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Thank You for Your Review!
            </h2>
            <p className="text-xl text-gray-600 mb-6">
              Your review has been submitted successfully and is now pending approval.
            </p>
            <p className="text-gray-600 mb-8">
              We've sent a thank you email to your provided email address. 
              Your review will be published on our website after it's been reviewed by our team.
            </p>
            <button
              onClick={() => setIsSubmitted(false)}
              className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-8 rounded-xl transition-colors"
            >
              Submit Another Review
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="py-20 bg-white">
      <div className="max-w-4xl mx-auto px-6">
        {/* Header */}
        <div className="text-center mb-12">
          <h2 className="text-3xl lg:text-4xl font-bold text-gray-900 mb-4">
            Share Your Experience
          </h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Your feedback helps us improve our services and helps other patients make informed decisions.
          </p>
        </div>

        {/* Form */}
        <div className="bg-gray-50 rounded-2xl p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Personal Information */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label htmlFor="name" className="block text-sm font-semibold text-gray-700 mb-2">
                  Full Name *
                </label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  required
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                  placeholder="Enter your full name"
                />
              </div>

              <div>
                <label htmlFor="email" className="block text-sm font-semibold text-gray-700 mb-2">
                  Email Address *
                </label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  required
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                  placeholder="Enter your email address"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label htmlFor="phone" className="block text-sm font-semibold text-gray-700 mb-2">
                  Phone Number
                </label>
                <input
                  type="tel"
                  id="phone"
                  name="phone"
                  value={formData.phone}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                  placeholder="Enter your phone number"
                />
              </div>

              <div>
                <label htmlFor="service" className="block text-sm font-semibold text-gray-700 mb-2">
                  Service Received *
                </label>
                <select
                  id="service"
                  name="service"
                  value={formData.service}
                  onChange={handleInputChange}
                  required
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                >
                  <option value="">Select a service</option>
                  {services.map((service) => (
                    <option key={service} value={service}>
                      {service}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Rating */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Overall Rating *
              </label>
              <div className="flex items-center space-x-2">
                {[1, 2, 3, 4, 5].map((rating) => (
                  <button
                    key={rating}
                    type="button"
                    onClick={() => handleRatingClick(rating)}
                    onMouseEnter={() => setHoveredRating(rating)}
                    onMouseLeave={() => setHoveredRating(0)}
                    className="focus:outline-none"
                  >
                    <StarIcon 
                      className={`w-8 h-8 transition-colors ${
                        rating <= (hoveredRating || formData.rating)
                          ? 'text-yellow-400 fill-current' 
                          : 'text-gray-300'
                      }`} 
                    />
                  </button>
                ))}
                <span className="ml-4 text-sm text-gray-600">
                  {formData.rating > 0 && (
                    <>
                      {formData.rating} star{formData.rating !== 1 ? 's' : ''}
                      {formData.rating === 5 && ' - Excellent!'}
                      {formData.rating === 4 && ' - Very Good!'}
                      {formData.rating === 3 && ' - Good'}
                      {formData.rating === 2 && ' - Fair'}
                      {formData.rating === 1 && ' - Poor'}
                    </>
                  )}
                </span>
              </div>
            </div>

            {/* Comment */}
            <div>
              <label htmlFor="comment" className="block text-sm font-semibold text-gray-700 mb-2">
                Your Review *
              </label>
              <textarea
                id="comment"
                name="comment"
                value={formData.comment}
                onChange={handleInputChange}
                required
                rows={6}
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors resize-none"
                placeholder="Please share your experience with our services. Your detailed feedback helps other patients and helps us improve our care."
              />
              <p className="text-sm text-gray-500 mt-2">
                Minimum 10 characters. Please be respectful and honest in your review.
              </p>
            </div>

            {/* Privacy Notice */}
            <div className="bg-blue-50 rounded-xl p-4">
              <p className="text-sm text-blue-800">
                <strong>Privacy Notice:</strong> Your review will be reviewed by our team before being published. 
                We may contact you via the provided email address for verification purposes. 
                Your personal information will be kept confidential and used only for review verification and communication.
              </p>
            </div>

            {/* Submit Button */}
            <div className="text-center">
              <button
                type="submit"
                disabled={!isFormValid() || isSubmitting}
                className={`inline-flex items-center space-x-2 px-8 py-4 rounded-xl font-semibold text-lg transition-all ${
                  isFormValid() && !isSubmitting
                    ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-lg hover:shadow-xl'
                    : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                }`}
              >
                {isSubmitting ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>Submitting Review...</span>
                  </>
                ) : (
                  <>
                    <PaperAirplaneIcon className="w-5 h-5" />
                    <span>Submit Review</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
};

export default ReviewForm;
