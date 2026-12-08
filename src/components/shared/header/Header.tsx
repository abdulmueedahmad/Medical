'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';

const Header = () => {
  const [isServicesOpen, setIsServicesOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isMobileServicesOpen, setIsMobileServicesOpen] = useState(false);
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const navigationItems = [
    { name: 'Home', href: '/patient' },
    { name: 'About Us', href: '/patient/about' },
    {
      name: 'Our Services',
      href: '/patient/services',
      hasDropdown: true,
      dropdownItems: [
        { name: 'Clinical Care', href: '/patient/services/clinical-care' },
        { name: 'Medical Consultation', href: '/patient/services/consultation' },
        { name: 'Health Monitoring', href: '/patient/services/monitoring' }
      ]
    },
    { name: 'Surgeries & Prices', href: '/patient/surgeries' },
    { name: 'Reviews', href: '/patient/reviews' },
    { name: 'Book Appointment', href: '/patient/book-appointment' },
    { name: 'Online Payment', href: '/patient/online-payment' },
    { name: 'Contact us', href: '/patient/contact-us' },
    { name: 'Staff Login', href: '/staff' }
  ];

  return (
    <header className="bg-white shadow-md sticky top-0 z-50">
      {/* Top contact bar */}
      <div className="bg-gradient-to-r from-green-600 to-emerald-600">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-3">
            {/* Tagline - Hidden on mobile */}
            <div className="hidden md:block text-white text-sm font-medium">
              Committed to Caring for You - Your Trusted Healthcare Partner
            </div>
            
            {/* Contact info - Responsive layout */}
            <div className="flex items-center space-x-3 sm:space-x-6 ml-auto">
              <a
                href="tel:03356372826"
                className="flex items-center space-x-1 sm:space-x-2 text-white hover:text-green-100 transition-colors duration-200"
              >
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                </svg>
                <span className="text-xs sm:text-sm font-medium">0335 6372826</span>
              </a>
              <a
                href="https://mail.google.com/mail/?view=cm&fs=1&to=drnhm920@gmail.com"
                target="_blank"
                rel="noopener noreferrer"
                className="hidden sm:flex items-center space-x-2 text-white hover:text-green-100 transition-colors duration-200"
              >
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
                <span className="text-sm font-medium">drnhm920@gmail.com</span>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Main header */}
      <div className="bg-white border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            {/* Logo */}
            <div className="flex items-center">
              <a href="/" className="flex items-center space-x-3 group">
                <div className="relative transform transition-transform duration-300 group-hover:scale-105">
                  <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl overflow-hidden shadow-lg">
                    <Image
                      src="/assets/logo.jpg"
                      alt="Medical Clinic Logo"
                      width={56}
                      height={56}
                      className="w-full h-full object-cover"
                      priority
                      quality={100}
                      unoptimized
                    />
                  </div>
                </div>
              </a>
            </div>

            {/* Desktop Navigation */}
            <nav className="hidden xl:flex items-center gap-1">
              {navigationItems.map((item) => (
                <div key={item.name} className="relative">
                  {item.hasDropdown ? (
                    <div
                      className="relative"
                      onMouseEnter={() => setIsServicesOpen(true)}
                      onMouseLeave={() => setIsServicesOpen(false)}
                    >
                      <button
                        aria-expanded={isServicesOpen} onClick={() => setIsServicesOpen(v=>!v)} className="flex items-center space-x-1 px-2.5 py-2 text-gray-700 whitespace-nowrap hover:text-green-600 hover:bg-green-50 rounded-lg font-medium transition-all duration-200"
                      >
                        <span>{item.name}</span>
                        <svg className={`h-4 w-4 transition-transform duration-200 ${isServicesOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </button>

                      {/* Dropdown */}
                      {isClient && isServicesOpen && (
                        <div className="absolute top-full left-0 pt-2 z-50">
                          <div className="w-64 bg-white rounded-xl shadow-xl border border-gray-100 py-2 overflow-hidden">
                            {item.dropdownItems?.map((dropdownItem) => (
                              <a
                                key={dropdownItem.name}
                                href={dropdownItem.href}
                                className="block px-4 py-3 text-sm text-gray-700 hover:bg-green-50 hover:text-green-600 transition-all duration-200 border-l-4 border-transparent hover:border-green-600"
                              >
                                <div className="font-medium">{dropdownItem.name}</div>
                              </a>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <a
                      href={item.href}
                      className="px-2.5 py-2 text-gray-700 hover:text-green-600 hover:bg-green-50 rounded-lg font-medium transition-all duration-200 inline-block whitespace-nowrap"
                    >
                      {item.name}
                    </a>
                  )}
                </div>
              ))}
            </nav>

            {/* Mobile menu button */}
            <button 
              aria-label="Toggle navigation" aria-expanded={isMobileMenuOpen} onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="xl:hidden p-2.5 text-gray-600 hover:text-green-600 hover:bg-green-50 rounded-lg transition-all duration-200"
            >
              {isMobileMenuOpen ? (
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              ) : (
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Navigation Menu */}
      {isClient && isMobileMenuOpen && (
        <div className="xl:hidden max-h-[calc(100dvh-7rem)] overflow-y-auto bg-white border-b border-gray-200 shadow-lg">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 space-y-2">
            {navigationItems.map((item) => (
              <div key={item.name}>
                {item.hasDropdown ? (
                  <div>
                    <button
                      onClick={() => setIsMobileServicesOpen(!isMobileServicesOpen)}
                      className="w-full flex items-center justify-between px-4 py-3 text-gray-700 hover:text-green-600 hover:bg-green-50 rounded-lg font-medium transition-all duration-200"
                    >
                      <span>{item.name}</span>
                      <svg 
                        className={`h-5 w-5 transition-transform duration-200 ${isMobileServicesOpen ? 'rotate-180' : ''}`} 
                        fill="none" 
                        stroke="currentColor" 
                        viewBox="0 0 24 24"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>
                    
                    {/* Mobile Dropdown Items */}
                    {isMobileServicesOpen && (
                      <div className="ml-4 mt-2 space-y-1">
                        {item.dropdownItems?.map((dropdownItem) => (
                          <a
                            key={dropdownItem.name}
                            href={dropdownItem.href}
                            className="block px-4 py-2.5 text-sm text-gray-600 hover:text-green-600 hover:bg-green-50 rounded-lg transition-all duration-200 border-l-2 border-transparent hover:border-green-600"
                          >
                            {dropdownItem.name}
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <a
                    href={item.href}
                    className="block px-4 py-3 text-gray-700 hover:text-green-600 hover:bg-green-50 rounded-lg font-medium transition-all duration-200"
                  >
                    {item.name}
                  </a>
                )}
              </div>
            ))}
            
            {/* Mobile Email Link */}
            <a
              href="https://mail.google.com/mail/?view=cm&fs=1&to=drnhm920@gmail.com"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center space-x-2 px-4 py-3 text-gray-700 hover:text-green-600 hover:bg-green-50 rounded-lg transition-all duration-200 sm:hidden"
            >
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
              <span className="text-sm font-medium">Email Us</span>
            </a>
          </div>
        </div>
      )}
    </header>
  );
};

export default Header;