'use client';

import { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import api from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { getStoredSaleRequests, updateSaleRequest, SavedSaleRequest } from '@/services/storageService';
import {
  PackageCheck,
  Clock,
  CheckCircle2,
  Calendar,
  FileText,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
  XCircle,
  X,
  Tag,
  Filter,
  Search,
  Layers,
  ChevronDown,
} from 'lucide-react';

export default function MemberRequestsPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [requests, setRequests] = useState<SavedSaleRequest[]>([]);
  const [categories, setCategories] = useState<{ categoryId: number; categoryName: string }[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const [cancelModalReq, setCancelModalReq] = useState<SavedSaleRequest | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  useEffect(() => {
    fetchMemberRequests();
  }, [user]);

  const fetchMemberRequests = async () => {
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

    // ดึงเฉพาะคำขอที่เป็นของสมาชิกคนนี้ และต้องมีรายการสินค้าเท่านั้น (ไม่แสดงคำขอที่ว่างเปล่า)
    const stored = getStoredSaleRequests();
    const myStored = stored.filter((r) => {
      // ⭐️ ไม่เอาคำขอที่ไม่มีรายการสินค้ามาโชว์
      if (!r.items || r.items.length === 0) return false;

      if (!user) return true;
      const matchId = Boolean(user.userId && r.memberId === user.userId);
      const matchEmail = Boolean(
        user.email &&
          r.memberEmail &&
          r.memberEmail.trim().toLowerCase() === user.email.trim().toLowerCase()
      );
      return matchId || matchEmail;
    });

    setRequests(myStored);
    setLoading(false);
  };

  // รวบรวมหมวดหมู่ทั้งหมดทั้งจาก Database และจากข้อมูลในคำขอเสนอขาย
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

  // คำนวณจำนวนคำขอในแต่ละหมวดหมู่ (โดยอิงจาก selectedStatus ปัจจุบัน)
  const getCategoryCount = (catName: string) => {
    const statusFiltered =
      selectedStatus === 'ALL'
        ? requests
        : requests.filter((r) => r.status === selectedStatus);

    if (catName === 'ALL') return statusFiltered.length;
    return statusFiltered.filter((req) =>
      req.items?.some((item) => item.product?.category?.categoryName === catName)
    ).length;
  };

  // กรองรายการคำขอตามหมวดหมู่และคำค้นหา
  const filteredRequests = useMemo(() => {
    // ลำดับความสำคัญของสถานะ: PENDING_EVALUATION ขึ้นก่อน
    const statusPriority: Record<string, number> = {
      PENDING_EVALUATION: 0,
      ESTIMATED: 1,
      APPOINTMENT_SCHEDULED: 2,
      COMPLETED: 3,
      CANCELLED: 4,
    };

    return requests
      .filter((req) => req.items && req.items.length > 0)
      .filter((req) => {
        const matchesCategory =
          selectedCategory === 'ALL' ||
          req.items?.some(
            (item) => item.product?.category?.categoryName === selectedCategory
          );

        const matchesStatus =
          selectedStatus === 'ALL' || req.status === selectedStatus;

        const matchesSearch =
          !searchQuery.trim() ||
          String(req.requestId).includes(searchQuery.trim()) ||
          req.items?.some(
            (item) =>
              item.product?.productName
                ?.toLowerCase()
                .includes(searchQuery.toLowerCase().trim()) ||
              item.product?.category?.categoryName
                ?.toLowerCase()
                .includes(searchQuery.toLowerCase().trim())
          );

        return matchesCategory && matchesStatus && matchesSearch;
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
  }, [requests, selectedCategory, selectedStatus, searchQuery]);

  const getCategoryBadgeClass = (name?: string) => {
    if (!name) return 'bg-slate-100 text-slate-700 border-slate-200';
    if (name.includes('เฟอร์นิเจอร์')) return 'bg-indigo-50 text-indigo-700 border-indigo-200';
    if (name.includes('เครื่องใช้ไฟฟ้า')) return 'bg-sky-50 text-sky-700 border-sky-200';
    if (name.includes('เบ็ดเตล็ด')) return 'bg-amber-50 text-amber-700 border-amber-200';
    return 'bg-blue-50 text-blue-700 border-blue-200';
  };

  const formatThaiDate = (dateStr?: string) => {
    if (!dateStr) return '';
    try {
      const d = new Date(dateStr + 'T00:00:00');
      return d.toLocaleDateString('th-TH', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  const formatThaiTime = (timeStr?: string) => {
    if (!timeStr) return '';
    return `${timeStr} น.`;
  };

  const handleConfirmCancel = async () => {
    if (!cancelModalReq) return;
    setCancelling(true);
    const isEstimated = cancelModalReq.status === 'ESTIMATED';

    try {
      if (isEstimated) {
        await api.put(`/member/sale-requests/cancel/${cancelModalReq.requestId}?reason=${encodeURIComponent('ไม่พอใจราคาประเมิน')}`);
      } else {
        const apptId = cancelModalReq.appointment?.appointmentId || cancelModalReq.requestId;
        await api.put(`/member/appointment/cancel/${apptId}`);
      }
    } catch (e) {
      // Offline fallback
    }

    updateSaleRequest(cancelModalReq.requestId, {
      status: 'CANCELLED',
      appointment: cancelModalReq.appointment
        ? { ...cancelModalReq.appointment, status: 'CANCELLED' }
        : undefined,
    });

    setRequests((prev) =>
      prev.map((r) =>
        r.requestId === cancelModalReq.requestId
          ? {
              ...r,
              status: 'CANCELLED',
              appointment: r.appointment ? { ...r.appointment, status: 'CANCELLED' } : undefined,
            }
          : r
      )
    );
    setCancelling(false);
    showToast(
      isEstimated
        ? `ยกเลิกคำขอ #${cancelModalReq.requestId} เนื่องจากไม่พอใจราคาประเมินเรียบร้อยแล้ว`
        : `ยกเลิกการนัดหมายคำขอ #${cancelModalReq.requestId} เรียบร้อยแล้ว`
    );
    setCancelModalReq(null);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'PENDING_EVALUATION':
        return (
          <span className="inline-flex items-center space-x-1 bg-amber-50 text-amber-700 px-3 py-1 rounded-full text-xs font-semibold border border-amber-200">
            <Clock className="w-3.5 h-3.5 text-amber-500" />
            <span>รอประเมินราคา</span>
          </span>
        );
      case 'ESTIMATED':
        return (
          <span className="inline-flex items-center space-x-1 bg-blue-50 text-blue-700 px-3 py-1 rounded-full text-xs font-semibold border border-blue-200">
            <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" />
            <span>ประเมินราคาแล้ว</span>
          </span>
        );
      case 'APPOINTMENT_SCHEDULED':
        return (
          <span className="inline-flex items-center space-x-1 bg-indigo-50 text-indigo-700 px-3 py-1 rounded-full text-xs font-semibold border border-indigo-200">
            <Calendar className="w-3.5 h-3.5 text-indigo-600" />
            <span>รอนัดหมายเข้ารับสินค้า</span>
          </span>
        );
      case 'COMPLETED':
        return (
          <span className="inline-flex items-center space-x-1 bg-emerald-50 text-emerald-700 px-3 py-1 rounded-full text-xs font-semibold border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>เสร็จสมบูรณ์ / ออกใบเสร็จแล้ว</span>
          </span>
        );
      case 'CANCELLED':
        return (
          <span className="inline-flex items-center space-x-1 bg-rose-50 text-rose-700 px-3 py-1 rounded-full text-xs font-semibold border border-rose-200">
            <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
            <span>ยกเลิกรายการ</span>
          </span>
        );
      default:
        return <span className="text-xs bg-slate-100 text-slate-600 px-2.5 py-1 rounded-full">{status}</span>;
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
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

      <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm space-y-5">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-blue-100 text-blue-600 rounded-xl flex items-center justify-center font-bold">
            <PackageCheck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">ประวัติและรายการสินค้าที่นำเสนอขาย</h1>
            <p className="text-xs text-slate-500">ตรวจสอบสถานะการประเมินราคา นัดหมายรับสินค้า และใบเสร็จธุรกรรม</p>
          </div>
        </div>

        {/* Filter Row: Search + Status Dropdown + Category Dropdown */}
        <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row gap-3">

          {/* ช่องค้นหา */}
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="ค้นหารหัสคำขอ หรือชื่อสินค้า..."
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
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="appearance-none w-full sm:w-56 pl-8 pr-8 py-2.5 text-xs font-medium rounded-xl border border-slate-200 bg-slate-50/60 text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition cursor-pointer"
            >
              <option value="ALL">ทุกสถานะ ({requests.length})</option>
              <option value="PENDING_EVALUATION">รอประเมินราคา ({requests.filter((r) => r.status === 'PENDING_EVALUATION').length})</option>
              <option value="ESTIMATED">ประเมินราคาแล้ว ({requests.filter((r) => r.status === 'ESTIMATED').length})</option>
              <option value="APPOINTMENT_SCHEDULED">รอนัดหมายเข้ารับ ({requests.filter((r) => r.status === 'APPOINTMENT_SCHEDULED').length})</option>
              <option value="COMPLETED">เสร็จสมบูรณ์ ({requests.filter((r) => r.status === 'COMPLETED').length})</option>
              <option value="CANCELLED">ยกเลิก ({requests.filter((r) => r.status === 'CANCELLED').length})</option>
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
        {(selectedStatus !== 'ALL' || selectedCategory !== 'ALL') && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-400 font-medium">กำลังกรอง:</span>
            {selectedStatus !== 'ALL' && (
              <span className="inline-flex items-center gap-1.5 bg-blue-50 text-blue-700 border border-blue-200 text-xs font-semibold px-3 py-1 rounded-full">
                <Filter className="w-3 h-3" />
                {selectedStatus === 'PENDING_EVALUATION' && 'รอประเมินราคา'}
                {selectedStatus === 'ESTIMATED' && 'ประเมินราคาแล้ว'}
                {selectedStatus === 'APPOINTMENT_SCHEDULED' && 'รอนัดหมายเข้ารับ'}
                {selectedStatus === 'COMPLETED' && 'เสร็จสมบูรณ์'}
                {selectedStatus === 'CANCELLED' && 'ยกเลิก'}
                <button type="button" onClick={() => setSelectedStatus('ALL')} className="ml-0.5 text-blue-400 hover:text-blue-700">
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
              onClick={() => { setSelectedStatus('ALL'); setSelectedCategory('ALL'); setSearchQuery(''); }}
              className="text-xs text-slate-500 hover:text-slate-700 underline underline-offset-2"
            >
              ล้างทั้งหมด
            </button>
          </div>
        )}
      </div>

      <div className="space-y-4">
        {requests.length === 0 ? (
          <div className="bg-white p-12 rounded-3xl border border-slate-200 text-center space-y-4">
            <PackageCheck className="w-12 h-12 text-slate-300 mx-auto" />
            <p className="text-slate-500 text-sm">ยังไม่มีรายการลงขายสินค้า</p>
            <Link
              href="/sell"
              className="inline-block bg-blue-600 hover:bg-blue-700 text-white font-medium px-5 py-2.5 rounded-xl text-sm transition"
            >
              เริ่มลงขายสินค้าชิ้นแรก
            </Link>
          </div>
        ) : filteredRequests.length === 0 ? (
          <div className="bg-white p-10 rounded-3xl border border-slate-200 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
              <Filter className="w-6 h-6" />
            </div>
            <p className="text-slate-700 font-semibold text-base">ไม่พบรายการสินค้าในหมวดหมู่นี้</p>
            <p className="text-xs text-slate-400">
              {searchQuery ? 'ไม่พบรายการที่ตรงกับคำค้นหา' : 'ยังไม่มีคำขอขายสินค้าที่ตรงกับหมวดหมู่นี้'}
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('ALL');
                setSelectedStatus('ALL');
                setSearchQuery('');
              }}
              className="inline-block mt-2 text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold px-4 py-2 rounded-xl transition"
            >
              ล้างตัวกรองทั้งหมด
            </button>
          </div>
        ) : (
          filteredRequests.map((req) => (
            <div
              key={req.requestId}
              className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm hover:shadow-md transition space-y-4"
            >
              <div className="flex justify-between items-center flex-wrap gap-2 pb-3 border-b border-slate-100">
                <div className="flex items-center space-x-3">
                  <span className="font-bold text-slate-900 text-base">คำขอเสนอขาย #{req.requestId}</span>
                  <span className="text-xs text-slate-400">วันที่ส่งคำขอ: {req.requestDate}</span>
                </div>
                {getStatusBadge(req.status)}
              </div>

              {/* Items Summary with Category Badges - Card Grid */}
              {req.items && req.items.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 py-2">
                  {req.items.map((item, idx) => {
                    const catName = item.product?.category?.categoryName || 'ทั่วไป';
                    const condition = item.product?.condition;
                    const conditionLabel =
                      condition === 'NEW' ? 'ใหม่มาก'
                      : condition === 'GOOD' ? 'สภาพดี'
                      : condition === 'FAIR' ? 'พอใช้'
                      : condition === 'POOR' ? 'ตำหนิ'
                      : condition || null;
                    return (
                      <div
                        key={idx}
                        className="flex flex-col bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition group"
                      >
                        {/* รูปสินค้า */}
                        <div className="relative w-full h-40 bg-slate-100 overflow-hidden">
                          <img
                            src={item.picture || `https://via.placeholder.com/320x160?text=${encodeURIComponent(item.product?.productName || 'สินค้า')}`}
                            alt={item.product?.productName || 'Product'}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                          {/* Badge หมวดหมู่ ลอยอยู่บนรูป */}
                          <span
                            className={`absolute top-2 left-2 inline-flex items-center text-[10px] font-semibold px-2 py-0.5 rounded-md border shadow-sm backdrop-blur-sm bg-white/80 ${getCategoryBadgeClass(catName)}`}
                          >
                            <Tag className="w-2.5 h-2.5 mr-1" />
                            {catName}
                          </span>
                          {/* Badge สภาพสินค้า ลอยอยู่ขวาบน */}
                          {conditionLabel && (
                            <span className="absolute top-2 right-2 text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-900/60 text-white backdrop-blur-sm">
                              {conditionLabel}
                            </span>
                          )}
                        </div>

                        {/* รายละเอียดสินค้า */}
                        <div className="p-3 space-y-1.5 flex-1">
                          <p className="text-sm font-bold text-slate-800 leading-snug line-clamp-2">
                            {item.product?.productName || 'สินค้ามือสอง'}
                          </p>
                          {item.product?.description && (
                            <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                              {item.product.description}
                            </p>
                          )}
                          <div className="flex items-center justify-between pt-1 border-t border-slate-100">
                            <span className="text-xs text-slate-500">
                              จำนวน:{' '}
                              <span className="font-semibold text-slate-700">
                                {item.quantity || 1} ชิ้น
                              </span>
                            </span>
                            {item.product?.brand && (
                              <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full font-medium">
                                {item.product.brand}
                              </span>
                            )}
                          </div>
                          {/* ราคาประเมิน (ถ้ามี) */}
                          {item.estimatedPrice != null && (
                            <div className="flex items-center gap-1.5 pt-1">
                              <span className="text-xs text-slate-400">ราคาประเมิน:</span>
                              <span className="text-sm font-bold text-blue-600">
                                {item.estimatedPrice.toLocaleString('th-TH')} ฿
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Action Buttons depending on status */}
              <div className="flex justify-end items-center space-x-3 pt-2">
                {req.status === 'ESTIMATED' && (
                  <div className="flex flex-wrap gap-2">
                    <Link
                      href={`/member/estimate/${req.requestId}`}
                      className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition flex items-center space-x-1 shadow-sm shadow-blue-600/30"
                    >
                      <span>ตรวจสอบราคาประเมิน & ยืนยันวันนัดหมาย</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => setCancelModalReq(req)}
                      className="bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold px-4 py-2.5 rounded-xl transition flex items-center space-x-1.5 border border-rose-200"
                    >
                      <XCircle className="w-3.5 h-3.5 text-rose-600" />
                      <span>ยกเลิก (ไม่พอใจราคา)</span>
                    </button>
                  </div>
                )}

                {req.status === 'APPOINTMENT_SCHEDULED' && req.appointment && (
                  <div className="flex flex-wrap gap-2">
                    <Link
                      href={`/member/pickup/${req.requestId}`}
                      className="bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold px-4 py-2.5 rounded-xl transition flex items-center space-x-1.5 border border-slate-200"
                    >
                      <Calendar className="w-3.5 h-3.5 text-blue-600" />
                      <span>
                        ดู/เปลี่ยนแปลงวันนัดหมาย ({formatThaiDate(req.appointment.date)} เวลา {req.appointment.startTime} น.)
                      </span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => setCancelModalReq(req)}
                      className="bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold px-4 py-2.5 rounded-xl transition flex items-center space-x-1.5 border border-rose-200"
                    >
                      <XCircle className="w-3.5 h-3.5 text-rose-600" />
                      <span>ยกเลิกการนัดหมาย</span>
                    </button>
                  </div>
                )}

                {req.status === 'COMPLETED' && req.appointment && (
                  <Link
                    href={`/member/receipt/${req.appointment.appointmentId}`}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition flex items-center space-x-1 shadow-sm shadow-emerald-600/30"
                  >
                    <FileText className="w-4 h-4" />
                    <span>ดูใบเสร็จรับเงิน (View Purchase)</span>
                  </Link>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Toast Feedback */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-5 py-3 rounded-2xl shadow-2xl flex items-center space-x-2 text-sm animate-in fade-in slide-in-from-bottom-4 duration-200">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Cancel Confirmation Modal */}
      {cancelModalReq && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white max-w-md w-full p-6 sm:p-8 rounded-3xl shadow-2xl space-y-6 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center space-x-2 text-rose-600">
                <AlertCircle className="w-5 h-5" />
                <h3 className="text-lg font-bold text-slate-900">
                  {cancelModalReq.status === 'ESTIMATED'
                    ? 'ยืนยันการยกเลิกคำขอขายสินค้า'
                    : 'ยืนยันการยกเลิกนัดหมาย'}
                </h3>
              </div>
              <button
                onClick={() => setCancelModalReq(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-sm text-slate-600">
              {cancelModalReq.status === 'ESTIMATED' ? (
                <>
                  <p>
                    คุณต้องการยกเลิกคำขอเสนอขาย{' '}
                    <span className="font-bold text-slate-900">#{cancelModalReq.requestId}</span>{' '}
                    เนื่องจากไม่พอใจราคาประเมินใช่หรือไม่?
                  </p>
                  <p className="text-xs text-rose-500 font-medium">
                    * เมื่อยืนยันการยกเลิก สถานะจะเปลี่ยนเป็น &quot;ยกเลิกรายการ&quot; ทันที และจะไม่มีการจัดนัดหมายเข้ารับสินค้า
                  </p>
                </>
              ) : (
                <>
                  <p>
                    คุณต้องการยกเลิกการนัดหมายสำหรับคำขอเสนอขาย{' '}
                    <span className="font-bold text-slate-900">#{cancelModalReq.requestId}</span> ใช่หรือไม่?
                  </p>
                  {cancelModalReq.appointment && (
                    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 text-xs space-y-1.5">
                      <p>
                        <span className="text-slate-400 font-medium">วันที่นัดหมาย:</span>{' '}
                        <span className="font-semibold text-slate-800">
                          {formatThaiDate(cancelModalReq.appointment.date)}
                        </span>
                      </p>
                      <p>
                        <span className="text-slate-400 font-medium">ช่วงเวลา:</span>{' '}
                        <span className="font-semibold text-slate-800">
                          {cancelModalReq.appointment.startTime} น. - {cancelModalReq.appointment.endTime} น.
                        </span>
                      </p>
                      <p className="truncate">
                        <span className="text-slate-400 font-medium">สถานที่:</span>{' '}
                        <span className="font-semibold text-slate-800">{cancelModalReq.appointment.location}</span>
                      </p>
                    </div>
                  )}
                  <p className="text-xs text-rose-500 font-medium">
                    * เมื่อยกเลิกแล้ว สถานะจะเปลี่ยนเป็น &quot;ยกเลิกรายการ&quot; และเจ้าหน้าที่จะระงับการเดินทางเข้ารับสินค้า
                  </p>
                </>
              )}
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setCancelModalReq(null)}
                className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold py-2.5 rounded-xl transition text-sm"
              >
                ย้อนกลับ
              </button>
              <button
                type="button"
                disabled={cancelling}
                onClick={handleConfirmCancel}
                className="flex-1 bg-rose-600 hover:bg-rose-700 text-white font-semibold py-2.5 rounded-xl transition shadow-md shadow-rose-600/30 text-sm disabled:opacity-50"
              >
                {cancelling
                  ? 'กำลังยกเลิก...'
                  : cancelModalReq.status === 'ESTIMATED'
                  ? 'ยืนยันยกเลิกคำขอ'
                  : 'ยืนยันยกเลิกนัดหมาย'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
