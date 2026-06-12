import '../../styles/globals.css';
import { Inter } from 'next/font/google';
import I18nProvider from '@/component/I18nProvider';

const inter = Inter({ subsets: ['latin'] });

export const metadata = {
  title: 'E-Berthing',
  description: 'Manage your voyage with E-Berthing',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <I18nProvider>
          {children}
        </I18nProvider>
      </body>
    </html>
  );
}