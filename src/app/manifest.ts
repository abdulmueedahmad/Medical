import type { MetadataRoute } from 'next';
export default function manifest(): MetadataRoute.Manifest {
 return {name:'Dr. Sharif ENT Clinic',short_name:'ENT Clinic',description:'Clinic information and appointment services',id:'/',start_url:'/',scope:'/',display:'standalone',background_color:'#edf6fa',theme_color:'#123d59',icons:[{src:'/clinic-brand-icon-v2-192.png',sizes:'192x192',type:'image/png',purpose:'any'},{src:'/clinic-brand-icon-v2-512.png',sizes:'512x512',type:'image/png',purpose:'any'},{src:'/clinic-brand-icon-v2-maskable-512.png',sizes:'512x512',type:'image/png',purpose:'maskable'}]};
}
