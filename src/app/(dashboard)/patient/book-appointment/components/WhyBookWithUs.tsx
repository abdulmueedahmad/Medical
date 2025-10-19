"use client";
import {
  CheckBadgeIcon,
  ClockIcon,
  CurrencyDollarIcon,
  HeartIcon,
  PhoneIcon,
  ShieldCheckIcon,
  StarIcon,
  UserGroupIcon
} from '@heroicons/react/24/outline';
const handleContactUs = () => {
  const phoneNumber = "+923356372826"; // WhatsApp phone number
  const whatsappUrl = `https://wa.me/${phoneNumber.replace(/[^0-9]/g, '')}`;
  window.open(whatsappUrl, '_blank');
};


const WhyBookWithUs = () => {
  const benefits = [
    {
      icon: ShieldCheckIcon,
      title: "Qualified Professionals",
      description: "All our healthcare providers are licensed, certified, and experienced in their respective fields.",
      color: "blue"
    },
    {
      icon: ClockIcon,
      title: "Flexible Scheduling",
      description: "Book appointments at your convenience with same-day availability and 24/7 emergency services.",
      color: "green"
    },
    {
      icon: CurrencyDollarIcon,
      title: "Transparent Pricing",
      description: "No hidden fees. Clear, upfront pricing for all services with multiple payment options available.",
      color: "purple"
    },
    {
      icon: HeartIcon,
      title: "Compassionate Care",
      description: "We prioritize your comfort and well-being with personalized, empathetic healthcare services.",
      color: "red"
    },
    {
      icon: PhoneIcon,
      title: "24/7 Support",
      description: "Round-the-clock customer support and emergency assistance whenever you need it.",
      color: "yellow"
    },
    {
      icon: CheckBadgeIcon,
      title: "Quality Assurance",
      description: "Rigorous quality standards and regular monitoring ensure the best possible care for our patients.",
      color: "indigo"
    }
  ];

  const stats = [
    {
      number: "1000+",
      label: "Happy Patients",
      icon: UserGroupIcon
    },
    {
      number: "98%",
      label: "Satisfaction Rate",
      icon: StarIcon
    },
    {
      number: "24/7",
      label: "Availability",
      icon: ClockIcon
    },
    {
      number: "15+",
      label: "Years Experience",
      icon: ShieldCheckIcon
    }
  ];

  return (
    <section className="py-20 bg-gradient-to-br from-blue-50 to-cyan-50">
      <div className="max-w-7xl mx-auto px-6">

        {/* Header */}
        <div className="text-center mb-16">
          <h2 className="text-4xl font-bold text-gray-900 mb-4">
            Why Choose Health at Home?
          </h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto">
            We're committed to providing exceptional healthcare services that prioritize your comfort,
            convenience, and well-being.
          </p>
        </div>

        {/* Stats Section */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-16">
          {stats.map((stat, index) => (
            <div key={index} className="text-center bg-white rounded-2xl p-6 shadow-lg">
              <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center mx-auto mb-4">
                <stat.icon className="w-6 h-6 text-blue-600" />
              </div>
              <div className="text-3xl font-bold text-gray-900 mb-2">{stat.number}</div>
              <div className="text-gray-600 font-medium">{stat.label}</div>
            </div>
          ))}
        </div>

        {/* Benefits Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {benefits.map((benefit, index) => (
            <div key={index} className="bg-white rounded-2xl p-8 shadow-lg hover:shadow-xl transition-shadow">
              <div className={`w-16 h-16 bg-${benefit.color}-100 rounded-2xl flex items-center justify-center mb-6`}>
                <benefit.icon className={`w-8 h-8 text-${benefit.color}-600`} />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-4">{benefit.title}</h3>
              <p className="text-gray-600 leading-relaxed">{benefit.description}</p>
            </div>
          ))}
        </div>

        {/* Testimonial Section */}
        <div className="mt-20 bg-white rounded-3xl p-8 md:p-12 shadow-xl">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
            <div>
              <div className="flex items-center space-x-1 mb-4">
                {[...Array(5)].map((_, i) => (
                  <StarIcon key={i} className="w-6 h-6 text-yellow-400 fill-current" />
                ))}
              </div>
              <blockquote className="text-xl text-gray-700 italic mb-6">
                "This clinic has been a blessing for our family. The doctor is professional,
                compassionate, and always attentive to our needs.
                I highly recommend their services to anyone seeking quality and reliable medical care."
              </blockquote>
              <div className="flex items-center space-x-4">
                <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                  <UserGroupIcon className="w-6 h-6 text-blue-600" />
                </div>
                <div>
                  <p className="font-semibold text-gray-900">Fatima Ahmed</p>
                  <p className="text-gray-600">Satisfied Patient</p>
                </div>
              </div>
            </div>
            <div className="text-center lg:text-right">
              <div className="inline-flex items-center space-x-2 bg-green-100 text-green-800 px-6 py-3 rounded-full font-semibold">
                <CheckBadgeIcon className="w-5 h-5" />
                <span>Trusted by 500+ Families</span>
              </div>
            </div>
          </div>
        </div>

        {/* CTA Section */}
        <div className="text-center mt-16">
          <h3 className="text-2xl font-bold text-gray-900 mb-4">
            Ready to Experience Quality Healthcare?
          </h3>
          <p className="text-gray-600 mb-8 max-w-2xl mx-auto">
            Join hundreds of satisfied patients who trust us with their healthcare needs.
            Book your appointment today and experience the difference.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button
              onClick={handleContactUs}
              className="bg-white hover:bg-gray-50 text-blue-600 font-semibold py-4 px-8 rounded-xl border-2 border-blue-200 transition-colors"
            >
              Book Appointment Now
            </button>
            {/* <button className="bg-white border-2 border-blue-600 text-blue-600 hover:bg-blue-50 font-semibold py-4 px-8 rounded-xl transition-colors">
              Call: 0335 6372826
            </button> */}
          </div>
        </div>
      </div>
    </section>
  );
};

export default WhyBookWithUs;
