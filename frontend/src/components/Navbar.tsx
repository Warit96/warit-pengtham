'use client';

import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { ShoppingBag, LogOut, User, PlusCircle, Calendar, PackageCheck, LayoutDashboard } from 'lucide-react';
import NotificationBell from '@/components/NotificationBell';

export default function Navbar() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  const handleLogout = () => {
    logout();
    router.push('/');
  };

  return (
    <nav className="sticky top-0 z-50 glass-panel border-b border-slate-200/80 shadow-sm">
      <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          <div className="flex items-center space-x-3">
            <Link href="/" className="flex items-center space-x-2 text-blue-700 font-bold text-xl tracking-tight">
              <div className="p-2 bg-blue-600 text-white rounded-xl shadow-md shadow-blue-500/20">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <span>ระบบรับซื้อของเก่า</span>
            </Link>
          </div>

          <div className="hidden md:flex items-center space-x-2">
            <Link
              href="/categories"
              className={`inline-flex items-center px-4 py-2 rounded-xl text-sm font-medium transition ${
                pathname === '/categories'
                  ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/30 font-semibold'
                  : 'text-slate-600 hover:text-blue-600 hover:bg-slate-50'
              }`}
            >
              หมวดหมู่รับซื้อ
            </Link>

            {user?.role === 'ROLE_MEMBER' && (
              <>
                <Link
                  href="/sell"
                  className={`inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl text-sm font-medium transition ${
                    pathname === '/sell'
                      ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/30 font-semibold'
                      : 'text-slate-600 hover:text-blue-600 hover:bg-slate-50'
                  }`}
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>ลงขายสินค้า</span>
                </Link>
                <Link
                  href="/member/requests"
                  className={`inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl text-sm font-medium transition ${
                    pathname?.startsWith('/member')
                      ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/30 font-semibold'
                      : 'text-slate-600 hover:text-blue-600 hover:bg-slate-50'
                  }`}
                >
                  <PackageCheck className="w-4 h-4" />
                  <span>รายการลงขายของฉัน</span>
                </Link>
              </>
            )}

            {user?.role === 'ROLE_ADMIN' && (
              <>
                <Link
                  href="/admin/dashboard"
                  className={`inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl text-sm font-medium transition ${
                    pathname === '/admin/dashboard'
                      ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/30 font-semibold'
                      : 'text-slate-600 hover:text-blue-600 hover:bg-slate-50'
                  }`}
                >
                  <LayoutDashboard className="w-4 h-4" />
                  <span>แดชบอร์ดแอดมิน</span>
                </Link>
                <Link
                  href="/admin/requests"
                  className={`inline-flex items-center px-4 py-2 rounded-xl text-sm font-medium transition ${
                    pathname?.startsWith('/admin/requests')
                      ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/30 font-semibold'
                      : 'text-slate-600 hover:text-blue-600 hover:bg-slate-50'
                  }`}
                >
                  รายการขอขายทั้งหมด
                </Link>
                <Link
                  href="/admin/pickups"
                  className={`inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl text-sm font-medium transition ${
                    pathname?.startsWith('/admin/pickups')
                      ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/30 font-semibold'
                      : 'text-slate-600 hover:text-blue-600 hover:bg-slate-50'
                  }`}
                >
                  <Calendar className="w-4 h-4" />
                  <span>ตารางนัดหมาย</span>
                </Link>
              </>
            )}
          </div>

          <div className="flex items-center space-x-2 sm:space-x-3">
            {user ? (
              <div className="flex items-center space-x-2 sm:space-x-3">
                {/* รูปกระดิ่งรับแจ้งเตือนสำหรับ Admin และ Customer */}
                <NotificationBell />

                <span className="text-xs sm:text-sm font-medium text-slate-700 bg-slate-100 px-3 py-1.5 rounded-full flex items-center space-x-1 border border-slate-200">
                  <User className="w-3.5 h-3.5 text-blue-600" />
                  <span className="max-w-[120px] truncate">{user.name}</span>
                </span>
                <button
                  onClick={handleLogout}
                  className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                  title="ออกจากระบบ"
                >
                  <LogOut className="w-5 h-5" />
                </button>
              </div>
            ) : (
              <div className="flex items-center space-x-2">
                <Link
                  href="/login"
                  className="text-slate-700 hover:text-blue-600 px-3 py-2 rounded-xl text-sm font-medium transition"
                >
                  เข้าสู่ระบบ
                </Link>
                <Link
                  href="/register"
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl text-sm font-medium transition shadow-md shadow-blue-600/20"
                >
                  สมัครสมาชิก
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
