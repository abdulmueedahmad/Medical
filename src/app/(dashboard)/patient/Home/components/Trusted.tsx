const Trusted = () => {
  return (
    <section className="py-16 bg-white">
      <div className="max-w-7xl mx-auto px-6">
        {/* Header Section */}
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-12">
          {/* Left - Title */}
          <div className="mb-8 lg:mb-0">
            <h2 className="text-4xl lg:text-5xl font-bold text-gray-900">
              Trusted by Professionals
            </h2>
          </div>
          
          {/* Right - Rating */}
          <div className="flex flex-col items-center lg:items-end">
            <p className="text-sm text-gray-600 mb-2">Overall Rating</p>
            <div className="flex items-center space-x-3">
              <span className="text-5xl font-bold text-gray-900">4.9</span>
              <div className="flex items-center">
                {/* 4 full stars */}
                {[...Array(4)].map((_, i) => (
                  <svg key={i} className="w-6 h-6 text-red-500 fill-current" viewBox="0 0 20 20">
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                  </svg>
                ))}
                {/* Half star */}
                <div className="relative">
                  <svg className="w-6 h-6 text-gray-300 fill-current" viewBox="0 0 20 20">
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                  </svg>
                  <div className="absolute inset-0 overflow-hidden" style={{ width: '50%' }}>
                    <svg className="w-6 h-6 text-red-500 fill-current" viewBox="0 0 20 20">
                      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                    </svg>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        {/* Testimonial Quote */}
        <div className="max-w-6xl mx-auto">
          <blockquote className="text-lg lg:text-xl text-gray-700 italic leading-relaxed text-center">
            &quot;As a doctor, I have seen firsthand the positive impact that Health at Home has on patient recovery. Their dedicated team of nurses provides exceptional care, ensuring that my patients receive the medical attention and support they need in the comfort of their own homes. The professionalism and compassion of Health at Home&apos;s staff have significantly contributed to the speedy recovery and overall well-being of my patients. I highly recommend their services for anyone in need of quality home healthcare.&quot;
          </blockquote>
        </div>
      </div>
    </section>
  );
};

export default Trusted;