import type { MetadataRoute } from 'next';
export default function sitemap(): MetadataRoute.Sitemap {
 if(process.env.VERCEL_ENV==='preview')return [];
 return ['/','/patient/about','/clinic-info'].map(path=>({url:'https://www.drsharifentclinic.com'+path}));
}
