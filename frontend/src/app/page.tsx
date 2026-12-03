'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import api from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { ArrowRight, ShieldCheck, Truck, Banknote, Sparkles, CheckCircle2, Package, LayoutDashboard } from 'lucide-react';

interface Category {
  categoryId: number;
  categoryName: String;
  description: string;
}

export default function Home() {
  const { user } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);

  useEffect(() => {
    api.get('/categories')
      .then((res) => setCategories(res.data))
      .catch(() => {
        // Fallback default mockup categories matching SRS
        setCategories([
          { categoryId: 1, categoryName: 'เฟอร์นิเจอร์', description: 'รับซื้อเก้าอี้ โต๊ะ เตียง โซฟา ตู้เสื้อผ้า ของตกแต่งบ้าน' },
          { categoryId: 2, categoryName: 'เครื่องใช้ไฟฟ้า', description: 'รับซื้อตู้เย็น ทีวี เครื่องฟอกอากาศ เครื่องซักผ้า แอร์' },
          { categoryId: 3, categoryName: 'เบ็ดเตล็ด', description: 'รับซื้ออุปกรณ์ไอที ดัมเบล นาฬิกา เครื่องมือช่าง' }
        ]);
      });
  }, []);

  return (
    <div className="space-y-16">
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-900 via-indigo-900 to-slate-900 text-white p-8 sm:p-14 shadow-2xl">
        <div className="absolute -right-20 -top-20 w-96 h-96 bg-blue-500/20 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute -left-20 -bottom-20 w-96 h-96 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none"></div>
        
        <div className="relative z-10 max-w-3xl space-y-6">
          <div className="inline-flex items-center space-x-2 bg-blue-500/20 border border-blue-400/30 text-blue-200 px-3.5 py-1.5 rounded-full text-xs font-semibold tracking-wide backdrop-blur-md">
            <Sparkles className="w-4 h-4 text-blue-300" />
            <span>ยกระดับการซื้อขายสินค้ามือสองให้โปร่งใส</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight">
            รับซื้อของเก่า สินค้ามือสอง <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-300">
              ประเมินราคาตามเกณฑ์กลาง ยุติธรรม
            </span>
          </h1>

          <p className="text-slate-300 text-base sm:text-lg leading-relaxed font-light">
            สะดวก โปร่งใส มีทีมงานผู้เชี่ยวชาญเข้ารับสินค้าถึงบ้านท่าน ตรวจสอบสถานะการประเมินและนัดหมายวันเวลารับสินค้าได้ง่ายผ่านระบบออนไลน์
          </p>

          <div className="flex flex-wrap gap-4 pt-4">
            {user?.role === 'ROLE_ADMIN' ? (
              <Link
                href="/admin/dashboard"
                className="inline-flex items-center space-x-2 bg-blue-600 hover:bg-blue-500 text-white font-semibold px-6 py-3.5 rounded-2xl shadow-lg shadow-blue-600/40 transition-all transform hover:-translate-y-0.5"
              >
                <LayoutDashboard className="w-5 h-5" />
                <span>เข้าสู่แดชบอร์ดแอดมิน</span>
              </Link>
            ) : (
              <Link
                href="/sell"
                className="inline-flex items-center space-x-2 bg-blue-600 hover:bg-blue-500 text-white font-semibold px-6 py-3.5 rounded-2xl shadow-lg shadow-blue-600/40 transition-all transform hover:-translate-y-0.5"
              >
                <span>ลงขายสินค้ามือสอง</span>
                <ArrowRight className="w-5 h-5" />
              </Link>
            )}
            <Link
              href="/categories"
              className="inline-flex items-center space-x-2 bg-white/10 hover:bg-white/20 text-white font-medium px-6 py-3.5 rounded-2xl border border-white/20 backdrop-blur-md transition"
            >
              <span>ดูหมวดหมู่รับซื้อ</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Feature Highlights */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="glass-panel p-6 rounded-2xl space-y-3 border border-slate-200 shadow-sm hover:shadow-md transition">
          <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-xl flex items-center justify-center font-bold">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-slate-800">ประเมินราคาอ้างอิงราคากลาง</h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            กำหนดราคารับซื้อโดยเกณฑ์มาตรฐาน ชัดเจน ยุติธรรม พร้อมประวัติบันทึกการประเมินทุกขั้นตอน
          </p>
        </div>

        <div className="glass-panel p-6 rounded-2xl space-y-3 border border-slate-200 shadow-sm hover:shadow-md transition">
          <div className="w-12 h-12 bg-indigo-100 text-indigo-600 rounded-xl flex items-center justify-center font-bold">
            <Truck className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-slate-800">บริการเข้ารับถึงสถานที่</h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            สามารถนัดหมายวัน เวลา และระบุพิกัดสถานที่ ให้เจ้าหน้าที่เดินทางเข้ารับสินค้าถึงหน้างาน
          </p>
        </div>

        <div className="glass-panel p-6 rounded-2xl space-y-3 border border-slate-200 shadow-sm hover:shadow-md transition">
          <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-xl flex items-center justify-center font-bold">
            <Banknote className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-slate-800">ใบเสร็จธุรกรรมสมบูรณ์</h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            ออกหลักฐานการรับซื้อและใบเสร็จธุรกรรมครบถ้วน ตรวจสอบประวัติรายการย้อนหลังได้ตลอดเวลา
          </p>
        </div>
      </section>

      {/* Categories Preview */}
      <section className="space-y-8">
        <div className="flex justify-between items-end">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">หมวดหมู่สินค้าที่เปิดรับซื้อ</h2>
            <p className="text-slate-500 text-sm mt-1">เลือกดูรายการประเภทสินค้าและเกณฑ์ราคารับซื้อกลาง</p>
          </div>
          <Link href="/categories" className="text-blue-600 hover:text-blue-700 font-semibold text-sm flex items-center space-x-1">
            <span>ดูทั้งหมด</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {categories.map((cat) => (
            <div key={cat.categoryId} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:border-blue-300 hover:shadow-lg transition space-y-4">
              <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center">
                <Package className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">{cat.categoryName}</h3>
                <p className="text-slate-500 text-sm mt-2 line-clamp-2">{cat.description}</p>
              </div>
              <div className="pt-2 border-t border-slate-100 flex justify-between items-center text-xs">
                <span className="text-blue-600 font-medium">เปิดรับซื้อต่อเนื่อง</span>
                {user?.role === 'ROLE_ADMIN' ? (
                  <Link href="/categories" className="text-slate-700 hover:text-blue-600 font-semibold flex items-center space-x-1">
                    <span>ดูรายละเอียด</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                ) : (
                  <Link href={`/sell?category=${cat.categoryId}`} className="text-slate-700 hover:text-blue-600 font-semibold flex items-center space-x-1">
                    <span>ลงขายในหมวดนี้</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Step by Step Process */}
      <section className="bg-white p-8 sm:p-12 rounded-3xl border border-slate-200 shadow-sm space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <h2 className="text-2xl font-bold text-slate-900">ขั้นตอนการขายสินค้ามือสองง่ายๆ 4 ขั้นตอน</h2>
          <p className="text-slate-500 text-sm">กระบวนการรับซื้อตามมาตรฐาน </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="p-5 rounded-2xl bg-slate-50 border border-slate-100 space-y-3 text-center">
            <div className="w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center font-bold text-sm mx-auto">1</div>
            <h4 className="font-bold text-slate-800">กรอกข้อมูลลงขาย</h4>
            <p className="text-xs text-slate-500">เลือกหมวดหมู่ แนบรูปภาพสภาพสินค้าและจำนวนชิ้น</p>
          </div>
          <div className="p-5 rounded-2xl bg-slate-50 border border-slate-100 space-y-3 text-center">
            <div className="w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center font-bold text-sm mx-auto">2</div>
            <h4 className="font-bold text-slate-800">แอดมินประเมินราคา</h4>
            <p className="text-xs text-slate-500">เจ้าหน้าที่คำนวณและเสนอราคาประเมินเบื้องต้นกลับ</p>
          </div>
          <div className="p-5 rounded-2xl bg-slate-50 border border-slate-100 space-y-3 text-center">
            <div className="w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center font-bold text-sm mx-auto">3</div>
            <h4 className="font-bold text-slate-800">ยืนยันวันเวลานัดหมาย</h4>
            <p className="text-xs text-slate-500">สมาชิกเลือกวัน เวลา และสถานที่ให้ร้านเข้ารับสินค้า</p>
          </div>
          <div className="p-5 rounded-2xl bg-slate-50 border border-slate-100 space-y-3 text-center">
            <div className="w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center font-bold text-sm mx-auto">4</div>
            <h4 className="font-bold text-slate-800">ตรวจรับ & ออกใบเสร็จ</h4>
            <p className="text-xs text-slate-500">ยืนยันราคาสุดท้ายหน้างาน ชำระเงิน และออกใบเสร็จ</p>
          </div>
        </div>
      </section>
    </div>
  );
}
