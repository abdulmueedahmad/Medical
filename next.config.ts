import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
async headers() { return [
    { source: '/:path*', headers: [{key:'X-Content-Type-Options',value:'nosniff'},{key:'Referrer-Policy',value:'no-referrer'},{key:'X-Frame-Options',value:'SAMEORIGIN'},{key:'Permissions-Policy',value:'camera=(), microphone=(), geolocation=(), payment=()'}] },
    {source:'/manifest.webmanifest',headers:[{key:'Cache-Control',value:'no-cache, must-revalidate'}]},
    ...['/staff','/admin','/doctor','/api/clinic/:action','/patient/book-appointment','/patient/online-payment','/patient/reviews','/patient/contact-us'].map(source=>({source,headers:[{key:'Cache-Control',value:'no-store'},{key:'X-Robots-Tag',value:'noindex, nofollow'}]}))
  ]; },
  serverExternalPackages: ['mongodb'],
  turbopack: {
    root: __dirname,
  },
};

export default nextConfig;
