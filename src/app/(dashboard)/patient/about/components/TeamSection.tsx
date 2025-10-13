import React from 'react';
import Image from 'next/image';

const TeamSection = () => {
  const teamMembers = [
    {
      name: "Dr. Sarah Ahmed",
      role: "Co-Founder & Chief Medical Officer",
      specialization: "Internal Medicine & Geriatrics",
      experience: "15+ years",
      description: "Leading expert in home healthcare with extensive experience in geriatric care and chronic disease management.",
      image: "/assets/doctor.jpg", // Using existing image
      credentials: ["MBBS", "FCPS Internal Medicine", "Geriatrics Specialist"],
      achievements: ["Founded Health at Home", "Published 20+ research papers", "Healthcare Excellence Award 2023"]
    },
    {
      name: "Dr. Muhammad Hassan",
      role: "Co-Founder & Medical Director",
      specialization: "ENT & Emergency Medicine",
      experience: "12+ years",
      description: "Specialist in ENT disorders and emergency medical care, pioneering home-based specialized treatments.",
      image: "/assets/doctor.jpg", // Using existing image
      credentials: ["MBBS", "FCPS ENT", "Emergency Medicine Certified"],
      achievements: ["ENT Innovation Award", "Emergency Care Excellence", "Community Health Leader"]
    },
    {
      name: "Dr. Fatima Khan",
      role: "Senior Physician",
      specialization: "Family Medicine & Pediatrics",
      experience: "10+ years",
      description: "Dedicated family physician specializing in pediatric care and preventive medicine for all age groups.",
      image: "/assets/doctor.jpg", // Using existing image
      credentials: ["MBBS", "FCPS Family Medicine", "Pediatric Care Certified"],
      achievements: ["Family Care Excellence", "Pediatric Health Advocate", "Patient Choice Award"]
    },
    {
      name: "Nurse Aisha Malik",
      role: "Head of Nursing Services",
      specialization: "Critical Care & Home Nursing",
      experience: "8+ years",
      description: "Experienced nursing professional leading our home care team with expertise in critical and post-operative care.",
      image: "/assets/doctor.jpg", // Using existing image
      credentials: ["BSN", "Critical Care Certified", "Home Health Specialist"],
      achievements: ["Nursing Excellence Award", "Patient Care Champion", "Team Leadership Recognition"]
    }
  ];

  return (
    <section className="py-20 bg-gradient-to-br from-gray-50 to-blue-50">
      <div className="max-w-7xl mx-auto px-6">
        
        {/* Section Header */}
        <div className="text-center mb-16">
          <span className="inline-block px-4 py-2 bg-blue-100 text-blue-700 rounded-full text-sm font-semibold mb-4">
            Meet Our Team
          </span>
          <h2 className="text-4xl lg:text-5xl font-bold text-gray-900 mb-6">
            Expert Healthcare 
            <span className="text-blue-600"> Professionals</span>
          </h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            Our dedicated team of qualified doctors, nurses, and specialists are committed to providing 
            exceptional care in the comfort of your home
          </p>
        </div>

        {/* Team Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-16">
          {teamMembers.map((member, index) => (
            <div 
              key={index}
              className="bg-white rounded-3xl p-8 shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2 border border-gray-100"
            >
              {/* Header with Image and Basic Info */}
              <div className="flex items-start space-x-6 mb-6">
                <div className="relative flex-shrink-0">
                  <div className="w-24 h-24 rounded-2xl overflow-hidden shadow-lg">
                    <Image
                      src={member.image}
                      alt={member.name}
                      width={96}
                      height={96}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="absolute -bottom-2 -right-2 w-8 h-8 bg-green-500 rounded-full flex items-center justify-center">
                    <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                </div>
                
                <div className="flex-1">
                  <h3 className="text-2xl font-bold text-gray-900 mb-1">{member.name}</h3>
                  <p className="text-blue-600 font-semibold mb-2">{member.role}</p>
                  <div className="flex items-center space-x-4 text-sm text-gray-600">
                    <span className="flex items-center">
                      <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
                      </svg>
                      {member.specialization}
                    </span>
                  </div>
                  <div className="flex items-center mt-2 text-sm text-gray-600">
                    <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    {member.experience}
                  </div>
                </div>
              </div>

              {/* Description */}
              <p className="text-gray-600 leading-relaxed mb-6">
                {member.description}
              </p>

              {/* Credentials */}
              <div className="mb-4">
                <h4 className="text-sm font-semibold text-gray-900 mb-2">Credentials:</h4>
                <div className="flex flex-wrap gap-2">
                  {member.credentials.map((credential, credIndex) => (
                    <span 
                      key={credIndex}
                      className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium"
                    >
                      {credential}
                    </span>
                  ))}
                </div>
              </div>

              {/* Achievements */}
              <div>
                <h4 className="text-sm font-semibold text-gray-900 mb-2">Key Achievements:</h4>
                <ul className="space-y-1">
                  {member.achievements.map((achievement, achIndex) => (
                    <li key={achIndex} className="flex items-center text-sm text-gray-600">
                      <div className="w-1.5 h-1.5 bg-green-500 rounded-full mr-2"></div>
                      {achievement}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>

        {/* Team Stats */}
        <div className="bg-white rounded-3xl p-8 shadow-xl border border-gray-100">
          <div className="text-center mb-8">
            <h3 className="text-2xl font-bold text-gray-900 mb-2">Our Team by Numbers</h3>
            <p className="text-gray-600">The qualified professionals that make our services possible</p>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            <div className="text-center">
              <div className="text-3xl font-bold text-blue-600 mb-2">15+</div>
              <div className="text-sm text-gray-600">Doctors</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-green-600 mb-2">25+</div>
              <div className="text-sm text-gray-600">Nurses</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-purple-600 mb-2">10+</div>
              <div className="text-sm text-gray-600">Specialists</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-orange-600 mb-2">5+</div>
              <div className="text-sm text-gray-600">Support Staff</div>
            </div>
          </div>
        </div>

        {/* Join Our Team CTA */}
        <div className="mt-16 text-center">
          <div className="bg-gradient-to-r from-blue-600 to-green-600 rounded-3xl p-8 text-white">
            <h3 className="text-3xl font-bold mb-4">Join Our Healthcare Team</h3>
            <p className="text-xl opacity-90 mb-6 max-w-2xl mx-auto">
              We're always looking for passionate healthcare professionals to join our mission of bringing quality care to homes
            </p>
            <button className="bg-white text-blue-600 hover:bg-gray-100 font-semibold py-3 px-8 rounded-xl transition-colors shadow-lg">
              View Career Opportunities
            </button>
          </div>
        </div>

      </div>
    </section>
  );
};

export default TeamSection;
