'use client';

const HomeMap = () => {
  return (
    <section className="py-12 bg-white">
      <div className="max-w-7xl mx-auto px-6">
        <h2 className="text-3xl font-bold text-gray-900 mb-4">Our Location</h2>
        <div className="rounded-2xl overflow-hidden h-72 border border-gray-200 shadow-sm">
          <iframe
            src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3448.236670235165!2d71.4520558!3d30.2017919!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x393b330031a88fa7%3A0x689e8f2831c320fa!2sDr%20Sharif%20Shahid%20Endoscopic%20ENT%20Head%20%26%20Neck%20Surgery%20Clinic!5e0!3m2!1sen!2s!4v1764095113662!5m2!1sen!2s"
            width="100%"
            height="100%"
            style={{ border: 0 }}
            allowFullScreen
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            title="Clinic Location Map"
          ></iframe>
        </div>
        <div className="mt-3">
          <a
            href="https://g.page/r/CfogwzEoj55oEBM"
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 hover:text-blue-700 text-sm font-medium"
          >
            Get Directions
          </a>
        </div>
      </div>
    </section>
  );
};

export default HomeMap;
