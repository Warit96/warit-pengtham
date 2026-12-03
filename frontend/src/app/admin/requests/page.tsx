'use client';

import { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import api from '@/services/api';
import { getStoredSaleRequests, SavedSaleRequest } from '@/services/storageService';
import {
  FileSpreadsheet,
  Clock,
  CheckCircle2,
  Calendar,
  ArrowRight,
  ArrowLeft,
  User,
  Filter,
  Search,
  X,
  Layers,
  Tag,
  Package,
  ChevronDown,
} from 'lucide-react';

export default function AdminSaleRequestsPage() {
  const [requests, setRequests] = useState<SavedSaleRequest[]>([]);
  const [categories, setCategories] = useState<{ categoryId: number; categoryName: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);

    // ดึงหมวดหมู่สินค้าจากระบบ
    try {
      const catRes = await api.get('/categories');
      if (catRes.data && catRes.data.length > 0) {
        setCategories(catRes.data);
      }
    } catch (e) {
      setCategories([
        { categoryId: 1, categoryName: 'เฟอร์นิเจอร์' },
        { categoryId: 2, categoryName: 'เครื่องใช้ไฟฟ้า' },
        { categoryId: 3, categoryName: 'เบ็ดเตล็ด' },
      ]);
    }

    const stored = getStoredSaleRequests();
    if (stored && stored.length > 0) {
      setRequests(stored);
      setLoading(false);
      return;
    }

    try {
      const res = await api.get('/admin/sale-requests');
      if (res.data && res.data.length > 0) {
        setRequests(res.data);
        setLoading(false);
        return;
      }
    } catch (e) {
      // Fallback
    }
    setLoading(false);
  };

  // รวบรวมตัวเลือกหมวดหมู่ทั้งหมดทั้งจาก Master Data และคำขอที่ลงทะเบียนเข้ามา
  const categoryOptions = useMemo(() => {
    const map = new Map<string, { id?: number; name: string }>();
    categories.forEach((c) => {
      if (c.categoryName) {
        map.set(c.categoryName, { id: c.categoryId, name: c.categoryName });
      }
    });

    requests.forEach((req) => {
      req.items?.forEach((item) => {
        const catName = item.product?.category?.categoryName;
        if (catName && !map.has(catName)) {
          map.set(catName, {
            id: item.product?.category?.categoryId,
            name: catName,
          });
        }
      });
    });

    return Array.from(map.values());
  }, [categories, requests]);

  // คำนวณจำนวนคำขอตามหมวดหมู่ (โดยอิงจาก statusFilter ปัจจุบัน)
  const getCategoryCount = (catName: string) => {
    const statusFiltered =
      statusFilter === 'ALL'
        ? requests
        : requests.filter((r) => r.status === statusFilter);

    if (catName === 'ALL') return statusFiltered.length;
    return statusFiltered.filter((req) =>
      req.items?.some((item) => item.product?.category?.categoryName === catName)
    ).length;
  };

  // กรองรายการคำขอตามสถานะ หมวดหมู่ และคำค้นหา
  const filtered = useMemo(() => {
    // ลำดับความสำคัญของสถานะ: PENDING_EVALUATION ขึ้นก่อน
    const statusPriority: Record<string, number> = {
      PENDING_EVALUATION: 0,
      ESTIMATED: 1,
      APPOINTMENT_SCHEDULED: 2,
      COMPLETED: 3,
      CANCELLED: 4,
    };

    return requests
      .filter((req) => {
        const matchesStatus = statusFilter === 'ALL' || req.status === statusFilter;

        const matchesCategory =
          selectedCategory === 'ALL' ||
          req.items?.some(
            (item) => item.product?.category?.categoryName === selectedCategory
          );

        const matchesSearch =
          !searchQuery.trim() ||
          String(req.requestId).includes(searchQuery.trim()) ||
          (req.memberName &&
            req.memberName.toLowerCase().includes(searchQuery.toLowerCase().trim())) ||
          (req.memberEmail &&
            req.memberEmail.toLowerCase().includes(searchQuery.toLowerCase().trim())) ||
          req.items?.some(
            (item) =>
              item.product?.productName
                ?.toLowerCase()
                .includes(searchQuery.toLowerCase().trim()) ||
              item.product?.category?.categoryName
                ?.toLowerCase()
                .includes(searchQuery.toLowerCase().trim())
          );

        return matchesStatus && matchesCategory && matchesSearch;
      })
      .sort((a, b) => {
        // เรียงตามวันที่ลงขายล่าสุด (requestDate DESC) หากวันเดียวกันเรียงตาม requestId ล่าสุด DESC
        const dateA = new Date(a.requestDate || '').getTime();
        const dateB = new Date(b.requestDate || '').getTime();
        if (dateB !== dateA) {
          return dateB - dateA;
        }
        return (b.requestId || 0) - (a.requestId || 0);
      });
  }, [requests, statusFilter, selectedCategory, searchQuery]);

  const getCategoryBadgeClass = (name?: string) => {
    if (!name) return 'bg-slate-100 text-slate-700 border-slate-200';
    if (name.includes('เฟอร์นิเจอร์')) return 'bg-indigo-50 text-indigo-700 border-indigo-200';
    if (name.includes('เครื่องใช้ไฟฟ้า')) return 'bg-sky-50 text-sky-700 border-sky-200';
    if (name.includes('เบ็ดเตล็ด')) return 'bg-amber-50 text-amber-700 border-amber-200';
    return 'bg-blue-50 text-blue-700 border-blue-200';
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      {/* ปุ่มย้อนกลับ */}
      <div>
        <Link
          href="/admin/dashboard"
          className="inline-flex items-center space-x-1.5 text-slate-600 hover:text-blue-600 text-sm font-medium transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>ย้อนกลับไปหน้าแดชบอร์ด</span>
        </Link>
      </div>

      <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm space-y-5">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-blue-100 text-blue-600 rounded-xl flex items-center justify-center font-bold">
            <FileSpreadsheet className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">รายการประเมินราคาสินค้าที่สมาชิกลงขาย</h1>
            <p className="text-xs text-slate-500">ตรวจสอบคำขอเสนอขายสินค้าจากสมาชิกทั้งหมดในระบบเพื่อนำไปประเมินต่อ</p>
          </div>
        </div>

        {/* Filter Row: Search + Status Dropdown + Category Dropdown */}
        <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row gap-3">

          {/* ช่องค้นหา */}
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="ค้นหารหัสคำขอ, ผู้ส่ง, หรือชื่อสินค้า..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-8 py-2.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-slate-50/60 transition"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Dropdown กรองสถานะ */}
          <div className="relative">
            <Filter className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="appearance-none w-full sm:w-56 pl-8 pr-8 py-2.5 text-xs font-medium rounded-xl border border-slate-200 bg-slate-50/60 text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition cursor-pointer"
            >
              <option value="ALL">ทุกสถานะ ({requests.length})</option>
              <option value="PENDING_EVALUATION">รอประเมินราคา ({requests.filter((r) => r.status === 'PENDING_EVALUATION').length})</option>
              <option value="ESTIMATED">ประเมินราคาแล้ว ({requests.filter((r) => r.status === 'ESTIMATED').length})</option>
              <option value="APPOINTMENT_SCHEDULED">รอนัดหมายเข้ารับ ({requests.filter((r) => r.status === 'APPOINTMENT_SCHEDULED').length})</option>
              <option value="COMPLETED">เสร็จสมบูรณ์ ({requests.filter((r) => r.status === 'COMPLETED').length})</option>
            </select>
          </div>

          {/* Dropdown กรองหมวดหมู่ */}
          <div className="relative">
            <Tag className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="appearance-none w-full sm:w-48 pl-8 pr-8 py-2.5 text-xs font-medium rounded-xl border border-slate-200 bg-slate-50/60 text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition cursor-pointer"
            >
              <option value="ALL">ทุกหมวดหมู่ ({getCategoryCount('ALL')})</option>
              {categoryOptions.map((cat) => (
                <option key={cat.name} value={cat.name}>
                  {cat.name} ({getCategoryCount(cat.name)})
                </option>
              ))}
            </select>
          </div>

        </div>

        {/* Active Filter Badge Summary */}
        {(statusFilter !== 'ALL' || selectedCategory !== 'ALL') && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-400 font-medium">กำลังกรอง:</span>
            {statusFilter !== 'ALL' && (
              <span className="inline-flex items-center gap-1.5 bg-blue-50 text-blue-700 border border-blue-200 text-xs font-semibold px-3 py-1 rounded-full">
                <Filter className="w-3 h-3" />
                {statusFilter === 'PENDING_EVALUATION' && 'รอประเมินราคา'}
                {statusFilter === 'ESTIMATED' && 'ประเมินราคาแล้ว'}
                {statusFilter === 'APPOINTMENT_SCHEDULED' && 'รอนัดหมายเข้ารับ'}
                {statusFilter === 'COMPLETED' && 'เสร็จสมบูรณ์'}
                <button type="button" onClick={() => setStatusFilter('ALL')} className="ml-0.5 text-blue-400 hover:text-blue-700">
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {selectedCategory !== 'ALL' && (
              <span className="inline-flex items-center gap-1.5 bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-semibold px-3 py-1 rounded-full">
                <Tag className="w-3 h-3" />
                {selectedCategory}
                <button type="button" onClick={() => setSelectedCategory('ALL')} className="ml-0.5 text-indigo-400 hover:text-indigo-700">
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            <button
              type="button"
              onClick={() => { setStatusFilter('ALL'); setSelectedCategory('ALL'); setSearchQuery(''); }}
              className="text-xs text-slate-500 hover:text-slate-700 underline underline-offset-2"
            >
              ล้างทั้งหมด
            </button>
          </div>
        )}
      </div>

      {/* Requests Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-400 text-sm">กำลังโหลดข้อมูลคำขอ...</div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <Package className="w-12 h-12 text-slate-300 mx-auto" />
            <p className="text-slate-600 text-sm font-medium">ไม่พบรายการคำขอขายสินค้าที่ตรงกับเงื่อนไขการค้นหา</p>
            <p className="text-xs text-slate-400">
              ลองเปลี่ยนสถานะ ล้างการเลือกหมวดหมู่ ({selectedCategory}) หรือล้างคำค้นหา
            </p>
            {(selectedCategory !== 'ALL' || statusFilter !== 'ALL' || searchQuery) && (
              <button
                onClick={() => {
                  setSelectedCategory('ALL');
                  setStatusFilter('ALL');
                  setSearchQuery('');
                }}
                className="mt-2 inline-flex items-center px-4 py-2 text-xs font-semibold rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
              >
                ล้างตัวกรองทั้งหมด
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filtered.map((req) => (
              <div key={req.requestId} className="p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 hover:bg-slate-50 transition">
                <div className="space-y-1.5 flex-1">
                  <div className="flex items-center flex-wrap gap-2">
                    <span className="font-bold text-slate-900 text-base">คำขอขาย #{req.requestId}</span>
                    <span className="text-xs text-slate-400">({req.requestDate})</span>
                    {req.status === 'PENDING_EVALUATION' && (
                      <span className="text-[11px] font-semibold bg-amber-50 text-amber-700 px-2 py-0.5 rounded-full border border-amber-200">
                        รอประเมินราคา
                      </span>
                    )}
                    {req.status === 'ESTIMATED' && (
                      <span className="text-[11px] font-semibold bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full border border-blue-200">
                        ประเมินราคาแล้ว
                      </span>
                    )}
                    {req.status === 'APPOINTMENT_SCHEDULED' && (
                      <span className="text-[11px] font-semibold bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-full border border-indigo-200">
                        รอนัดหมายเข้ารับ
                      </span>
                    )}
                    {req.status === 'COMPLETED' && (
                      <span className="text-[11px] font-semibold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full border border-emerald-200">
                        เสร็จสมบูรณ์
                      </span>
                    )}
                  </div>

                  <div className="flex items-center space-x-2 text-xs text-slate-600 pt-0.5">
                    <User className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                    <span>ผู้ส่งคำขอ: {req.memberName || 'สมชาย ใจดี'} ({req.memberEmail || 'somchai.m@email.com'})</span>
                  </div>

                  {/* Items Summary with Category Badges */}
                  {req.items && req.items.length > 0 && (
                    <div className="flex flex-wrap gap-3 pt-2">
                      {req.items.map((item, idx) => {
                        const catName = item.product?.category?.categoryName;
                        return (
                          <div key={idx} className="flex items-center space-x-3 bg-white border border-slate-100 shadow-sm rounded-xl p-2 pr-4">
                            <img 
                              src={item.picture || 'https://via.placeholder.com/40'} 
                              alt="Product" 
                              className="w-10 h-10 rounded-lg object-cover border border-slate-100"
                            />
                            <div>
                              <p className="text-sm font-bold text-slate-800 max-w-[180px] truncate">
                                {item.product?.productName || 'สินค้ามือสอง'}
                              </p>
                              <div className="flex items-center gap-2 mt-0.5">
                                <span className="text-xs text-slate-500">จำนวน: {item.quantity || 1} ชิ้น</span>
                                {catName && (
                                  <span className={`text-[10px] px-1.5 py-0.5 rounded-md font-medium border ${getCategoryBadgeClass(catName)}`}>
                                    {catName}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="flex items-center space-x-3 w-full sm:w-auto justify-between sm:justify-end border-t sm:border-t-0 pt-3 sm:pt-0 shrink-0">
                  {req.status === 'PENDING_EVALUATION' ? (
                    <Link
                      href={`/admin/requests/${req.requestId}/estimate`}
                      className="bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition shadow-md shadow-amber-500/20 flex items-center space-x-1"
                    >
                      <span>ประเมินราคาสินค้า</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  ) : (
                    <Link
                      href={`/admin/requests/${req.requestId}/estimate`}
                      className="bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold px-4 py-2.5 rounded-xl transition flex items-center space-x-1 border border-slate-200"
                    >
                      <span>ดูรายละเอียดการประเมิน</span>
                      <ArrowRight className="w-3 h-3" />
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
