"use client";

import ReviewForm from './components/ReviewForm';
import ReviewsDisplay from './components/ReviewsDisplay';
import ReviewsHero from './components/ReviewsHero';
import AdminReviewPanel from './components/AdminReviewPanel';
import { ReviewsProvider } from './context/ReviewsContext';

const ReviewsPage = () => {
  return (
    <ReviewsProvider>
      <div className="min-h-screen bg-white">
        {/* Hero Section */}
        <ReviewsHero />
        
        {/* Reviews Display */}
        <ReviewsDisplay />
        
        {/* Review Submission Form */}
        <ReviewForm />
        
        {/* Admin Panel (for demonstration) */}
        <AdminReviewPanel />
      </div>
    </ReviewsProvider>
  );
};

export default ReviewsPage;
