import Image from 'next/image';
import { useRouter } from 'next/navigation';

const WhyChooseUs = () => {
  const router = useRouter();

  const handleAboutUsClick = () => {
    router.push('/patient/about');
  };

  return (
    <section className="py-16 bg-white">
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          
          {/* Left Content */}
          <div className="space-y-8">
            <h2 className="text-4xl lg:text-5xl font-bold text-gray-900 leading-tight">
              Why Choose Us?
            </h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* More Experience */}
              <div className="space-y-3">
                <h3 className="text-xl font-bold text-gray-900">More Experience</h3>
                <p className="text-gray-600 text-sm leading-relaxed">
                  Be confident in the treatment plan and the abilities.
                </p>
              </div>
              
              {/* The right answers? */}
              <div className="space-y-3">
                <h3 className="text-xl font-bold text-gray-900">The right answers?</h3>
                <p className="text-gray-600 text-sm leading-relaxed">
                  Get the answers and assurance you deserve with accuracy you can trust.
                </p>
              </div>
              
              {/* Seamless care */}
              <div className="space-y-3">
                <h3 className="text-xl font-bold text-gray-900">Seamless care</h3>
                <p className="text-gray-600 text-sm leading-relaxed">
                  We&apos;re committed to delivering compassionate healthcare.
                </p>
              </div>
              
              {/* Unparalleled expertise */}
              <div className="space-y-3">
                <h3 className="text-xl font-bold text-gray-900">Unparalleled expertise</h3>
                <p className="text-gray-600 text-sm leading-relaxed">
                  Don&apos;t doubt that you are getting the expert care that you deserve.
                </p>
              </div>
            </div>
            
            {/* About Us Button */}
            <div className="pt-4">
              <button 
                onClick={handleAboutUsClick}
                className="bg-transparent border-2 border-gray-300 text-gray-700 font-semibold py-3 px-8 rounded hover:bg-gray-50 transition duration-300"
              >
                About Us
              </button>
            </div>
          </div>
          
          {/* Right Image */}
          <div className="relative">
            <div className="rounded-lg overflow-hidden">
              <Image 
                src="/assets/Choose us.jpg" 
                alt="Why choose Dr.Shrif’s ENT Clinic - Healthcare professional with senior patient"
                width={600}
                height={400}
                className="w-full h-auto object-cover"
              />
            </div>
          </div>
          
        </div>
      </div>
    </section>
  );
};

export default WhyChooseUs;