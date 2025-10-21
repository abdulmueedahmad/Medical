"use client";

import { ChatBubbleLeftRightIcon, StarIcon } from '@heroicons/react/24/outline';
import { useReviewsContext } from '../context/ReviewsContext';

const ReviewsHero = () => {
  const { getStats } = useReviewsContext();
  const stats = getStats();
  return (
    <section className="py-20 bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
      <div className="max-w-7xl mx-auto px-6">
        <div className="text-center">
          {/* Icon */}
          <div className="flex justify-center mb-6">
            <div className="w-20 h-20 bg-blue-600 rounded-2xl flex items-center justify-center">
              <ChatBubbleLeftRightIcon className="w-10 h-10 text-white" />
            </div>
          </div>

          {/* Title */}
          <h1 className="text-4xl lg:text-6xl font-bold text-gray-900 mb-6">
            Patient Reviews
          </h1>

          {/* Subtitle */}
          <p className="text-xl lg:text-2xl text-gray-600 max-w-4xl mx-auto mb-8">
            Read what our patients say about their experience with Dr. Sharif's ENT Clinic
            and share your own feedback to help others make informed decisions.
          </p>

          {/* Stats */}
          <div className="flex flex-col sm:flex-row justify-center items-center space-y-4 sm:space-y-0 sm:space-x-8">
            <div className="flex items-center space-x-2">
              <div className="flex items-center">
                {[...Array(5)].map((_, i) => (
                  <StarIcon key={i} className="w-6 h-6 text-yellow-400 fill-current" />
                ))}
              </div>
              <span className="text-lg font-semibold text-gray-700">{stats.averageRating.toFixed(1)}/5 Rating</span>
            </div>
            <div className="text-lg text-gray-600">
              <span className="font-semibold text-blue-600">{stats.totalReviews > 0 ? `${stats.totalReviews}+` : '0'}</span> Happy Patients
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ReviewsHero;
