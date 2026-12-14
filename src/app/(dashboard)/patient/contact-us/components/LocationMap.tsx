"use client";

import {
  ArrowTopRightOnSquareIcon,
  BuildingOfficeIcon,
  ClockIcon,
  MapPinIcon,
  TruckIcon
} from '@heroicons/react/24/outline';

const LocationMap = () => {
  const directions = [
    {
      icon: TruckIcon,
      method: "By Car",
      description: "Free parking available on-site",
      time: "15-20 minutes from city center"
    },
    {
      icon: ArrowTopRightOnSquareIcon,
      method: "Public Transport",
      description: "Bus routes 12, 15, 23 stop nearby",
      time: "25-30 minutes from main station"
    },
    {
      icon: ClockIcon,
      method: "Walking",
      description: "Accessible walkways and ramps",
      time: "5 minutes from nearest bus stop"
    }
  ];

  const landmarks = [
    "Near Multan Nishtar Hospital",
    
    "Close to Multan MRI"
  ];

  return (
    <section className="py-20 bg-white">
      <div className="max-w-7xl mx-auto px-6">
        <div className="text-center mb-12">
          <h2 className="text-4xl font-bold text-gray-900 mb-4">
            Visit Our Location
          </h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Find us easily in the heart of Multan. Our healthcare center is
            conveniently located with easy access and ample parking.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          {/* Interactive Google Map */}
          <div className="relative">
            <div className="rounded-2xl overflow-hidden h-96 border border-gray-200 shadow-lg">
              <iframe
                src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3448.236670235165!2d71.4520558!3d30.2017919!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x393b330031a88fa7%3A0x689e8f2831c320fa!2sDr%20Sharif%20Shahid%20Endoscopic%20ENT%20Head%20%26%20Neck%20Surgery%20Clinic!5e0!3m2!1sen!2s!4v1764095113662!5m2!1sen!2s"
                width="100%"
                height="100%"
                style={{ border: 0 }}
                allowFullScreen
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                title="Dr. Sharif’s ENT Clinic Location - Multan, Pakistan"
              ></iframe>
            </div>
          </div>

          {/* Location Details */}
          <div className="space-y-8">
            {/* Address Card */}
            <div className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-2xl p-6 border border-blue-100">
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center">
                  <BuildingOfficeIcon className="w-5 h-5 text-white" />
                </div>
                <h3 className="text-xl font-bold text-gray-900">Our Address</h3>
              </div>

              <div className="space-y-3">
                <p className="text-gray-800 font-medium">
                  Dr. Sharif’s ENT Clinic
                </p>
                <p className="text-gray-600">
                  Main Healthcare Facility<br />
                  Multan, Punjab, Pakistan
                </p>
                <a
                  href="https://g.page/r/CfogwzEoj55oEBM"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center space-x-2 text-blue-600 hover:text-blue-700 transition-colors"
                >
                  <MapPinIcon className="w-4 h-4" />
                  <span className="text-sm font-medium">View on Google Maps</span>
                </a>
              </div>
            </div>

            {/* Transportation Options */}
            <div>
              <h3 className="text-xl font-bold text-gray-900 mb-6">
                How to Reach Us
              </h3>
              <div className="space-y-4">
                {directions.map((direction, index) => (
                  <div key={index} className="bg-white rounded-xl p-4 border border-gray-200 hover:border-blue-300 hover:shadow-md transition-all duration-300">
                    <div className="flex items-start space-x-4">
                      <div className="w-10 h-10 bg-gray-100 rounded-xl flex items-center justify-center">
                        <direction.icon className="w-5 h-5 text-gray-600" />
                      </div>
                      <div className="flex-1">
                        <h4 className="font-semibold text-gray-900 mb-1">
                          {direction.method}
                        </h4>
                        <p className="text-gray-600 text-sm mb-1">
                          {direction.description}
                        </p>
                        <p className="text-blue-600 text-sm font-medium">
                          {direction.time}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Nearby Landmarks */}
            <div className="bg-green-50 rounded-2xl p-6 border border-green-100">
              <h3 className="text-xl font-bold text-gray-900 mb-4">
                Nearby Landmarks
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {landmarks.map((landmark, index) => (
                  <div key={index} className="flex items-center space-x-2">
                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                    <span className="text-gray-700 text-sm">{landmark}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default LocationMap;