import type { Metadata, Viewport } from 'next';
import {
  Anek_Latin, Anek_Devanagari, Anek_Bangla, Anek_Gujarati, Anek_Gurmukhi,
  Anek_Kannada, Anek_Malayalam, Anek_Odia, Anek_Tamil, Anek_Telugu,
} from 'next/font/google';
import { KeepSaved } from './account/KeepSaved';
import './globals.css';

const latin = Anek_Latin({ subsets: ['latin'], axes: ['wdth'], variable: '--f-latin' });
const deva = Anek_Devanagari({ subsets: ['devanagari'], preload: false, variable: '--f-deva' });
const beng = Anek_Bangla({ subsets: ['bengali'], preload: false, variable: '--f-beng' });
const gujr = Anek_Gujarati({ subsets: ['gujarati'], preload: false, variable: '--f-gujr' });
const guru = Anek_Gurmukhi({ subsets: ['gurmukhi'], preload: false, variable: '--f-guru' });
const knda = Anek_Kannada({ subsets: ['kannada'], preload: false, variable: '--f-knda' });
const mlym = Anek_Malayalam({ subsets: ['malayalam'], preload: false, variable: '--f-mlym' });
const orya = Anek_Odia({ subsets: ['oriya'], preload: false, variable: '--f-orya' });
const taml = Anek_Tamil({ subsets: ['tamil'], preload: false, variable: '--f-taml' });
const telu = Anek_Telugu({ subsets: ['telugu'], preload: false, variable: '--f-telu' });
const fonts = [latin, deva, beng, gujr, guru, knda, mlym, orya, taml, telu].map((f) => f.variable).join(' ');

export const metadata: Metadata = {
  title: { default: 'Overworld', template: '%s · Overworld' },
  description: 'A fitness game played on your own streets.',
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#ffffff' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={fonts}>
      <body>{children}<KeepSaved /></body>
    </html>
  );
}
