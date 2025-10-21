"use client";

import { StarIcon, UserCircleIcon } from '@heroicons/react/24/outline';
import { useState } from 'react';

interface Review {
  id: string;
  name: string;
  rating: number;
  comment: string;
  date: string;
  service: string;
  verified: boolean;
}

const ReviewsDisplay = () => {
  // Sample approved reviews data
  const [reviews] = useState<Review[]>([
    {
      id: "1",
      name: "Sarah Ahmed",
      rating: 5,
      comment: "Excellent service! Dr. Sharif was very professional and explained everything clearly. The clinic is clean and well-organized. Highly recommend for any ENT issues.",
      date: "2024-10-15",
      service: "ENT Consultation",
      verified: true
    },
    {
      id: "2",
      name: "Muhammad Ali",
      rating: 5,
      comment: "Outstanding experience. The doctor was very patient and thorough in his examination. The treatment was effective and I felt much better within days.",
      date: "2024-10-10",
      service: "Throat Treatment",
      verified: true
    },
    {
      id: "3",
      name: "Fatima Khan",
      rating: 4,
      comment: "Good service overall. The appointment was on time and the staff was friendly. Dr. Sharif provided clear instructions for my ear problem.",
      date: "2024-10-08",
      service: "Ear Examination",
      verified: true
    },
    {
      id: "4",
      name: "Ahmed Hassan",
      rating: 5,
      comment: "Exceptional care! The doctor took time to listen to my concerns and provided comprehensive treatment. The clinic environment is very comfortable.",
      date: "2024-10-05",
      service: "Sinus Treatment",
      verified: true
    },
    {
      id: "5",
      name: "Aisha Malik",
      rating: 5,
      comment: "Very satisfied with the treatment. Dr. Sharif is knowledgeable and caring. The follow-up care was excellent and my condition improved significantly.",
      date: "2024-10-01",
      service: "Allergy Treatment",
      verified: true
    },
    {
      id: "6",
      name: "Omar Sheikh",
      rating: 4,
      comment: "Professional service with modern equipment. The doctor explained the procedure well and the treatment was successful. Would recommend to others.",
      date: "2024-09-28",
      service: "Hearing Test",
      verified: true
    }
  ]);

  const [filter, setFilter] = useState<'all' | 5 | 4 | 3 | 2 | 1>('all');

  const filteredReviews = filter === 'all' 
    ? reviews 
    : reviews.filter(review => review.rating === filter);

  const averageRating = reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length;

  const getRatingCounts = () => {
    const counts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    reviews.forEach(review => {
      counts[review.rating as keyof typeof counts]++;
    });
    return counts;
  };

  const ratingCounts = getRatingCounts();

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  return (
    <section className="py-20 bg-gray-50">
      <div className="max-w-7xl mx-auto px-6">
        {/* Header */}
        <div className="text-center mb-12">
          <h2 className="text-3xl lg:text-4xl font-bold text-gray-900 mb-4">
            What Our Patients Say
          </h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Read authentic reviews from our satisfied patients
          </p>
        </div>

        {/* Rating Summary */}
        <div className="bg-white rounded-2xl p-8 shadow-lg mb-12">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Overall Rating */}
            <div className="text-center lg:text-left">
              <div className="flex flex-col lg:flex-row items-center lg:items-start space-y-4 lg:space-y-0 lg:space-x-6">
                <div className="text-center">
                  <div className="text-5xl font-bold text-gray-900 mb-2">
                    {averageRating.toFixed(1)}
                  </div>
                  <div className="flex items-center justify-center mb-2">
                    {[...Array(5)].map((_, i) => (
                      <StarIcon 
                        key={i} 
                        className={`w-6 h-6 ${
                          i < Math.floor(averageRating) 
                            ? 'text-yellow-400 fill-current' 
                            : 'text-gray-300'
                        }`} 
                      />
                    ))}
                  </div>
                  <p className="text-gray-600">Based on {reviews.length} reviews</p>
                </div>
                <div className="flex-1 space-y-2">
                  {[5, 4, 3, 2, 1].map((rating) => (
                    <div key={rating} className="flex items-center space-x-3">
                      <span className="text-sm text-gray-600 w-8">{rating}★</span>
                      <div className="flex-1 bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-yellow-400 h-2 rounded-full" 
                          style={{ 
                            width: `${reviews.length > 0 ? (ratingCounts[rating as keyof typeof ratingCounts] / reviews.length) * 100 : 0}%` 
                          }}
                        ></div>
                      </div>
                      <span className="text-sm text-gray-600 w-8">
                        {ratingCounts[rating as keyof typeof ratingCounts]}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Filter Buttons */}
            <div className="flex flex-col justify-center">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 text-center lg:text-left">
                Filter by Rating
              </h3>
              <div className="flex flex-wrap gap-2 justify-center lg:justify-start">
                <button
                  onClick={() => setFilter('all')}
                  className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                    filter === 'all'
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }`}
                >
                  All Reviews
                </button>
                {[5, 4, 3, 2, 1].map((rating) => (
                  <button
                    key={rating}
                    onClick={() => setFilter(rating as 5 | 4 | 3 | 2 | 1)}
                    className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                      filter === rating
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                    }`}
                  >
                    {rating}★ ({ratingCounts[rating as keyof typeof ratingCounts]})
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Reviews Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredReviews.map((review) => (
            <div key={review.id} className="bg-white rounded-2xl p-6 shadow-lg hover:shadow-xl transition-shadow">
              {/* Rating */}
              <div className="flex items-center space-x-1 mb-4">
                {[...Array(5)].map((_, i) => (
                  <StarIcon 
                    key={i} 
                    className={`w-5 h-5 ${
                      i < review.rating 
                        ? 'text-yellow-400 fill-current' 
                        : 'text-gray-300'
                    }`} 
                  />
                ))}
              </div>

              {/* Comment */}
              <p className="text-gray-700 mb-6 leading-relaxed">
                "{review.comment}"
              </p>

              {/* User Info */}
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                    <UserCircleIcon className="w-6 h-6 text-blue-600" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">{review.name}</p>
                    <p className="text-sm text-gray-600">{review.service}</p>
                  </div>
                </div>
                {review.verified && (
                  <div className="flex items-center space-x-1 bg-green-100 px-2 py-1 rounded-full">
                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                    <span className="text-xs text-green-700 font-medium">Verified</span>
                  </div>
                )}
              </div>

              {/* Date */}
              <div className="mt-4 pt-4 border-t border-gray-100">
                <p className="text-sm text-gray-500">{formatDate(review.date)}</p>
              </div>
            </div>
          ))}
        </div>

        {/* No Reviews Message */}
        {filteredReviews.length === 0 && (
          <div className="text-center py-12">
            <p className="text-xl text-gray-600">No reviews found for the selected rating.</p>
          </div>
        )}
      </div>
    </section>
  );
};

export default ReviewsDisplay;
