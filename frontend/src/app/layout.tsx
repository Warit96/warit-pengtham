import './globals.css';
import { AuthProvider } from '@/context/AuthContext';
import { NotificationProvider } from '@/context/NotificationContext';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';

export const metadata = {
  title: 'ระบบรับซื้อของเก่า | Second-Hand Goods Purchasing System',
  description: 'ระบบรับซื้อและบริหารจัดการสินค้ามือสองผ่านเว็บไซต์ มหาวิทยาลัยแม่โจ้',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="th">
      <body className="min-h-screen flex flex-col bg-slate-50 antialiased">
        <AuthProvider>
          <NotificationProvider>
            <Navbar />
            <main className="flex-grow max-w-screen-2xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
              {children}
            </main>
            <Footer />
          </NotificationProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
