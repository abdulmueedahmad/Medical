"use client";

import ReviewForm from './components/ReviewForm';
import ReviewsDisplay from './components/ReviewsDisplay';
import ReviewsHero from './components/ReviewsHero';

const ReviewsPage = () => {
  return (
    <div className="min-h-screen bg-white">
      {/* Hero Section */}
      <ReviewsHero />
      
      {/* Reviews Display */}
      <ReviewsDisplay />
      
      {/* Review Submission Form */}
      <ReviewForm />
    </div>
  );
};

export default ReviewsPage;
