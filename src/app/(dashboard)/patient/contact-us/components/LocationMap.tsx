"use client";

import {
    ArrowTopRightOnSquareIcon,
    BuildingOfficeIcon,
    ClockIcon,
    MapPinIcon,
    PhoneIcon,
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
    "Near Multan General Hospital",
    "Opposite City Park",
    "Close to Main Shopping Center",
    "Adjacent to Pharmacy Plus"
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
          {/* Map Placeholder */}
          <div className="relative">
            <div className="bg-gradient-to-br from-blue-100 to-cyan-100 rounded-2xl h-96 flex items-center justify-center border border-blue-200">
              <div className="text-center">
                <div className="w-20 h-20 bg-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <MapPinIcon className="w-10 h-10 text-white" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">
                  Interactive Map
                </h3>
                <p className="text-gray-600 mb-4">
                  Health at Home Medical Center<br />
                  Multan, Pakistan
                </p>
                <button className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-6 rounded-xl transition-colors">
                  Get Directions
                </button>
              </div>
            </div>
            
            {/* Map overlay with address */}
            <div className="absolute bottom-4 left-4 right-4 bg-white/95 backdrop-blur-sm rounded-xl p-4 border border-white/20">
              <div className="flex items-start space-x-3">
                <div className="w-8 h-8 bg-red-500 rounded-full flex items-center justify-center flex-shrink-0">
                  <MapPinIcon className="w-4 h-4 text-white" />
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900">Health at Home</h4>
                  <p className="text-gray-600 text-sm">
                    Main Healthcare Center, Multan, Pakistan
                  </p>
                </div>
              </div>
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
                  Health at Home Medical Center
                </p>
                <p className="text-gray-600">
                  Main Healthcare Facility<br />
                  Multan, Punjab, Pakistan
                </p>
                <div className="flex items-center space-x-2 text-blue-600">
                  <MapPinIcon className="w-4 h-4" />
                  <span className="text-sm font-medium">View on Google Maps</span>
                </div>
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

            {/* Contact for Directions */}
            <div className="bg-gradient-to-r from-blue-600 to-cyan-600 rounded-2xl p-6 text-white">
              <h3 className="text-lg font-bold mb-2">Need Help Finding Us?</h3>
              <p className="text-blue-100 mb-4 text-sm">
                Contact Us and we'll provide detailed directions to our location.
              </p>
              <a
                href="tel:03356372826"
                className="inline-flex items-center space-x-2 bg-white/20 hover:bg-white/30 text-white font-semibold py-2 px-4 rounded-lg transition-colors backdrop-blur-sm border border-white/20"
              >
                <PhoneIcon className="w-4 h-4" />
                <span>Call for Directions</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default LocationMap;
