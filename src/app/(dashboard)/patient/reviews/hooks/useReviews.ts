import { useState, useCallback } from 'react';

export interface Review {
  id: string;
  name: string;
  rating: number;
  comment: string;
  date: string;
  service: string;
  verified: boolean;
  status: 'pending' | 'approved' | 'rejected';
}

export interface ReviewFormData {
  name: string;
  email: string;
  phone: string;
  service: string;
  rating: number;
  comment: string;
}

// Initial sample reviews
const initialReviews: Review[] = [
  {
    id: "1",
    name: "Sarah Ahmed",
    rating: 5,
    comment: "Excellent service! Dr. Sharif was very professional and explained everything clearly. The clinic is clean and well-organized. Highly recommend for any ENT issues.",
    date: "2024-10-15",
    service: "ENT Consultation",
    verified: true,
    status: 'approved'
  },
  {
    id: "2",
    name: "Muhammad Ali",
    rating: 5,
    comment: "Outstanding experience. The doctor was very patient and thorough in his examination. The treatment was effective and I felt much better within days.",
    date: "2024-10-10",
    service: "Throat Treatment",
    verified: true,
    status: 'approved'
  },
  {
    id: "3",
    name: "Fatima Khan",
    rating: 4,
    comment: "Good service overall. The appointment was on time and the staff was friendly. Dr. Sharif provided clear instructions for my ear problem.",
    date: "2024-10-08",
    service: "Ear Examination",
    verified: true,
    status: 'approved'
  },
  {
    id: "4",
    name: "Ahmed Hassan",
    rating: 5,
    comment: "Exceptional care! The doctor took time to listen to my concerns and provided comprehensive treatment. The clinic environment is very comfortable.",
    date: "2024-10-05",
    service: "Sinus Treatment",
    verified: true,
    status: 'approved'
  },
  {
    id: "5",
    name: "Aisha Malik",
    rating: 5,
    comment: "Very satisfied with the treatment. Dr. Sharif is knowledgeable and caring. The follow-up care was excellent and my condition improved significantly.",
    date: "2024-10-01",
    service: "Allergy Treatment",
    verified: true,
    status: 'approved'
  },
  {
    id: "6",
    name: "Omar Sheikh",
    rating: 4,
    comment: "Professional service with modern equipment. The doctor explained the procedure well and the treatment was successful. Would recommend to others.",
    date: "2024-09-28",
    service: "Hearing Test",
    verified: true,
    status: 'approved'
  }
];

export const useReviews = () => {
  const [reviews, setReviews] = useState<Review[]>(initialReviews);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Get only approved reviews for display
  const approvedReviews = reviews.filter(review => review.status === 'approved');

  // Add a new review
  const addReview = useCallback(async (reviewData: ReviewFormData): Promise<boolean> => {
    setIsSubmitting(true);
    
    try {
      // Simulate API call delay
      await new Promise(resolve => setTimeout(resolve, 2000));

      const newReview: Review = {
        id: Date.now().toString(),
        name: reviewData.name,
        rating: reviewData.rating,
        comment: reviewData.comment,
        date: new Date().toISOString().split('T')[0],
        service: reviewData.service,
        verified: false, // New reviews start as unverified
        status: 'pending' // New reviews need approval
      };

      setReviews(prevReviews => [...prevReviews, newReview]);
      
      // In a real app, you would send this to your backend API
      console.log('Review submitted:', newReview);
      
      return true;
    } catch (error) {
      console.error('Error submitting review:', error);
      return false;
    } finally {
      setIsSubmitting(false);
    }
  }, []);

  // Get review statistics
  const getStats = useCallback(() => {
    const totalReviews = approvedReviews.length;
    const averageRating = totalReviews > 0 
      ? approvedReviews.reduce((sum, review) => sum + review.rating, 0) / totalReviews 
      : 0;
    
    const ratingCounts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    approvedReviews.forEach(review => {
      ratingCounts[review.rating as keyof typeof ratingCounts]++;
    });

    return {
      totalReviews,
      averageRating,
      ratingCounts
    };
  }, [approvedReviews]);

  // Approve a review (admin function)
  const approveReview = useCallback((reviewId: string) => {
    setReviews(prevReviews => 
      prevReviews.map(review => 
        review.id === reviewId 
          ? { ...review, status: 'approved' as const, verified: true }
          : review
      )
    );
  }, []);

  // Get pending reviews (admin function)
  const getPendingReviews = useCallback(() => {
    return reviews.filter(review => review.status === 'pending');
  }, [reviews]);

  return {
    reviews: approvedReviews,
    allReviews: reviews,
    isSubmitting,
    addReview,
    getStats,
    approveReview,
    getPendingReviews
  };
};
