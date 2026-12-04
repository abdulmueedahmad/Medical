'use client';
import Script from 'next/script';
import {usePathname} from 'next/navigation';
export default function PublicAnalytics(){const path=usePathname();const id=process.env.NEXT_PUBLIC_GOOGLE_ADS_ID;if(!id||!/^AW-[0-9]+$/.test(id)||/^\/(staff|admin|doctor)(\/|$)/.test(path))return null;return <><Script src={`https://www.googletagmanager.com/gtag/js?id=${id}`} strategy="afterInteractive"/><Script id="gtag-init" strategy="afterInteractive">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);} gtag('js',new Date());gtag('config',${JSON.stringify(id)},{send_page_view:false});`}</Script></>}
