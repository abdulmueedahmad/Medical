import type { MetadataRoute } from 'next';
export default function manifest(): MetadataRoute.Manifest {
 return {name:'Dr. Sharif ENT Clinic',short_name:'ENT Clinic',description:'Clinic information and appointment services',id:'/',start_url:'/',scope:'/',display:'standalone',background_color:'#edf6fa',theme_color:'#123d59',icons:[{src:'/clinic-icon.svg',sizes:'any',type:'image/svg+xml',purpose:'any'}]};
}
