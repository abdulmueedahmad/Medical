
const OurStory = () => {
  return (
    <section className="py-20 bg-white">
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">

          {/* Left Content */}
          <div className="space-y-8">
            <div className="space-y-4">
              <span className="inline-block px-4 py-2 bg-green-100 text-green-700 rounded-full text-sm font-semibold">
                Our Journey
              </span>
              <h2 className="text-4xl lg:text-5xl font-bold text-gray-900 leading-tight">
                A Story of
                <span className="text-green-600"> Compassion</span> and
                <span className="text-blue-600"> Innovation</span>
              </h2>
            </div>

            <div className="space-y-6 text-gray-600 leading-relaxed">
              <p className="text-lg">
                The clinic was founded from a simple yet powerful realization: many patients in Multan struggled to access quality
                healthcare due to mobility challenges,
                demanding schedules, and the inconvenience of frequent hospital visits.This inspired the creation of a more
                patient-focused clinic one designed to make quality medical care accessible,
                comfortable, and reliable for everyone.
              </p>

              <p>
                Founded in 2024 by Dr. Muhammad Sharif Shahid, a dedicated and experienced physician, the clinic was established with a clear
                vision — to create a more patient-centered approach to healthcare.Dr.Sharif aimed to make medical care more accessible,
                personal, and compassionate, ensuring that every patient receives the attention and treatment they deserve in a comfortable clinical
                environment.
              </p>

              <p>
                What started as a small clinic with just three healthcare providers has grown into
                Multan's leading ENT healthcare service, serving thousands of families across the city
                and surrounding areas.
              </p>
            </div>

            <div className="flex items-center space-x-6 pt-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">2024</div>
                <div className="text-sm text-gray-600">Founded</div>
              </div>
              <div className="w-px h-12 bg-gray-300"></div>
              {/* <div className="text-center">
                <div className="text-2xl font-bold text-green-600">50+</div>
                <div className="text-sm text-gray-600">Team Members</div>
              </div>
              <div className="w-px h-12 bg-gray-300"></div>
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-600">15+</div>
                <div className="text-sm text-gray-600">Specialties</div>
              </div> */}
            </div>
          </div>

          {/* Right Timeline */}
          <div className="relative">
            <div className="space-y-8">

              {/* Timeline Item 1 */}
              <div className="flex items-start space-x-4">
                <div className="flex-shrink-0 w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                  <div className="w-6 h-6 bg-blue-600 rounded-full"></div>
                </div>
                <div className="flex-1">
                  <div className="bg-white rounded-xl p-6 shadow-lg border border-gray-100">
                    <div className="text-sm text-blue-600 font-semibold mb-2">2013 - The Beginning</div>
                    <h3 className="font-bold text-gray-900 mb-2">Foundation & First Steps</h3>
                    <p className="text-gray-600 text-sm">
                      Started with a vision to make quality ENT care accessible for everyone. 
                      Our first clinic began by offering specialized treatments and consultations for 
                      patients struggling with ear, nose, and throat conditions.
                    </p>
                  </div>
                </div>
              </div>

              {/* Timeline Item 2 */}
              <div className="flex items-start space-x-4">
                <div className="flex-shrink-0 w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                  <div className="w-6 h-6 bg-green-600 rounded-full"></div>
                </div>
                <div className="flex-1">
                  <div className="bg-white rounded-xl p-6 shadow-lg border border-gray-100">
                    <div className="text-sm text-green-600 font-semibold mb-2">2017 - Expansion</div>
                    <h3 className="font-bold text-gray-900 mb-2">Specialized Services Launch</h3>
                    <p className="text-gray-600 text-sm">
                      Introduced specialized ENT treatments, advanced diagnostic testing, and hearing assessments.
Expanded services to include comprehensive care for ear, nose, and throat conditions under expert supervision.
                    </p>
                  </div>
                </div>
              </div>

              {/* Timeline Item 3 */}
              <div className="flex items-start space-x-4">
                <div className="flex-shrink-0 w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center">
                  <div className="w-6 h-6 bg-purple-600 rounded-full"></div>
                </div>
                <div className="flex-1">
                  <div className="bg-white rounded-xl p-6 shadow-lg border border-gray-100">
                    <div className="text-sm text-purple-600 font-semibold mb-2">2020 - Digital Innovation</div>
                    <h3 className="font-bold text-gray-900 mb-2">Telemedicine Integration</h3>
                    <p className="text-gray-600 text-sm">
                      Launched online consultation services and digital health monitoring.
                      Adapted quickly to provide safe healthcare during the pandemic.
                    </p>
                  </div>
                </div>
              </div>

              {/* Timeline Item 4 */}
              <div className="flex items-start space-x-4">
                <div className="flex-shrink-0 w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center">
                  <div className="w-6 h-6 bg-orange-600 rounded-full"></div>
                </div>
                <div className="flex-1">
                  <div className="bg-white rounded-xl p-6 shadow-lg border border-gray-100">
                    <div className="text-sm text-orange-600 font-semibold mb-2">2024 - Present</div>
                    <h3 className="font-bold text-gray-900 mb-2">Leading Healthcare Provider</h3>
                    <p className="text-gray-600 text-sm">
                      Now serving 15000+ patients annually with comprehensive healthcare services,
                      emergency care, and preventive health programs across Multan.
                    </p>
                  </div>
                </div>
              </div>

            </div>

            {/* Connecting Line */}
            <div className="absolute left-6 top-6 bottom-6 w-px bg-gradient-to-b from-blue-200 via-green-200 via-purple-200 to-orange-200"></div>
          </div>

        </div>
      </div>
    </section>
  );
};

export default OurStory;
