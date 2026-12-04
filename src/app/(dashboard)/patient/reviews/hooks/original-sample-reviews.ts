import type { Review } from "./useReviews";
// Initial sample reviews
export const initialReviews: Review[] = [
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

