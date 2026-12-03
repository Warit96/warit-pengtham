'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import api from '@/services/api';
import { getStoredSaleRequests, updateSaleRequest, SavedSaleRequest } from '@/services/storageService';
import dynamic from 'next/dynamic';
import {
  Calendar as CalendarIcon,
  Clock,
  MapPin,
  ArrowLeft,
  ArrowRight,
  User,
  Package,
  Navigation,
  ExternalLink,
  XCircle,
  CheckCircle2,
  FileSpreadsheet,
  Coins,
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

// Dynamic import Leaflet map component with SSR disabled
const InteractiveMap = dynamic(() => import('@/components/InteractiveMap'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-80 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 text-xs">
      กำลังโหลดแผนที่เส้นทาง...
    </div>
  ),
});

export default function AdminPickupDetailPage() {
  const params = useParams();
  const router = useRouter();
  const appointmentId = Number(params.id);

  const [appointment, setAppointment] = useState<AppointmentData | null>(null);
  const [loading, setLoading] = useState(true);
  const [latitude, setLatitude] = useState<number>(13.7563);
  const [longitude, setLongitude] = useState<number>(100.5018);
  const [isGeocoding, setIsGeocoding] = useState(false);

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
      // ลองดึงจาก API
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
      // Mockup default fallback
      apt = {
        appointmentId: appointmentId || 101,
        date: '2026-08-15',
        startTime: '10:00',
        endTime: '12:00',
        location: '123/45 ถนนสุขุมวิท แขวงห้วยขวาง เขตห้วยขวาง กรุงเทพฯ 10310',
        status: 'CONFIRMED',
        saleRequest: {
          requestId: appointmentId || 101,
          requestDate: '2026-08-14',
          status: 'APPOINTMENT_SCHEDULED',
          memberId: 1,
          memberName: 'สมชาย ใจดี',
          memberEmail: 'somchai.m@email.com',
          items: [
            {
              productDetailId: 101,
              quantity: 1,
              picture:
                'https://images.unsplash.com/photo-1580481077197-28562d2ea794?w=500&auto=format&fit=crop&q=60',
              product: {
                productName: 'เก้าอี้สำนักงานเพื่อสุขภาพ',
                category: { categoryId: 1, categoryName: 'เฟอร์นิเจอร์' },
              },
              estimatePrice: { estimatedPrice: 1500 },
            },
          ],
        },
      };
    }

    setAppointment(apt);
    setLoading(false);

    // Geocoding พิกัดจากที่อยู่เพื่อปักหมุดบนแผนที่
    if (apt.location) {
      resolveCoordinates(apt.location);
    }
  };

  const resolveCoordinates = async (address: string) => {
    setIsGeocoding(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
          address
        )}&format=json&limit=1&accept-language=th`,
        { headers: { 'User-Agent': 'SecondHandPurchaseApp/1.0' } }
      );
      const data = await res.json();
      if (data && data.length > 0) {
        setLatitude(parseFloat(data[0].lat));
        setLongitude(parseFloat(data[0].lon));
      }
    } catch {
      // ใช้พิกัดกรุงเทพฯ เริ่มต้น
    } finally {
      setIsGeocoding(false);
    }
  };



  if (loading) {
    return (
      <div className="max-w-5xl mx-auto py-12 text-center text-slate-500">
        กำลังโหลดข้อมูลรายละเอียดนัดหมาย...
      </div>
    );
  }

  if (!appointment) {
    return (
      <div className="max-w-5xl mx-auto py-12 text-center space-y-4">
        <p className="text-slate-600 font-bold">ไม่พบข้อมูลการนัดหมาย #{appointmentId}</p>
        <Link
          href="/admin/pickups"
          className="inline-block bg-blue-600 text-white px-5 py-2.5 rounded-xl text-sm font-semibold"
        >
          กลับหน้ารายการนัดหมาย
        </Link>
      </div>
    );
  }

  // คำนวณสรุปราคาสินค้าและจำนวนชิ้น
  const items = appointment.saleRequest?.items || [];
  const totalItemCount = items.reduce((sum, item) => sum + (item.quantity || 1), 0);
  const getItemUnitPrice = (item: any): number => {
    if (item.estimatePrice?.estimatedPrice != null) return item.estimatePrice.estimatedPrice;
    if (item.estimatedPrice != null) return item.estimatedPrice;
    return 0;
  };
  const totalEstimatedPrice = items.reduce(
    (sum, item) => sum + getItemUnitPrice(item) * (item.quantity || 1),
    0
  );

  // ลิงก์สำหรับเปิดใน Google Maps นำทาง
  const googleMapsDirectionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`;

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      {/* Navigation Header */}
      <div>
        <Link
          href="/admin/pickups"
          className="inline-flex items-center space-x-1.5 text-slate-600 hover:text-blue-600 text-sm font-medium transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>ย้อนกลับไปหน้ารายการตารางนัดหมาย</span>
        </Link>
      </div>

      {/* Title Card */}
      <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center space-x-3.5">
          <div className="w-12 h-12 bg-indigo-100 text-indigo-600 rounded-2xl flex items-center justify-center font-bold">
            <CalendarIcon className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-slate-900">
                รายละเอียดนัดหมายเข้ารับสินค้า #{appointment.appointmentId}
              </h1>
              <span
                className={`text-xs font-semibold px-3 py-1 rounded-full border ${appointment.status === 'COMPLETED'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : appointment.status === 'CANCELLED'
                      ? 'bg-red-50 text-red-700 border-red-200'
                      : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                  }`}
              >
                {appointment.status === 'COMPLETED'
                  ? 'เข้ารับและชำระแล้ว'
                  : appointment.status === 'CANCELLED'
                    ? 'ยกเลิกแล้ว'
                    : 'รอนัดหมายเข้ารับ'}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              คำขอขายอ้างอิง: #{appointment.saleRequest?.requestId || appointment.appointmentId} (วันที่ขอ:{' '}
              {appointment.saleRequest?.requestDate || '-'})
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {appointment.status !== 'COMPLETED' && appointment.status !== 'CANCELLED' && (
            <Link
              href={`/admin/pickups/${appointment.appointmentId}/calculate`}
              className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-5 py-2.5 rounded-xl transition shadow-md shadow-blue-600/20 flex items-center space-x-1.5"
            >
              <span>คำนวณราคาสุทธิหน้างาน (Calculate Price)</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          )}

          {appointment.status === 'COMPLETED' && (
            <Link
              href={`/member/receipt/${appointment.appointmentId}`}
              className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-5 py-2.5 rounded-xl transition shadow-md shadow-emerald-600/20 flex items-center space-x-1"
            >
              <span>ดูใบเสร็จธุรกรรม</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          )}
        </div>
      </div>

      {/* Grid Row 1: วันและเวลานัดหมายเข้ารับ, ข้อมูลสมาชิกผู้ขอขาย, และ สรุปมูลค่าสินค้า */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* ข้อมูลวันเวลา */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
            <Clock className="w-4 h-4 text-blue-600" />
            <span>วันและเวลานัดหมายเข้ารับ</span>
          </h3>

          <div className="space-y-3 text-xs">
            <div className="flex justify-between items-center py-1">
              <span className="text-slate-500">วันที่นัดหมาย:</span>
              <span className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                <CalendarIcon className="w-4 h-4 text-indigo-600" />
                {appointment.date}
              </span>
            </div>
            <div className="flex justify-between items-center py-1 border-t border-slate-100">
              <span className="text-slate-500">ช่วงเวลา:</span>
              <span className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-indigo-600" />
                {appointment.startTime} - {appointment.endTime} น.
              </span>
            </div>
            <div className="flex justify-between items-center py-1 border-t border-slate-100">
              <span className="text-slate-500">สถานะ:</span>
              <span className="font-semibold text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-md border border-indigo-100">
                {appointment.status === 'COMPLETED'
                  ? 'เสร็จสมบูรณ์'
                  : appointment.status === 'CANCELLED'
                    ? 'ยกเลิก'
                    : 'ยืนยันนัดหมาย'}
              </span>
            </div>
          </div>
        </div>

        {/* ข้อมูลสมาชิกผู้ขอขาย */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
            <User className="w-4 h-4 text-blue-600" />
            <span>ข้อมูลสมาชิกผู้ขอขาย</span>
          </h3>

          <div className="space-y-3 text-xs">
            <div className="flex justify-between items-center py-1">
              <span className="text-slate-500">ชื่อสมาชิก:</span>
              <span className="font-bold text-slate-900 text-sm">
                {appointment.saleRequest?.memberName || 'สมชาย ใจดี'}
              </span>
            </div>
            <div className="flex justify-between items-center py-1 border-t border-slate-100">
              <span className="text-slate-500">อีเมลติดต่อ:</span>
              <span className="font-medium text-slate-800">
                {appointment.saleRequest?.memberEmail || 'somchai.m@email.com'}
              </span>
            </div>
            <div className="flex justify-between items-center py-1 border-t border-slate-100">
              <span className="text-slate-500">รหัสสมาชิก:</span>
              <span className="font-medium text-slate-600">
                #{appointment.saleRequest?.memberId || 1}
              </span>
            </div>
          </div>
        </div>

        {/* ข้อมูลสรุปมูลค่าสินค้า */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
            <Coins className="w-4 h-4 text-amber-600" />
            <span>สรุปมูลค่าสินค้า</span>
          </h3>

          <div className="space-y-3 text-xs">
            <div className="flex justify-between items-center py-1">
              <span className="text-slate-500">จำนวนสินค้ารวม:</span>
              <span className="font-bold text-slate-900 text-sm">
                {totalItemCount} ชิ้น ({items.length} รายการ)
              </span>
            </div>
            <div className="flex justify-between items-center py-1 border-t border-slate-100">
              <span className="text-slate-500">รวมราคาสินค้า:</span>
              <span className="font-black text-amber-600 text-base">
                ฿{totalEstimatedPrice.toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between items-center py-1 border-t border-slate-100">
              <span className="text-slate-500">
                {appointment.status === 'COMPLETED' ? 'ราคาสุดท้าย (ชำระแล้ว):' : 'ราคาสุดท้าย:'}
              </span>
              <span className="font-bold text-slate-900 text-sm">
                {appointment.status === 'COMPLETED' && appointment.saleRequest?.finalPrice != null
                  ? `฿${appointment.saleRequest.finalPrice.toLocaleString()}`
                  : 'รอสรุปหน้างาน'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Grid Row 2: สถานที่นัดหมายเข้ารับ (รวม Map) คู่กับ รายการสินค้าที่ต้องเข้ารับ */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column (6 or 7 cols): สถานที่นัดหมายและแผนที่ Map */}
        <div className="lg:col-span-6 xl:col-span-7 bg-white p-6 sm:p-7 rounded-3xl border border-slate-200 shadow-sm space-y-4 flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <MapPin className="w-5 h-5 text-red-500" />
              <span>สถานที่นัดหมายเข้ารับ</span>
            </h3>
            <a
              href={googleMapsDirectionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center space-x-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3 py-1.5 rounded-xl shadow-sm transition text-xs shrink-0 self-start sm:self-auto"
            >
              <Navigation className="w-3.5 h-3.5" />
              <span>เปิด Google Maps</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          {/* ที่อยู่แบบข้อความ */}
          <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-100 text-xs">
            <p className="text-slate-400 font-medium mb-0.5">ที่อยู่นัดรับสินค้า:</p>
            <p className="text-slate-800 leading-relaxed font-semibold">
              {appointment.location}
            </p>
          </div>

          {/* แผนที่ Map */}
          <div className="rounded-2xl overflow-hidden border border-slate-200 shadow-inner h-80 sm:h-96 relative flex-1 min-h-[300px]">
            <InteractiveMap
              latitude={latitude}
              longitude={longitude}
              onLocationSelect={(lat, lng) => {
                setLatitude(lat);
                setLongitude(lng);
              }}
            />
          </div>
        </div>

        {/* Right Column (6 or 5 cols): รายการสินค้าที่จะเข้ารับ */}
        <div className="lg:col-span-6 xl:col-span-5 bg-white p-6 sm:p-7 rounded-3xl border border-slate-200 shadow-sm space-y-4 flex flex-col">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Package className="w-5 h-5 text-blue-600" />
              <span>รายการสินค้าที่ต้องเข้ารับ</span>
            </h3>
            <span className="text-xs bg-slate-100 text-slate-700 font-semibold px-2.5 py-1 rounded-full">
              {items.length} รายการ ({totalItemCount} ชิ้น)
            </span>
          </div>

          {items.length > 0 ? (
            <>
              <div className="divide-y divide-slate-100 overflow-y-auto max-h-[380px] pr-1">
                {items.map((item, idx) => {
                  const unitPrice = getItemUnitPrice(item);
                  const rowTotal = unitPrice * (item.quantity || 1);
                  return (
                    <div key={idx} className="py-3.5 flex items-center justify-between gap-3">
                      <div className="flex items-center space-x-3 min-w-0">
                        <img
                          src={item.picture || 'https://via.placeholder.com/60'}
                          alt="Product"
                          className="w-14 h-14 rounded-2xl object-cover border border-slate-100 shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 truncate">
                            {item.product?.productName || 'สินค้ามือสอง'}
                          </p>
                          <div className="flex items-center gap-2 text-xs text-slate-500 mt-1">
                            <span className="bg-slate-100 px-2 py-0.5 rounded-md font-medium text-slate-600 shrink-0">
                              {item.product?.category?.categoryName || 'ทั่วไป'}
                            </span>
                            <span>จำนวน: {item.quantity || 1} ชิ้น</span>
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="text-[10px] text-slate-400 block">ราคาประเมิน</span>
                        <span className="text-sm font-black text-amber-600">
                          {unitPrice > 0 ? `฿${rowTotal.toLocaleString()}` : '-'}
                        </span>
                        {item.quantity && item.quantity > 1 && unitPrice > 0 && (
                          <span className="text-[10px] text-slate-400 block">
                            (฿{unitPrice.toLocaleString()}/ชิ้น)
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* สรุปราคารวมสินค้า */}
              <div className="mt-auto pt-4 border-t border-slate-100 space-y-2.5">
                <div className="bg-amber-50/70 border border-amber-200/80 rounded-2xl p-4 flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-amber-900 block">รวมราคาสินค้า</span>
                    <span className="text-[11px] text-amber-700 font-medium">
                      ({totalItemCount} ชิ้น จาก {items.length} รายการ)
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-amber-700/80 block font-medium">รวมราคาประเมิน</span>
                    <span className="text-2xl font-black text-amber-800 tracking-tight">
                      ฿{totalEstimatedPrice.toLocaleString()}
                    </span>
                  </div>
                </div>

                {appointment.status === 'COMPLETED' && appointment.saleRequest?.finalPrice != null && (
                  <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3.5 flex items-center justify-between text-xs">
                    <div className="flex items-center space-x-1.5 font-bold text-emerald-900">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>ราคาสรุปสุดท้าย (ชำระแล้ว):</span>
                    </div>
                    <span className="text-lg font-black text-emerald-700">
                      ฿{appointment.saleRequest.finalPrice.toLocaleString()}
                    </span>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="p-8 text-center text-slate-400 text-xs flex-1 flex items-center justify-center">
              ไม่มีรายการสินค้าย่อยในคำขอนี้
            </div>
          )}
        </div>
      </div>
    </div>
  );
}