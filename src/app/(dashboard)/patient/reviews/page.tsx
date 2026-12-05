"use client";

import GoogleReviews from './components/GoogleReviews';
import ReviewForm from './components/ReviewForm';
import ReviewsDisplay from './components/ReviewsDisplay';
import ReviewsHero from './components/ReviewsHero';
import { ReviewsProvider } from './context/ReviewsContext';

const ReviewsPage = () => {
  return (
    <ReviewsProvider>
      <div className="min-h-screen bg-white">
        {/* Hero Section */}
        <ReviewsHero />
        
        {/* Reviews Display */}
        <ReviewsDisplay />
        <GoogleReviews />
        
        {/* Review Submission Form */}
        <ReviewForm />
        

      </div>
    </ReviewsProvider>
  );
};

export default ReviewsPage;
