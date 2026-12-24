import './globals.css';
import { Inter } from 'next/font/google';
import logo from '../../public/logo.png';
import { AuthProvider } from '@/hooks/useAuth';
import { ToastProvider } from '@/components/Toast';
import Navbar from '@/components/Navbar';
import ChatWidget from '@/components/ChatWidget';
import CustomAlertContainer from '@/components/CustomAlert';
import RouteMotion from '@/components/RouteMotion';

const inter = Inter({ subsets: ['latin'], display: 'swap', variable: '--font-inter' });

export const metadata = {
  title: 'GadgetTrustX — Marketplace Gadget Terpercaya Indonesia',
  description: 'Beli & jual smartphone, laptop, dan gadget bekas berkualitas dari seller terverifikasi. Dilengkapi AI valuation, cek IMEI, dan proteksi pembeli.',
  keywords: 'marketplace gadget, jual beli hp bekas, smartphone second, gadget terpercaya, imei checker',
  openGraph: {
    title: 'GadgetTrustX — Marketplace Gadget Terpercaya',
    description: 'Belanja gadget lebih aman dengan seller terverifikasi dan teknologi AI.',
    type: 'website',
  },
  icons: {
    icon: { url: logo.src, type: 'image/png' },
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                var theme = localStorage.getItem('gtx_theme');
                if (theme === 'light') {
                  document.documentElement.classList.add('light');
                } else {
                  document.documentElement.classList.remove('light');
                }
              } catch (e) {}
            `,
          }}
        />
      </head>
      <body className={`${inter.variable} min-h-screen transition-colors duration-300`}>
        <ToastProvider>
          <AuthProvider>
            <CustomAlertContainer />
            <Navbar />
            <main>
              <RouteMotion>
                {children}
              </RouteMotion>
            </main>
            <ChatWidget />
          </AuthProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
