'use client';

import { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import api from '@/services/api';
import { getStoredSaleRequests, updateSaleRequest, SavedSaleRequest } from '@/services/storageService';
import {
  Calendar,
  MapPin,
  Clock,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  XCircle,
  Eye,
  X,
  User,
  Package,
  FileSpreadsheet,
  ArrowUpDown,
  Filter,
} from 'lucide-react';

interface Appointment {
  appointmentId: number;
  date: string;
  startTime: string;
  endTime: string;
  location: string;
  status: string;
  saleRequest?: SavedSaleRequest;
}

export default function AdminPickupsPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Helper แปลงวันที่เป็นรูปแบบภาษาไทย เช่น วันเสาร์, 15 สิงหาคม 2569
  const formatThaiDate = (dateStr: string) => {
    if (!dateStr) return '';
    try {
      const d = new Date(dateStr + 'T00:00:00');
      return d.toLocaleDateString('th-TH', {
        weekday: 'short',
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  useEffect(() => {
    fetchPickups();
  }, []);

  const fetchPickups = async () => {
    setLoading(true);

    // Read local appointments from mock flow
    const localRequests = getStoredSaleRequests();
    const localAppointments = localRequests
      .filter((r) => r.appointment)
      .map((r) => ({
        ...r.appointment,
        status: r.status === 'COMPLETED' ? 'COMPLETED' : r.status === 'CANCELLED' ? 'CANCELLED' : r.appointment?.status || 'CONFIRMED',
        saleRequest: r,
      })) as Appointment[];

    try {
      const res = await api.get('/admin/appointments');
      if (res.data && res.data.length > 0) {
        // Merge API results with local mocks
        const merged = [...localAppointments, ...res.data];
        // remove duplicates by ID just in case
        const unique = Array.from(new Map(merged.map(item => [item.appointmentId, item])).values());
        setAppointments(unique);
      } else {
        setAppointments(localAppointments);
      }
    } catch (e) {
      if (localAppointments.length > 0) {
        setAppointments(localAppointments);
      } else {
        setAppointments([
          {
            appointmentId: 101,
            date: '2026-08-15',
            startTime: '10:00',
            endTime: '12:00',
            location: '123/45 ถนนสุขุมวิท แขวงห้วยขวาง เขตห้วยขวาง กรุงเทพฯ 10310',
            status: 'CONFIRMED',
            saleRequest: {
              requestId: 101,
              requestDate: '2026-08-14',
              status: 'APPOINTMENT_SCHEDULED',
              memberId: 1,
              memberName: 'สมชาย ใจดี',
              memberEmail: 'somchai.m@email.com',
              items: [
                {
                  productDetailId: 101,
                  quantity: 1,
                  picture: 'https://images.unsplash.com/photo-1580481077197-28562d2ea794?w=500&auto=format&fit=crop&q=60',
                  product: { productName: 'เก้าอี้สำนักงานเพื่อสุขภาพ', category: { categoryId: 1, categoryName: 'เฟอร์นิเจอร์' } },
                  estimatePrice: { estimatedPrice: 1500 }
                }
              ]
            }
          },
          {
            appointmentId: 98,
            date: '2026-08-14',
            startTime: '13:00',
            endTime: '15:00',
            location: 'หมู่บ้านพฤกษา 12 ซอย 3 ถ.พหลโยธิน ปทุมธานี',
            status: 'CONFIRMED',
            saleRequest: {
              requestId: 98,
              requestDate: '2026-08-13',
              status: 'APPOINTMENT_SCHEDULED',
              memberId: 2,
              memberName: 'สมศรี มีทรัพย์',
              memberEmail: 'somsri.m@email.com',
              items: [
                {
                  productDetailId: 201,
                  quantity: 1,
                  picture: 'https://images.unsplash.com/photo-1593359677879-a4bb92f829d1?w=500&auto=format&fit=crop&q=60',
                  product: { productName: 'ทีวี Smart TV 55 นิ้ว 4K', category: { categoryId: 2, categoryName: 'เครื่องใช้ไฟฟ้า' } },
                  estimatePrice: { estimatedPrice: 5000 }
                }
              ]
            }
          }
        ]);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async (aptId: number) => {
    if (!window.confirm(`คุณแน่ใจหรือไม่ว่าต้องการยกเลิกการนัดหมาย #${aptId}?`)) return;

    try {
      await api.put(`/appointment/cancel/${aptId}`);
    } catch (e) {
      // Ignore API errors for mock flow
    }

    // Update local storage
    const requests = getStoredSaleRequests();
    const req = requests.find(r => r.appointment?.appointmentId === aptId);
    if (req) {
      updateSaleRequest(req.requestId, {
        status: 'CANCELLED',
        appointment: { ...req.appointment!, status: 'CANCELLED' }
      });
    }

    // Refresh data
    fetchPickups();
    if (selectedAppointment?.appointmentId === aptId) {
      setSelectedAppointment(null);
    }
  };

  // เรียงลำดับนัดหมายตามวันที่ลงขายล่าสุด (Latest Sale Request Date Sorting)
  const sortedAppointments = useMemo(() => {
    let list = [...appointments];
    if (statusFilter !== 'ALL') {
      list = list.filter((a) => a.status === statusFilter);
    }
    return list.sort((a, b) => {
      // 1. เรียงตามวันที่ลงขาย (requestDate)
      const dateA = new Date(a.saleRequest?.requestDate || a.date || '').getTime();
      const dateB = new Date(b.saleRequest?.requestDate || b.date || '').getTime();
      if (dateB !== dateA) {
        return sortOrder === 'desc' ? dateB - dateA : dateA - dateB;
      }
      // 2. หากวันลงขายเดียวกัน เรียงตาม requestId ล่าสุด
      const reqIdA = a.saleRequest?.requestId || a.appointmentId || 0;
      const reqIdB = b.saleRequest?.requestId || b.appointmentId || 0;
      return sortOrder === 'desc' ? reqIdB - reqIdA : reqIdA - reqIdB;
    });
  }, [appointments, sortOrder, statusFilter]);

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

      <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm space-y-2">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-indigo-100 text-indigo-600 rounded-xl flex items-center justify-center font-bold">
            <Calendar className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">รายการตารางนัดหมายเข้ารับสินค้า</h1>
            <p className="text-xs text-slate-500">ตรวจสอบรายละเอียดนัดหมาย พิกัดสถานที่ และดำเนินการสรุปราคาสุดท้ายหน้างาน เรียงตามวันที่ลงขายล่าสุด</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden divide-y divide-slate-100">
        <div className="p-6 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h3 className="font-bold text-slate-900 text-base">ตารางการเข้ารับสินค้าทั้งหมด</h3>
            <span className="text-xs text-slate-500">
              เรียงตามวันที่ลงขายล่าสุด (รวม {sortedAppointments.length} นัดหมาย)
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
            {/* ตัวกรองสถานะ */}
            <div className="flex items-center space-x-1 bg-white p-1 rounded-xl border border-slate-200 text-xs shadow-xs">
              {[
                { key: 'ALL', label: 'ทั้งหมด' },
                { key: 'CONFIRMED', label: 'รอนัดหมาย' },
                { key: 'COMPLETED', label: 'เข้ารับแล้ว' },
                { key: 'CANCELLED', label: 'ยกเลิกแล้ว' },
              ].map((st) => (
                <button
                  key={st.key}
                  type="button"
                  onClick={() => setStatusFilter(st.key)}
                  className={`px-3 py-1.5 rounded-lg font-medium transition cursor-pointer ${
                    statusFilter === st.key
                      ? 'bg-indigo-600 text-white shadow-xs font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>

            {/* ปุ่มสลับลำดับ เรียงวันและเวลา */}
            <button
              type="button"
              onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
              className="inline-flex items-center space-x-1.5 bg-white hover:bg-slate-50 text-slate-700 px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold transition cursor-pointer shadow-xs"
              title="คลิกเพื่อสลับลำดับการเรียง"
            >
              <ArrowUpDown className="w-3.5 h-3.5 text-indigo-600" />
              <span>
                {sortOrder === 'desc' ? 'วันที่ลงขาย: ล่าสุด ➔ เก่าสุด' : 'วันที่ลงขาย: เก่าสุด ➔ ล่าสุด'}
              </span>
            </button>
          </div>
        </div>

        {sortedAppointments.length === 0 ? (
          <div className="p-12 text-center text-slate-400 space-y-2">
            <Calendar className="w-10 h-10 mx-auto text-slate-300" />
            <p className="text-sm font-medium">ไม่พบนัดหมายในหมวดหมู่ที่เลือก</p>
          </div>
        ) : (
          sortedAppointments.map((apt) => (
            <div key={apt.appointmentId} className="p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 hover:bg-slate-50 transition">
              <div className="space-y-2 flex-1">
                <div className="flex items-center space-x-3">
                  <span className="font-bold text-slate-900 text-base">นัดหมาย #{apt.appointmentId}</span>
                  <span className={`text-xs font-semibold px-3 py-0.5 rounded-full border ${apt.status === 'COMPLETED'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : apt.status === 'CANCELLED'
                        ? 'bg-red-50 text-red-700 border-red-200'
                        : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                    }`}>
                    {apt.status === 'COMPLETED' ? 'เข้ารับและชำระแล้ว' : apt.status === 'CANCELLED' ? 'ยกเลิกแล้ว' : 'รอนัดหมายเข้ารับ'}
                  </span>
                  {apt.saleRequest && (
                    <span className="text-xs text-slate-400 font-medium">
                      (คำขอขาย #{apt.saleRequest.requestId})
                    </span>
                  )}
                </div>

                {apt.saleRequest && (
                  <div className="flex items-center space-x-2 text-xs text-slate-600">
                    <User className="w-3.5 h-3.5 text-blue-600" />
                    <span>ผู้ขายนัดหมาย: {apt.saleRequest.memberName || 'สมาชิก'} ({apt.saleRequest.memberEmail || '-'})</span>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
                  <div className="flex items-center space-x-1.5">
                    <Calendar className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                    <span className="font-semibold text-slate-800">วันที่: {apt.date}</span>
                    <span className="text-slate-400 font-normal">({formatThaiDate(apt.date)})</span>
                  </div>
                  <div className="flex items-center space-x-1.5">
                    <Clock className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                    <span className="font-semibold text-indigo-700">เวลา: {apt.startTime} - {apt.endTime} น.</span>
                  </div>
                  {(() => {
                    const total = apt.saleRequest?.finalPrice || apt.saleRequest?.items?.reduce(
                      (sum, it) => sum + (it.estimatePrice?.estimatedPrice || (it as any).estimatedPrice || 0) * (it.quantity || 1),
                      0
                    );
                    return total ? (
                      <div className="flex items-center space-x-1 font-bold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-lg border border-amber-200">
                        <span>รวมราคา: ฿{total.toLocaleString()}</span>
                      </div>
                    ) : null;
                  })()}
                </div>

                <div className="flex items-start space-x-1.5 text-xs text-slate-500 pt-0.5">
                  <MapPin className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                  <span>{apt.location}</span>
                </div>
              </div>

            <div className="w-full md:w-auto flex flex-wrap sm:flex-row justify-end border-t md:border-t-0 pt-3 md:pt-0 gap-2 shrink-0">
              {/* ลิงก์ไปยังหน้าดูรายละเอียดนัดหมาย (พร้อมแผนที่นำทาง) */}
              <Link
                href={`/admin/pickups/${apt.appointmentId}`}
                className="bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold px-4 py-2.5 rounded-xl transition flex items-center justify-center space-x-1.5 border border-slate-200"
              >
                <Eye className="w-4 h-4 text-slate-600" />
                <span>ดูรายละเอียด</span>
              </Link>

              {apt.status === 'CANCELLED' ? (
                <span className="text-red-500 text-xs font-semibold px-4 py-2.5">นัดหมายนี้ถูกยกเลิกแล้ว</span>
              ) : apt.status !== 'COMPLETED' ? (
                <>
                  <Link
                    href={`/admin/pickups/${apt.appointmentId}/cancel`}
                    className="bg-white hover:bg-red-50 text-red-600 border border-red-200 text-xs font-semibold px-4 py-2.5 rounded-xl transition flex items-center justify-center space-x-1"
                  >
                    <XCircle className="w-4 h-4" />
                    <span>ยกเลิกนัดหมาย</span>
                  </Link>
                  <Link
                    href={`/admin/pickups/${apt.appointmentId}/calculate`}
                    className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-5 py-2.5 rounded-xl transition shadow-md shadow-blue-600/20 flex items-center justify-center space-x-1"
                  >
                    <span>คำนวณราคาหน้างาน</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </>
              ) : (
                <Link
                  href={`/member/receipt/${apt.appointmentId}`}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold px-4 py-2.5 rounded-xl transition flex items-center justify-center space-x-1 border border-slate-200"
                >
                  <span>ดูใบเสร็จธุรกรรม</span>
                </Link>
              )}
            </div>
          </div>
        )))}
      </div>
    </div>
  );
}
