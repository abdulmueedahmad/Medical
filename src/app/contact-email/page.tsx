import type { Metadata } from 'next';
import ClinicEmail from '@/components/ClinicEmail';
export const metadata: Metadata={title:'Email the clinic',description:'Contact Dr Sharif ENT Clinic using your email application.'};
export default function ContactEmailPage(){return <ClinicEmail/>;}
