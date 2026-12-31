import type { Metadata } from 'next';
import PatientPortal from './PatientPortal';

export const metadata:Metadata={title:'Private patient portal',description:'Check a clinic appointment or view doctor-approved information.',robots:{index:false,follow:false}};
export default function Page(){return <PatientPortal/>}
