'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import api from '@/services/api';
import { getStoredSaleRequests, updateSaleRequest, SavedSaleRequest } from '@/services/storageService';
import {
  Calendar as CalendarIcon,
  Package,
  ArrowLeft,
  XCircle,
  CheckCircle2,
} from 'lucide-react';

interface AppointmentData {
  appointmentId: number;
  date: string;
  startTime: string;
  endTime: string;
  location: string;
  status: string;
  saleRequest?: SavedSaleRequest;
}

export default function AdminCancelPickupPage() {
  const params = useParams();
  const router = useRouter();
  const appointmentId = Number(params.id);

  const [appointment, setAppointment] = useState<AppointmentData | null>(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const [cancelSuccess, setCancelSuccess] = useState(false);

  useEffect(() => {
    fetchPickupDetail();
  }, [appointmentId]);

  const fetchPickupDetail = async () => {
    setLoading(true);

    const localRequests = getStoredSaleRequests();
    const foundReq = localRequests.find(
      (r) => r.appointment?.appointmentId === appointmentId || r.requestId === appointmentId
    );

    let apt: AppointmentData | null = null;

    if (foundReq && foundReq.appointment) {
      apt = {
        ...foundReq.appointment,
        status:
          foundReq.status === 'COMPLETED'
            ? 'COMPLETED'
            : foundReq.status === 'CANCELLED'
            ? 'CANCELLED'
            : foundReq.appointment.status || 'CONFIRMED',
        saleRequest: foundReq,
      };
    } else {
      try {
        const res = await api.get('/admin/appointments');
        const list: any[] = res.data || [];
        const match = list.find((a) => a.appointmentId === appointmentId);
        if (match) {
          apt = {
            ...match,
            saleRequest: foundReq,
          };
        }
      } catch (e) {
        // Fallback mockup
      }
    }

    if (!apt) {
      // Mockup default fallback matching UI mockup style
      apt = {
        appointmentId: appointmentId || 99283,
        date: '2024-05-24',
        startTime: '14:00',
        endTime: '15:00',
        location: 'จุดรับสินค้า Terminal 21, อโศก',
        status: 'CONFIRMED',
        saleRequest: {
          requestId: appointmentId || 99283,
          requestDate: '2024-05-23',
          status: 'APPOINTMENT_SCHEDULED',
          memberId: 1,
          memberName: 'สมชาย ใจดี',
          memberEmail: 'somchai.m@email.com',
          items: [
            {
              productDetailId: 1,
              quantity: 1,
              picture:
                'https://images.unsplash.com/photo-1632661674596-df8be070a5c5?w=500&auto=format&fit=crop&q=60',
              product: {
                productName: 'iPhone 13 Pro Max',
                category: { categoryId: 1, categoryName: 'Electronics' },
              },
              estimatePrice: { estimatedPrice: 28500 },
            },
            {
              productDetailId: 2,
              quantity: 1,
              picture:
                'https://images.unsplash.com/photo-1546868871-7041f2a55e12?w=500&auto=format&fit=crop&q=60',
              product: {
                productName: 'Apple Watch Series 7',
                category: { categoryId: 2, categoryName: 'Wearables' },
              },
              estimatePrice: { estimatedPrice: 9200 },
            },
          ],
        },
      };
    }

    setAppointment(apt);
    setLoading(false);
  };

  const handleConfirmCancel = async () => {
    if (!appointment) return;
    setCancelling(true);

    try {
      await api.put(`/appointment/cancel/${appointment.appointmentId}`);
    } catch (e) {
      // offline fallback
    }

    const requests = getStoredSaleRequests();
    const req = requests.find(
      (r) => r.appointment?.appointmentId === appointment.appointmentId || r.requestId === appointment.appointmentId
    );
    if (req) {
      updateSaleRequest(req.requestId, {
        status: 'CANCELLED',
        appointment: { ...req.appointment!, status: 'CANCELLED' },
      });
    }

    setCancelling(false);
    setCancelSuccess(true);

    setTimeout(() => {
      router.push('/admin/pickups');
    }, 1500);
  };

  // จัดรูปแบบวันที่ภาษาไทย เช่น 24 พฤษภาคม 2567
  const formatThaiDate = (dateStr?: string) => {
    if (!dateStr) return '';
    try {
      const d = new Date(dateStr + 'T00:00:00');
      return d.toLocaleDateString('th-TH', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto py-20 text-center text-slate-500 font-medium">
        กำลังโหลดข้อมูลการนัดหมาย...
      </div>
    );
  }

  if (!appointment) {
    return (
      <div className="max-w-6xl mx-auto py-20 text-center space-y-4">
        <p className="text-slate-600 font-bold">ไม่พบข้อมูลการนัดหมาย #{appointmentId}</p>
        <Link
          href="/admin/pickups"
          className="inline-block bg-blue-600 text-white px-5 py-2.5 rounded-xl text-sm font-semibold"
        >
          กลับหน้ารายการตารางนัดหมาย
        </Link>
      </div>
    );
  }

  const items = appointment.saleRequest?.items || [];
  const totalItemCount = items.reduce((sum, item) => sum + (item.quantity || 1), 0);
  const totalEstimatedPrice = items.reduce(
    (sum, item) => sum + (item.estimatePrice?.estimatedPrice || 0) * (item.quantity || 1),
    0
  );

  return (
    <div className="max-w-7xl mx-auto py-4 space-y-6">
      {/* Toast แจ้งเตือนเมื่อยกเลิกสำเร็จ */}
      {cancelSuccess && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-sm flex items-center space-x-3 shadow-sm animate-pulse">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <div>
            <p className="font-semibold">ยกเลิกการนัดหมายสำเร็จแล้ว!</p>
            <p className="text-xs text-emerald-700">กำลังนำท่านกลับสู่หน้ารายการตารางนัดหมาย...</p>
          </div>
        </div>
      )}

      {/* Main 2-Column Grid matching UI Reference */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (8 cols): Appointment Details & Product List */}
        <div className="lg:col-span-8 space-y-6">
          {/* Card 1: รายละเอียดการนัดหมาย */}
          <div className="bg-white p-6 sm:p-7 rounded-2xl border border-slate-200 shadow-sm space-y-5">
            <div className="flex items-center space-x-2.5 border-b border-slate-100 pb-4">
              <CalendarIcon className="w-5 h-5 text-blue-600" />
              <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                รายละเอียดการนัดหมาย
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 text-xs">
              <div className="sm:col-span-5 space-y-1">
                <span className="text-slate-400 block font-normal">สถานที่</span>
                <span className="font-bold text-slate-800 text-xs sm:text-sm leading-snug block">
                  {appointment.location}
                </span>
              </div>

              <div className="sm:col-span-4 space-y-1 sm:border-l sm:border-slate-100 sm:pl-4">
                <span className="text-slate-400 block font-normal">วันที่</span>
                <span className="font-bold text-slate-800 text-xs sm:text-sm block">
                  {formatThaiDate(appointment.date)}
                </span>
              </div>

              <div className="sm:col-span-3 space-y-1 sm:border-l sm:border-slate-100 sm:pl-4">
                <span className="text-slate-400 block font-normal">เวลา</span>
                <span className="font-bold text-slate-800 text-xs sm:text-sm block">
                  {appointment.startTime} - {appointment.endTime} น.
                </span>
              </div>
            </div>
          </div>

          {/* Card 2: รายการสินค้า */}
          <div className="bg-white p-6 sm:p-7 rounded-2xl border border-slate-200 shadow-sm space-y-5">
            <div className="flex items-center space-x-2.5 border-b border-slate-100 pb-4">
              <Package className="w-5 h-5 text-blue-600" />
              <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                รายการสินค้า
              </h2>
            </div>

            {items.length > 0 ? (
              <div className="space-y-3.5">
                {items.map((item, idx) => {
                  const catName = item.product?.category?.categoryName || 'General';
                  const unitPrice = item.estimatePrice?.estimatedPrice || 0;
                  const itemTotal = unitPrice * (item.quantity || 1);

                  return (
                    <div
                      key={idx}
                      className="bg-[#f3f5fc] p-4 rounded-2xl flex items-center justify-between gap-4 border border-[#e4e9f7]"
                    >
                      <div className="flex items-center space-x-3.5 min-w-0">
                        <img
                          src={item.picture || 'https://via.placeholder.com/80?text=Product'}
                          alt={item.product?.productName || 'Product'}
                          className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl object-cover bg-white border border-slate-200/70 shrink-0 shadow-sm"
                        />
                        <div className="space-y-1 min-w-0">
                          <h4 className="font-bold text-slate-900 text-sm sm:text-base truncate">
                            {item.product?.productName || 'สินค้ามือสอง'}
                          </h4>
                          <div>
                            <span className="inline-block bg-[#e0e7ff] text-[#3730a3] text-[10px] sm:text-[11px] font-bold px-2 py-0.5 rounded tracking-wide">
                              VERIFIED
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="text-xs text-slate-500 block mb-0.5 font-normal">
                          {catName}
                        </span>
                        <div className="text-sm sm:text-base font-bold text-blue-700">
                          <span className="font-semibold text-xs mr-0.5">฿</span>
                          <span>{itemTotal.toLocaleString()}</span>
                        </div>
                        {item.quantity && item.quantity > 1 && (
                          <span className="text-[10px] text-slate-400 block">
                            ({item.quantity} ชิ้น)
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="py-10 text-center text-slate-400 text-xs">
                ไม่มีรายการสินค้าย่อยในนัดหมายนี้
              </div>
            )}
          </div>
        </div>

        {/* Right Column (4 cols): สรุปการยกเลิก (Summary & Action Card) */}
        <div className="lg:col-span-4">
          <div className="bg-white p-6 sm:p-7 rounded-2xl border border-slate-200 shadow-sm relative overflow-hidden space-y-6">
            {/* Watermark Icon at top-right corner matching mockup */}
            <div className="absolute -top-3 -right-3 text-slate-100 pointer-events-none select-none">
              <div className="w-24 h-24 rounded-full border-[10px] border-slate-100/90 flex items-center justify-center">
                <span className="text-4xl font-light text-slate-200">✕</span>
              </div>
            </div>

            <div className="relative">
              <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                สรุปการยกเลิก
              </h2>
            </div>

            <div className="space-y-4 text-xs sm:text-sm relative">
              <div className="flex justify-between items-center py-1">
                <span className="text-slate-500 font-normal">Reference ID</span>
                <span className="font-bold text-slate-900 text-sm">
                  #VX-{appointment.appointmentId}
                </span>
              </div>

              <div className="flex justify-between items-start py-1">
                <span className="text-slate-500 font-normal">จำนวนสินค้า</span>
                <div className="text-right">
                  <span className="font-bold text-slate-900 block text-sm">{totalItemCount}</span>
                  <span className="text-slate-500 text-xs font-normal">รายการ</span>
                </div>
              </div>

              <div className="flex justify-between items-center py-1">
                <span className="text-slate-500 font-normal">มูลค่ารวม</span>
                <div className="text-right">
                  <span className="font-black text-blue-700 text-base sm:text-lg">
                    ฿ {totalEstimatedPrice.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="space-y-3 pt-2 relative">
              {appointment.status !== 'CANCELLED' ? (
                <button
                  type="button"
                  disabled={cancelling || cancelSuccess}
                  onClick={handleConfirmCancel}
                  className="w-full bg-[#b91c1c] hover:bg-[#991b1b] active:bg-[#7f1d1d] text-white font-bold py-3 px-4 rounded-xl transition duration-150 shadow-md shadow-red-900/10 flex items-center justify-center space-x-2 text-xs sm:text-sm disabled:opacity-50"
                >
                  <XCircle className="w-4 h-4 shrink-0" />
                  <span>{cancelling ? 'กำลังยกเลิก...' : 'ยืนยันการยกเลิกโดยแอดมิน'}</span>
                </button>
              ) : (
                <div className="p-3 bg-red-50 text-red-700 rounded-xl text-center text-xs font-bold border border-red-200">
                  นัดหมายนี้ถูกยกเลิกแล้ว
                </div>
              )}

              <Link
                href="/admin/pickups"
                className="w-full bg-white hover:bg-slate-50 text-slate-700 font-medium py-3 px-4 rounded-xl border border-slate-300 transition duration-150 flex items-center justify-center space-x-1.5 text-xs sm:text-sm shadow-sm"
              >
                <ArrowLeft className="w-4 h-4 text-slate-500" />
                <span>ย้อนกลับ</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
