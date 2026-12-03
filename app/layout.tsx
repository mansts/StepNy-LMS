import type { Metadata } from 'next';
import { Geist, B612, IBM_Plex_Sans } from 'next/font/google';
import '@/styles/stepny-layout.css';
import { LanguageProvider } from '@/context/LanguageContext';
import StepNyHeader from '@/components/StepNyHeader';
import StepNyFooter from '@/components/StepNyFooter';

const geist = Geist({
  subsets: ['latin', 'cyrillic'],
  weight: ['500', '600', '700'],
  variable: '--font-geist',
});

const b612 = B612({
  subsets: ['latin'],
  weight: ['400', '700'],
  variable: '--font-b612',
});

const ibmPlexSans = IBM_Plex_Sans({
  subsets: ['latin', 'cyrillic'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-ibm-plex',
});

export const metadata: Metadata = {
  title: 'LMS - StepNy',
  description: 'Создано для вашего следующего шага',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="ru"
      className={`${geist.variable} ${b612.variable} ${ibmPlexSans.variable}`}
    >
      <body className="stepny-body-shell">
        <LanguageProvider>
          <StepNyHeader />
          <main className="stepny-main-content">{children}</main>
          <StepNyFooter />
        </LanguageProvider>
      </body>
    </html>
  );
}
