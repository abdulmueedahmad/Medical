"use client";
import AppointmentForm from './components/AppointmentForm';
import BookingHero from './components/BookingHero';
import BookingProcess from './components/BookingProcess';
import ServiceSelection from './components/ServiceSelection';
import WhyBookWithUs from './components/WhyBookWithUs';

const BookAppointmentPage = () => {
  return (
    <div className="min-h-screen bg-white">
      {/* Hero Section */}
      <BookingHero />
      
      {/* Service Selection */}
      <ServiceSelection />
      
      {/* Main Booking Form */}
      <AppointmentForm />
      
      {/* Why Book With Us */}
      <WhyBookWithUs />
      
      {/* Booking Process */}
      <BookingProcess />
    </div>
  );
};

export default BookAppointmentPage;
