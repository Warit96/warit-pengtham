'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import api from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { LogIn, AlertCircle, ArrowLeft, Sparkles, ShieldCheck, HeartHandshake } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await api.post('/auth/login', { email, password });
      login(res.data);

      if (res.data.role === 'ROLE_ADMIN') {
        router.push('/admin/dashboard');
      } else {
        router.push('/sell');
      }
    } catch (err: any) {
      // Fallback for Demo accounts if backend is offline or initial setup
      if (email === 'admin@system.com' && password === 'adminsecure99') {
        const demoAdmin = {
          token: 'demo-admin-token-xyz',
          userId: 1,
          email: 'admin@system.com',
          name: 'Admin User',
          role: 'ROLE_ADMIN' as const,
        };
        login(demoAdmin);
        router.push('/admin/dashboard');
        return;
      } else if (email === 'somchai.m@email.com' && password === '12345') {
        const demoMember = {
          token: 'demo-member-token-xyz',
          userId: 1,
          email: 'somchai.m@email.com',
          name: 'สมชาย ใจดี',
          role: 'ROLE_MEMBER' as const,
        };
        login(demoMember);
        router.push('/sell');
        return;
      }
      
      setError(err.response?.data?.message || 'อีเมลหรือรหัสผ่านไม่ถูกต้อง');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto my-6 space-y-4">
      {/* ปุ่มย้อนกลับ */}
      <div>
        <Link
          href="/"
          className="inline-flex items-center space-x-1.5 text-slate-600 hover:text-blue-600 text-sm font-medium transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>ย้อนกลับไปหน้าหลัก</span>
        </Link>
      </div>

      {/* Card รวม: ฝั่งซ้ายรูปภาพเฟอร์นิเจอร์ + ฝั่งขวาฟอร์มเข้าสู่ระบบ สูงเท่ากันพอดี */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden grid grid-cols-1 md:grid-cols-2">
        {/* ===== ฝั่งซ้าย: รูปภาพอันเก่า (เฟอร์นิเจอร์) ขนาดเท่ากับกล่องเข้าสู่ระบบ ===== */}
        <div className="relative min-h-[380px] md:min-h-full flex flex-col justify-between p-8 sm:p-10 text-white overflow-hidden bg-slate-900">
          {/* รูปภาพจริงจาก Unsplash */}
          <img
            src="https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=1200&auto=format&fit=crop&q=80"
            alt="Second-hand furniture"
            className="absolute inset-0 w-full h-full object-cover"
          />

          {/* Gradient Overlay สีกรมท่า-น้ำเงินให้ข้อความอ่านง่าย ชัดเจน */}
          <div className="absolute inset-0 bg-gradient-to-br from-blue-950/90 via-blue-900/80 to-slate-950/85" />

          {/* ด้านบน: ป้ายกำกับระบบ */}
          <div className="relative z-10 space-y-4">
            <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-blue-500/30 border border-blue-400/40 text-blue-200 text-xs font-medium backdrop-blur-sm">
              <Sparkles className="w-3.5 h-3.5 text-blue-300" />
              <span>ระบบรับซื้อสินค้ามือสอง</span>
            </span>

            <div>
              <h2 className="text-3xl font-bold leading-tight">
                ยินดีต้อนรับ<br />
                <span className="text-blue-300">กลับสู่ระบบ</span>
              </h2>
              <p className="mt-3 text-slate-200 text-xs sm:text-sm leading-relaxed">
                เข้าสู่ระบบเพื่อจัดการคำขอเสนอขาย ตรวจสอบสถานะการประเมินราคา และยืนยันการนัดหมายเข้ารับสินค้า
              </p>
            </div>
          </div>

          {/* ด้านล่าง: จุดเด่น */}
          <div className="relative z-10 pt-6 border-t border-white/15">
            <div className="flex flex-wrap items-center gap-4 text-xs text-blue-200">
              <div className="flex items-center space-x-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>ความปลอดภัยสูง</span>
              </div>
              <div className="flex items-center space-x-1.5">
                <HeartHandshake className="w-4 h-4 text-blue-300 shrink-0" />
                <span>บริการประทับใจ</span>
              </div>
            </div>
          </div>
        </div>

        {/* ===== ฝั่งขวา: ฟอร์มเข้าสู่ระบบ ===== */}
        <div className="p-8 sm:p-10 space-y-6 flex flex-col justify-center">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-2xl flex items-center justify-center mx-auto font-bold">
              <LogIn className="w-6 h-6" />
            </div>
            <h1 className="text-2xl font-bold text-slate-900">เข้าสู่ระบบ</h1>
            <p className="text-xs text-slate-500">กรุณากรอกอีเมลและรหัสผ่านเพื่อเข้าใช้งาน</p>
          </div>

          {error && (
            <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-2xl text-xs flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 text-sm" autoComplete="off">
            <div>
              <label className="block font-medium text-slate-700 mb-1">อีเมล *</label>
              <input
                type="email"
                required
                placeholder="example@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="new-password"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">รหัสผ่าน *</label>
              <input
                type="password"
                required
                placeholder="••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-2xl transition shadow-lg shadow-blue-600/30 disabled:opacity-50 mt-2"
            >
              {loading ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบ'}
            </button>
          </form>

          <div className="text-center text-xs text-slate-500 pt-2 border-t border-slate-100">
            ยังไม่มีบัญชีสมาชิก?{' '}
            <Link href="/register" className="text-blue-600 font-semibold hover:underline">
              สมัครสมาชิกใหม่
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
