'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import api from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { UserPlus, CheckCircle, AlertCircle, ArrowLeft, ShieldCheck, Sparkles, HeartHandshake } from 'lucide-react';

export default function RegisterPage() {
  const router = useRouter();
  const { login } = useAuth();

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phoneNumber: '',
    password: '',
  });

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  // Regex สำหรับตรวจสอบภาษาไทยเท่านั้น (ก-๙ สระ วรรณยุกต์ และเว้นวรรค)
  const thaiRegex = /^[\u0E00-\u0E7F]+(\s[\u0E00-\u0E7F]+)*$/;

  // กรองเอาเฉพาะภาษาไทยและเว้นวรรคเท่านั้น ถ้ามีภาษาอังกฤษ ตัวเลข หรืออักขระพิเศษ จะพิมพ์ไม่ติด
  const handleThaiInput = (field: 'firstName' | 'lastName', value: string) => {
    const thaiOnly = value.replace(/[^\u0E00-\u0E7F\s]/g, '');
    setFormData((prev) => ({ ...prev, [field]: thaiOnly }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const trimmedFirstName = formData.firstName.trim();
    const trimmedLastName = formData.lastName.trim();

    // ตรวจสอบชื่อ (ภาษาไทยเท่านั้น)
    if (!trimmedFirstName) {
      setError('กรุณากรอกชื่อ');
      return;
    }
    if (!thaiRegex.test(trimmedFirstName)) {
      setError('ชื่อต้องเป็นภาษาไทยเท่านั้น');
      return;
    }
    if (trimmedFirstName.length < 2 || trimmedFirstName.length > 50) {
      setError('ชื่อต้องมีความยาวระหว่าง 2 ถึง 50 ตัวอักษร');
      return;
    }

    // ตรวจสอบนามสกุล (ภาษาไทยเท่านั้น)
    if (!trimmedLastName) {
      setError('กรุณากรอกนามสกุล');
      return;
    }
    if (!thaiRegex.test(trimmedLastName)) {
      setError('นามสกุลต้องเป็นภาษาไทยเท่านั้น');
      return;
    }
    if (trimmedLastName.length < 2 || trimmedLastName.length > 50) {
      setError('นามสกุลต้องมีความยาวระหว่าง 2 ถึง 50 ตัวอักษร');
      return;
    }

    // ตรวจสอบเบอร์โทรศัพท์
    const phoneRegex = /^(06|07|08|09)\d{8}$/;
    if (!phoneRegex.test(formData.phoneNumber)) {
      setError('เบอร์โทรศัพท์ต้องเป็นตัวเลข 10 หลัก ขึ้นต้นด้วย 06, 07, 08 หรือ 09 เท่านั้น');
      return;
    }

    // ตรวจสอบรหัสผ่าน (ตัวเลข 4-20 หลัก)
    const pwdRegex = /^[0-9]{4,20}$/;
    if (!pwdRegex.test(formData.password)) {
      setError('รหัสผ่านต้องเป็นตัวเลข 4 - 20 หลักเท่านั้น');
      return;
    }

    setLoading(true);

    try {
      const payload = {
        ...formData,
        firstName: trimmedFirstName,
        lastName: trimmedLastName,
      };

      const res = await api.post('/auth/register', payload);
      setSuccess('สมัครสมาชิกสำเร็จเรียบร้อยแล้ว!');
      login(res.data);

      setTimeout(() => {
        router.push('/sell');
      }, 1800);
    } catch (err: any) {
      const errorMsg =
        err.response?.data?.message || 'เกิดข้อผิดพลาดในการลงทะเบียน กรุณาลองใหม่อีกครั้ง';
      setError(errorMsg);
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

      {/* Card รวม: ฝั่งซ้ายรูปภาพเฟอร์นิเจอร์อันเดิม + ฝั่งขวาฟอร์มสมัครสมาชิก สูงเท่ากันพอดี */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden grid grid-cols-1 md:grid-cols-2">
        {/* ===== ฝั่งซ้าย: รูปภาพอันเก่า (เฟอร์นิเจอร์) ขนาดเท่ากับกล่องสมัคร ===== */}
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
                ให้ของเก่าของคุณ<br />
                <span className="text-blue-300">มีคุณค่าอีกครั้ง</span>
              </h2>
              <p className="mt-3 text-slate-200 text-xs sm:text-sm leading-relaxed">
                เสนอขายสินค้ามือสองผ่านระบบออนไลน์ง่ายๆ ปลอดภัย โปร่งใส ได้ราคาที่เป็นธรรม พร้อมทีมงานดูแลทุกขั้นตอน
              </p>
            </div>
          </div>

          {/* ด้านล่าง: จุดเด่น */}
          <div className="relative z-10 pt-6 border-t border-white/15">
            <div className="flex flex-wrap items-center gap-4 text-xs text-blue-200">
              <div className="flex items-center space-x-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>ตรวจสอบน่าเชื่อถือ</span>
              </div>
              <div className="flex items-center space-x-1.5">
                <HeartHandshake className="w-4 h-4 text-blue-300 shrink-0" />
                <span>บริการรับถึงที่</span>
              </div>
            </div>
          </div>
        </div>

        {/* ===== ฝั่งขวา: ฟอร์มสมัครสมาชิก ===== */}
        <div className="p-8 sm:p-10 space-y-6 flex flex-col justify-center">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-2xl flex items-center justify-center mx-auto font-bold">
              <UserPlus className="w-6 h-6" />
            </div>
            <h1 className="text-2xl font-bold text-slate-900">สมัครสมาชิก</h1>
            <p className="text-xs text-slate-500">กรอกข้อมูลเพื่อลงสมัครสมาชิกและลงขายสินค้ามือสอง</p>
          </div>

          {error && (
            <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-2xl text-xs flex items-start space-x-2">
              <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-sm flex items-center space-x-3 shadow-sm animate-pulse">
              <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center shrink-0">
                <CheckCircle className="w-5 h-5 text-emerald-600" />
              </div>
              <div>
                <p className="font-semibold text-emerald-900">สมัครสมาชิกสำเร็จ!</p>
                <p className="text-xs text-emerald-700">ยินดีต้อนรับเข้าสู่ระบบ กำลังนำท่านไปหน้าหลัก...</p>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} autoComplete="off" className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-medium text-slate-700 mb-1">ชื่อ (ภาษาไทยเท่านั้น) *</label>
                <input
                  type="text"
                  required
                  autoComplete="off"
                  placeholder="สมชาย"
                  value={formData.firstName}
                  onChange={(e) => handleThaiInput('firstName', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition"
                />
                <p className="text-[11px] text-slate-400 mt-1">พิมพ์ได้เฉพาะภาษาไทย</p>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">นามสกุล (ภาษาไทยเท่านั้น) *</label>
                <input
                  type="text"
                  required
                  autoComplete="off"
                  placeholder="ใจดี"
                  value={formData.lastName}
                  onChange={(e) => handleThaiInput('lastName', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition"
                />
                <p className="text-[11px] text-slate-400 mt-1">พิมพ์ได้เฉพาะภาษาไทย</p>
              </div>
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">อีเมล *</label>
              <input
                type="email"
                required
                autoComplete="off"
                placeholder="somchai@gmail.com"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">เบอร์โทรศัพท์ (10 หลักขึ้นต้น 06/07/08/09) *</label>
              <input
                type="tel"
                required
                maxLength={10}
                autoComplete="off"
                placeholder="0812345678"
                value={formData.phoneNumber}
                onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">รหัสผ่าน (ตัวเลข [0-9] 4-20 หลัก) *</label>
              <input
                type="password"
                required
                autoComplete="new-password"
                placeholder="••••••"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading || !!success}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-2xl transition shadow-lg shadow-blue-600/30 disabled:opacity-50 mt-4"
            >
              {success ? '✓ สมัครสมาชิกสำเร็จแล้ว' : loading ? 'กำลังลงทะเบียน...' : 'สมัครสมาชิก'}
            </button>
          </form>

          <div className="text-center text-xs text-slate-500 pt-2 border-t border-slate-100">
            มีบัญชีอยู่แล้ว?{' '}
            <Link href="/login" className="text-blue-600 font-semibold hover:underline">
              เข้าสู่ระบบที่นี่
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
