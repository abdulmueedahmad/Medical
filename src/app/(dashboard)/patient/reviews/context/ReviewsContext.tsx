"use client";

import React, { createContext, useContext, ReactNode } from 'react';
import { useReviews, Review, ReviewFormData } from '../hooks/useReviews';

interface ReviewsContextType {
  reviews: Review[];
  allReviews: Review[];
  isSubmitting: boolean;
  addReview: (reviewData: ReviewFormData) => Promise<boolean>;
  getStats: () => {
    totalReviews: number;
    averageRating: number;
    ratingCounts: { 5: number; 4: number; 3: number; 2: number; 1: number; };
  };
  approveReview: (reviewId: string) => void;
  getPendingReviews: () => Review[];
}

const ReviewsContext = createContext<ReviewsContextType | undefined>(undefined);

interface ReviewsProviderProps {
  children: ReactNode;
}

export const ReviewsProvider: React.FC<ReviewsProviderProps> = ({ children }) => {
  const reviewsHook = useReviews();

  return (
    <ReviewsContext.Provider value={reviewsHook}>
      {children}
    </ReviewsContext.Provider>
  );
};

export const useReviewsContext = () => {
  const context = useContext(ReviewsContext);
  if (context === undefined) {
    throw new Error('useReviewsContext must be used within a ReviewsProvider');
  }
  return context;
};
