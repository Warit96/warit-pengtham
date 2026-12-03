'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import api from '@/services/api';
import { getStoredSaleRequests } from '@/services/storageService';
import { LayoutDashboard, Package, Clock, Calendar, CheckCircle2, ArrowRight, Layers, FileSpreadsheet } from 'lucide-react';

export default function AdminDashboardPage() {
  const [stats, setStats] = useState({
    totalRequests: 0,
    pendingEstimate: 0,
    activePickups: 0,
    completedPurchases: 0,
  });

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    let allData: any[] = [];
    
    // Get local requests (from demo flow)
    const localRequests = getStoredSaleRequests();

    try {
      const res = await api.get('/admin/sale-requests');
      const apiData = res.data || [];
      
      // Merge API and local data by requestId to avoid duplicates
      const map = new Map();
      apiData.forEach((d: any) => map.set(d.requestId, d));
      localRequests.forEach((d: any) => map.set(d.requestId, d));
      
      allData = Array.from(map.values());
    } catch (e) {
      allData = localRequests;
    }

    setStats({
      totalRequests: allData.length,
      pendingEstimate: allData.filter((r: any) => r.status === 'PENDING_EVALUATION').length,
      activePickups: allData.filter((r: any) => r.status === 'APPOINTMENT_SCHEDULED').length,
      completedPurchases: allData.filter((r: any) => r.status === 'COMPLETED').length,
    });
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm flex justify-between items-center flex-wrap gap-4">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-blue-100 text-blue-700 rounded-xl flex items-center justify-center font-bold">
            <LayoutDashboard className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">แผงควบคุมผู้ดูแลระบบ</h1>
            <p className="text-xs text-slate-500">สรุปภาพรวมคำขอขายสินค้า การประเมินราคา ตารางนัดหมาย และการจัดการสินค้า/หมวดหมู่</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Link
            href="/admin/products"
            className="bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold px-4 py-2.5 rounded-xl transition flex items-center space-x-1.5"
          >
            <Package className="w-4 h-4 text-blue-600" />
            <span>จัดการสินค้า & หมวดหมู่</span>
          </Link>
          <Link
            href="/admin/requests"
            className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition shadow-md shadow-blue-600/20 flex items-center space-x-1.5"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>ดูรายการขอขายทั้งหมด</span>
          </Link>
        </div>
      </div>

      {/* Overview Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-xs font-semibold text-slate-500">คำขอขายทั้งหมด</span>
            <div className="w-8 h-8 bg-blue-50 text-blue-600 rounded-lg flex items-center justify-center">
              <Package className="w-4 h-4" />
            </div>
          </div>
          <h2 className="text-3xl font-black text-slate-900">{stats.totalRequests}</h2>
          <p className="text-xs text-slate-400">รายการเสนอขายในระบบ</p>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-xs font-semibold text-amber-600">รอกำหนดราคาประเมิน</span>
            <div className="w-8 h-8 bg-amber-50 text-amber-600 rounded-lg flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <h2 className="text-3xl font-black text-amber-600">{stats.pendingEstimate}</h2>
          <Link href="/admin/requests" className="text-xs text-blue-600 font-semibold hover:underline flex items-center space-x-1 pt-1">
            <span>ทำรายการประเมินราคา</span>
            <ArrowRight className="w-3 h-3" />
          </Link>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-xs font-semibold text-indigo-600">นัดหมายรอดำเนินการ</span>
            <div className="w-8 h-8 bg-indigo-50 text-indigo-600 rounded-lg flex items-center justify-center">
              <Calendar className="w-4 h-4" />
            </div>
          </div>
          <h2 className="text-3xl font-black text-indigo-600">{stats.activePickups}</h2>
          <Link href="/admin/pickups" className="text-xs text-blue-600 font-semibold hover:underline flex items-center space-x-1 pt-1">
            <span>ดูตารางการเข้ารับ</span>
            <ArrowRight className="w-3 h-3" />
          </Link>
        </div>

        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-xs font-semibold text-emerald-600">รับซื้อเสร็จสมบูรณ์</span>
            <div className="w-8 h-8 bg-emerald-50 text-emerald-600 rounded-lg flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <h2 className="text-3xl font-black text-emerald-600">{stats.completedPurchases}</h2>
          <p className="text-xs text-slate-400">ออกใบเสร็จเรียบร้อยแล้ว</p>
        </div>
      </div>

      {/* Quick Action Navigation Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Link href="/admin/requests" className="bg-white p-6 rounded-3xl border border-slate-200 hover:border-blue-400 hover:shadow-md transition space-y-3">
          <div className="w-10 h-10 bg-blue-100 text-blue-600 rounded-xl flex items-center justify-center font-bold">
            <FileSpreadsheet className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-slate-900 text-lg">รายการขอขาย & ประเมินราคา</h3>
          <p className="text-xs text-slate-500">ตรวจสอบคำขอขายจากลูกค้า กำหนดราคาประเมินเบื้องต้น (View Requests / Estimate Price)</p>
        </Link>

        <Link href="/admin/products" className="bg-white p-6 rounded-3xl border border-slate-200 hover:border-blue-400 hover:shadow-md transition space-y-3">
          <div className="w-10 h-10 bg-indigo-100 text-indigo-600 rounded-xl flex items-center justify-center font-bold">
            <Package className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-slate-900 text-lg">จัดการสินค้าและหมวดหมู่</h3>
          <p className="text-xs text-slate-500">เพิ่ม แก้ไข ดูแลรายการสินค้าหลักและหมวดหมู่สินค้าในระบบ (Manage Products & Categories)</p>
        </Link>

        <Link href="/admin/pickups" className="bg-white p-6 rounded-3xl border border-slate-200 hover:border-blue-400 hover:shadow-md transition space-y-3">
          <div className="w-10 h-10 bg-emerald-100 text-emerald-600 rounded-xl flex items-center justify-center font-bold">
            <Calendar className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-slate-900 text-lg">ตรวจสอบตารางนัดหมาย & ยืนยันราคาหน้างาน</h3>
          <p className="text-xs text-slate-500">ตรวจสอบพิกัดสถานที่ ปรับปรุงราคาสุทธิ และออกใบเสร็จ (View Pickup / Edit Calculate Price)</p>
        </Link>
      </div>
    </div>
  );
}
