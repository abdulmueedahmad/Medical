import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
async headers() { return [
    { source: '/:path*', headers: [{key:'X-Content-Type-Options',value:'nosniff'},{key:'Referrer-Policy',value:'no-referrer'},{key:'X-Frame-Options',value:'DENY'},{key:'Content-Security-Policy',value:"base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'"},{key:'Strict-Transport-Security',value:'max-age=31536000'},{key:'Permissions-Policy',value:'camera=(), microphone=(), geolocation=(), payment=()'}] },
    ...['/manifest.webmanifest','/sw.js'].map(source=>({source,headers:[{key:'Cache-Control',value:'no-cache, must-revalidate'}]})),
    ...['/staff','/staff/:path*','/admin','/admin/:path*','/doctor','/doctor/:path*','/api/:path*','/patient-portal','/patient-portal/:path*','/patient/book-appointment','/patient/online-payment','/patient/reviews','/patient/contact-us'].map(source=>({source,headers:[{key:'Cache-Control',value:'no-store'},{key:'X-Robots-Tag',value:'noindex, nofollow'}]}))
  ]; },
  serverExternalPackages: ['mongodb'],
  turbopack: {
    root: __dirname,
  },
};

export default nextConfig;
