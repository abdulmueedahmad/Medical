import type { MetadataRoute } from 'next';
export default function robots(): MetadataRoute.Robots {
 if(process.env.VERCEL_ENV==='preview')return {rules:{userAgent:'*',disallow:'/'}};
 return {rules:{userAgent:'*',allow:'/',disallow:['/api/','/admin','/doctor','/staff','/patient-portal','/patient/online-payment','/clinic-offline.html','/clinic-offline-assets/']},sitemap:'https://www.drsharifentclinic.com/sitemap.xml'};
}
