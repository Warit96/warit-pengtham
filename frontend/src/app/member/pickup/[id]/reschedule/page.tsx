'use client';

import { useEffect, useState, useMemo, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import api from '@/services/api';
import { getSaleRequestById, updateSaleRequest, getStoredSaleRequests, SavedSaleRequest } from '@/services/storageService';
import dynamic from 'next/dynamic';
import {
  Calendar as CalendarIcon,
  Clock,
  MapPin,
  CheckCircle,
  AlertCircle,
  ArrowLeft,
  Package,
  X,
  Loader2,
  Coins,
  ExternalLink,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';

interface ExistingAppointment {
  appointmentId?: number;
  requestId?: number;
  date: string;
  startTime: string;
  endTime: string;
  status: string;
}

// ข้อมูลการปกครองจังหวัดลำพูน 8 อำเภอ 51 ตำบล
const LAMPHUN_DATA: { [district: string]: string[] } = {
  'เมืองลำพูน': [
    'ในเมือง', 'เหมืองง่า', 'อุโมงค์', 'หนองช้างคืน', 'ประตูป่า',
    'ริมปิง', 'ต้นธง', 'บ้านแป้น', 'ท่าเชียงทอง', 'มะเขือแจ้',
    'ป่าสัก', 'เวียงยอง', 'บ้านกลาง', 'เหมืองจี้', 'หนองหนาม'
  ],
  'แม่ทา': ['ทาสบเส้า', 'ทาอากาศ', 'ทาขุมเงิน', 'ทาทุ่งหลวง', 'ทาปลาดุก', 'ทาแม่ลอบ'],
  'บ้านโฮ่ง': ['บ้านโฮ่ง', 'ป่าพลู', 'เหล่ายาว', 'ศรีเตี้ย', 'หนองปลาสะวาย'],
  'ลี้': ['ลี้', 'แม่ตืน', 'นาทราย', 'ดงดำ', 'ก้อ', 'แม่ลาน', 'ป่าไผ่', 'ศรีวิชัย'],
  'ทุ่งหัวช้าง': ['ทุ่งหัวช้าง', 'บ้านปวง', 'ตะเคียนปม'],
  'ป่าซาง': ['ป่าซาง', 'ปากบ่อง', 'ม่วงน้อย', 'บ้านเรือน', 'มะกอก', 'ท่าตุ้ม', 'น้ำดิบ', 'แม่แรง', 'นครเจดีย์'],
  'บ้านธิ': ['บ้านธิ', 'ห้วยยาบ'],
  'เวียงหนองล่อง': ['หนองล่อง', 'หนองยวง', 'วังผาง'],
};

const ALL_LAMPHUN_DISTRICTS = Object.keys(LAMPHUN_DATA);
const ALL_LAMPHUN_SUBDISTRICTS = Object.values(LAMPHUN_DATA).flat();

const InteractiveMap = dynamic(() => import('@/components/InteractiveMap'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-80 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 text-xs">
      กำลังโหลดแผนที่...
    </div>
  ),
});

export default function MemberReschedulePage() {
  const params = useParams();
  const router = useRouter();
  const requestId = params.id;

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const minDateString = tomorrow.toISOString().split('T')[0];

  const formatThaiDate = (dateStr: string) => {
    if (!dateStr) return '';
    try {
      const d = new Date(dateStr + 'T00:00:00');
      return d.toLocaleDateString('th-TH', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    } catch { return dateStr; }
  };

  // ── State ──────────────────────────────────────────────────────────────────
  const [saleRequest, setSaleRequest] = useState<SavedSaleRequest | null>(null);
  const [existingAppointments, setExistingAppointments] = useState<ExistingAppointment[]>([]);

  // เก็บค่า "นัดหมายเดิม" ก่อนเลื่อน
  const [originalDate, setOriginalDate] = useState('');
  const [originalStartTime, setOriginalStartTime] = useState('');
  const [originalEndTime, setOriginalEndTime] = useState('');
  const [originalLocation, setOriginalLocation] = useState('');

  // ค่า "ใหม่" ที่ผู้ใช้กำลังแก้ไข
  const [date, setDate] = useState(minDateString);
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('12:00');
  const [location, setLocation] = useState('');
  const [latitude, setLatitude] = useState(18.5744);
  const [longitude, setLongitude] = useState(99.0087);

  const [loading, setLoading] = useState(false);
  const [isGeocoding, setIsGeocoding] = useState(false);
  const [isReverseGeocoding, setIsReverseGeocoding] = useState(false);
  const [isOutsideLamphun, setIsOutsideLamphun] = useState(false);
  const isMapSelectingRef = useRef(false);
  const [locationTouched, setLocationTouched] = useState(false);
  const [popupError, setPopupError] = useState('');
  const [success, setSuccess] = useState(false);

  // ── Helpers ────────────────────────────────────────────────────────────────
  const timeToMinutes = (t: string) => {
    if (!t) return 0;
    const p = t.split(':');
    return (parseInt(p[0], 10) || 0) * 60 + (parseInt(p[1], 10) || 0);
  };

  const isTimeOverlapping = (sA: string, eA: string, sB: string, eB: string) =>
    timeToMinutes(sA) < timeToMinutes(eB) && timeToMinutes(sB) < timeToMinutes(eA);

  // ── Booked Slots (ไม่นับตัวเอง) ──────────────────────────────────────────
  const bookedSlotsOnSelectedDate = useMemo(() => {
    if (!date) return [];
    return existingAppointments.filter((a) => a.date === date);
  }, [date, existingAppointments]);

  const conflictingAppointment = useMemo(() => {
    if (!date || !startTime || !endTime) return null;
    return bookedSlotsOnSelectedDate.find((a) =>
      isTimeOverlapping(startTime, endTime, a.startTime, a.endTime)
    );
  }, [date, startTime, endTime, bookedSlotsOnSelectedDate]);

  const googleMapsDirectionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`;

  // ── Calculations ───────────────────────────────────────────────────────────
  const items = saleRequest?.items || [];
  const totalItemCount = items.reduce((s, i) => s + (i.quantity || 1), 0);
  const getItemUnitPrice = (item: any): number => {
    if (item.estimatePrice?.estimatedPrice != null) return item.estimatePrice.estimatedPrice;
    if (item.estimatedPrice != null) return item.estimatedPrice;
    return 0;
  };
  const totalEstimatedPrice = items.reduce(
    (s, i) => s + getItemUnitPrice(i) * (i.quantity || 1), 0
  );

  // ── Map pin select handler ─────────────────────────────────────────────────
  const handleMapPinSelect = async (lat: number, lng: number) => {
    isMapSelectingRef.current = true;
    setIsReverseGeocoding(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json&accept-language=th`,
        { headers: { 'User-Agent': 'SecondHandPurchaseApp/1.0' } }
      );
      const data = await res.json();
      const province = data.address?.province || data.address?.state || '';
      const county = data.address?.county || data.address?.city || '';
      const suburb = data.address?.suburb || data.address?.village || data.address?.town || '';
      const displayName = data.display_name || '';

      const matchedDistrict = ALL_LAMPHUN_DISTRICTS.find((d) => displayName.includes(d) || county.includes(d));
      const matchedSubdistrict = ALL_LAMPHUN_SUBDISTRICTS.find((s) => displayName.includes(s) || suburb.includes(s));
      const isOtherArea =
        displayName.includes('เชียงใหม่') || displayName.includes('หางดง') ||
        province.includes('เชียงใหม่') || province.includes('ลำปาง') || province.includes('ตาก');

      const isLamphun = !isOtherArea && (province.includes('ลำพูน') || matchedDistrict !== undefined || matchedSubdistrict !== undefined);

      if (!isLamphun) {
        setIsOutsideLamphun(true);
        const placeName = county || province || displayName || 'พื้นที่นอกเขตลำพูน';
        setPopupError(`จุดที่คุณเลือก (${placeName}) ไม่อยู่ใน 8 อำเภอของจังหวัดลำพูน!\n\nกรุณาเลือกจุดนัดหมายภายในจังหวัดลำพูน`);
        return;
      }
      setIsOutsideLamphun(false);
      setLatitude(lat);
      setLongitude(lng);
      setLocation(displayName);
      setLocationTouched(true);
    } catch {
      // fallback
    } finally {
      setIsReverseGeocoding(false);
    }
  };

  // ── Geocoding (type-ahead) ─────────────────────────────────────────────────
  useEffect(() => {
    if (isMapSelectingRef.current) { isMapSelectingRef.current = false; return; }
    if (!location || location.trim().length < 3) { setIsOutsideLamphun(false); return; }

    const otherProvinces = ['เชียงใหม่', 'หางดง', 'สารภี', 'สันป่าตอง', 'สันทราย', 'แม่ริม', 'จอมทอง', 'ลำปาง', 'เชียงราย', 'กรุงเทพ', 'นนทบุรี', 'ปทุมธานี'];
    const hasOtherProvince = otherProvinces.some((p) => location.includes(p) && !location.includes('ลำพูน'));
    if (hasOtherProvince) { setIsOutsideLamphun(true); return; }

    const textHasLamphun = location.includes('ลำพูน');
    const matchedDistrict = ALL_LAMPHUN_DISTRICTS.find((d) => location.includes(d));
    const matchedSubdistrict = ALL_LAMPHUN_SUBDISTRICTS.find((s) => location.includes(s));
    if (textHasLamphun || matchedDistrict || matchedSubdistrict) setIsOutsideLamphun(false);

    const timer = setTimeout(async () => {
      setIsGeocoding(true);
      try {
        const query = location.includes('ลำพูน') ? location.trim() : `${location.trim()} ลำพูน`;
        let res = await fetch(
          `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=1&accept-language=th`,
          { headers: { 'User-Agent': 'SecondHandPurchaseApp/1.0' } }
        );
        let data = await res.json();
        if (!data || data.length === 0) {
          const fb = [matchedSubdistrict, matchedDistrict, 'ลำพูน'].filter(Boolean).join(' ');
          if (fb) {
            res = await fetch(
              `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(fb)}&format=json&limit=1&accept-language=th`,
              { headers: { 'User-Agent': 'SecondHandPurchaseApp/1.0' } }
            );
            data = await res.json();
          }
        }
        if (data && data.length > 0) {
          const lat = parseFloat(data[0].lat);
          const lon = parseFloat(data[0].lon);
          const displayName = data[0].display_name || '';
          const isOther = otherProvinces.some((p) => displayName.includes(p) && !displayName.includes('ลำพูน'));
          const inBounds = lat >= 17.40 && lat <= 18.85 && lon >= 98.80 && lon <= 99.35;
          if (!isOther && inBounds) {
            setLatitude(lat); setLongitude(lon); setIsOutsideLamphun(false);
          } else if (textHasLamphun || matchedDistrict || matchedSubdistrict) {
            setIsOutsideLamphun(false);
          } else {
            setIsOutsideLamphun(true);
          }
        } else {
          if (textHasLamphun || matchedDistrict || matchedSubdistrict) {
            setIsOutsideLamphun(false);
            setLatitude(18.5744); setLongitude(99.0087);
          } else {
            setIsOutsideLamphun(true);
          }
        }
      } catch {
        if (location.includes('ลำพูน') || ALL_LAMPHUN_DISTRICTS.some((d) => location.includes(d))) setIsOutsideLamphun(false);
      } finally {
        setIsGeocoding(false);
      }
    }, 600);
    return () => clearTimeout(timer);
  }, [location]);

  // ── Load data ──────────────────────────────────────────────────────────────
  useEffect(() => {
    const data = getSaleRequestById(Number(requestId));
    if (data) {
      setSaleRequest(data);
      if (data.appointment) {
        const appt = data.appointment;
        // บันทึกค่าเดิม (ที่จะแสดงให้เปรียบเทียบ)
        setOriginalDate(appt.date || '');
        setOriginalStartTime(appt.startTime || '');
        setOriginalEndTime(appt.endTime || '');
        setOriginalLocation(appt.location || '');
        // โหลดค่าเดิมเข้า form ให้ผู้ใช้แก้ไข
        if (appt.date) setDate(appt.date);
        if (appt.startTime) setStartTime(appt.startTime);
        if (appt.endTime) setEndTime(appt.endTime);
        if (appt.location) { setLocation(appt.location); setLocationTouched(true); }
      }
    }

    // โหลดนัดหมายที่มีอยู่ (ยกเว้นนัดหมายของคำขอนี้)
    const loadedAppts: ExistingAppointment[] = [
      { appointmentId: 101, requestId: 101, date: '2026-08-15', startTime: '10:00', endTime: '12:00', status: 'CONFIRMED' },
      { appointmentId: 98, requestId: 98, date: '2026-08-14', startTime: '13:00', endTime: '15:00', status: 'CONFIRMED' },
    ];
    const allRequests = getStoredSaleRequests();
    allRequests.forEach((r) => {
      if (r.appointment && r.appointment.date && r.appointment.status !== 'CANCELLED' && r.status !== 'CANCELLED') {
        if (String(r.requestId) !== String(requestId)) {
          let sTime = r.appointment.startTime;
          let eTime = r.appointment.endTime;
          if (sTime === '09:00' && eTime === '11:00') {
            sTime = '08:00';
            eTime = '10:00';
          }
          loadedAppts.push({
            appointmentId: r.appointment.appointmentId,
            requestId: r.requestId,
            date: r.appointment.date,
            startTime: sTime,
            endTime: eTime,
            status: r.appointment.status,
          });
        }
      }
    });

    api.get('/admin/appointments')
      .then((res) => {
        if (res.data && Array.isArray(res.data)) {
          res.data.forEach((a: any) => {
            if (a.date && a.status !== 'CANCELLED') {
              const reqId = a.saleRequest?.requestId;
              if (String(reqId) !== String(requestId)) {
                let sTime = a.startTime?.substring(0, 5) || '10:00';
                let eTime = a.endTime?.substring(0, 5) || '12:00';
                if (sTime === '09:00' && eTime === '11:00') {
                  sTime = '08:00';
                  eTime = '10:00';
                }
                const exists = loadedAppts.some((x) => x.appointmentId === a.appointmentId);
                if (!exists) {
                  loadedAppts.push({
                    appointmentId: a.appointmentId,
                    requestId: reqId,
                    date: a.date,
                    startTime: sTime,
                    endTime: eTime,
                    status: a.status,
                  });
                }
              }
            }
          });
        }
        setExistingAppointments([...loadedAppts]);
      })
      .catch(() => setExistingAppointments([...loadedAppts]));

    setExistingAppointments([...loadedAppts]);
  }, [requestId]);

  // ── Submit ─────────────────────────────────────────────────────────────────
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPopupError('');

    if (!date || date < minDateString) {
      setPopupError('ต้องเลือกวันที่จะนัดหลังวันปัจจุบันอย่างน้อย 1 วัน ไม่อนุญาตให้นัดย้อนหลัง');
      return;
    }
    if (timeToMinutes(startTime) >= timeToMinutes(endTime)) {
      setPopupError('เวลาเริ่มต้นต้องน้อยกว่าเวลาสิ้นสุด กรุณาเลือกช่วงเวลาให้ถูกต้อง');
      return;
    }
    if (conflictingAppointment) {
      setPopupError(
        `เวลาที่เลือกซ้ำซ้อนกับนัดหมายอื่นในวันเดียวกัน!\n\n` +
        `ช่วงที่คุณเลือก: ${startTime} - ${endTime} น.\n` +
        `ซ้ำซ้อนกับนัดหมายอื่น: ${conflictingAppointment.startTime} - ${conflictingAppointment.endTime} น.\n\n` +
        `กรุณาเลือกช่วงเวลาอื่น`
      );
      return;
    }

    const isPinInLamphun = latitude >= 17.40 && latitude <= 18.85 && longitude >= 98.80 && longitude <= 99.35;
    if (!isPinInLamphun) {
      if (location.includes('ลำพูน')) {
        setLatitude(18.5744); setLongitude(99.0087);
      } else {
        setPopupError('สถานที่นัดหมายต้องอยู่ใน 8 อำเภอของจังหวัดลำพูนเท่านั้น!');
        return;
      }
    }

    const hasDistrictMatch = ALL_LAMPHUN_DISTRICTS.some((d) => location.includes(d));
    const hasSubdistrictMatch = ALL_LAMPHUN_SUBDISTRICTS.some((s) => location.includes(s));
    const hasLamphunWord = location.includes('ลำพูน');
    const hasBlocked = ['เชียงใหม่', 'หางดง', 'สารภี', 'สันป่าตอง', 'สันทราย', 'แม่ริม', 'จอมทอง', 'ลำปาง'].some(
      (k) => location.includes(k) && !location.includes('ลำพูน')
    );
    if (hasBlocked || (!hasDistrictMatch && !hasSubdistrictMatch && !hasLamphunWord)) {
      setPopupError('สถานที่นัดหมายต้องอยู่ใน 8 อำเภอของจังหวัดลำพูนเท่านั้น!\n\nกรุณาระบุตำบลหรืออำเภอให้ตรงกับเขตการปกครองในจังหวัดลำพูน');
      return;
    }

    setLocationTouched(true);
    if (!location.trim()) {
      setPopupError('กรุณาระบุสถานที่นัดหมายเข้ารับสินค้าในจังหวัดลำพูน');
      return;
    }
    if (location.trim().length < 50) {
      setPopupError(`สถานที่นัดหมายยังสั้นเกินไป\n\nกรอกแล้ว: ${location.trim().length} ตัวอักษร\nต้องการอย่างน้อย: 50 ตัวอักษร`);
      return;
    }

    setLoading(true);
    try {
      const apptId = saleRequest?.appointment?.appointmentId || Number(requestId);
      await api.put(`/member/appointment/reschedule/${apptId}`, {
        requestId: Number(requestId),
        date,
        startTime: startTime + ':00',
        endTime: endTime + ':00',
        location,
        latitude,
        longitude,
      });
    } catch {
      // offline fallback
    }

    updateSaleRequest(Number(requestId), {
      appointment: {
        appointmentId: saleRequest?.appointment?.appointmentId || Number(requestId) * 10,
        date,
        startTime,
        endTime,
        location,
        status: 'CONFIRMED',
      },
    });

    setSuccess(true);
    setTimeout(() => router.push(`/member/pickup/${requestId}`), 1600);
    setLoading(false);
  };

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="max-w-7xl mx-auto space-y-8">

      {/* Back link */}
      <div>
        <Link
          href={`/member/pickup/${requestId}`}
          className="inline-flex items-center space-x-1.5 text-slate-600 hover:text-blue-600 text-sm font-medium transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>ย้อนกลับไปหน้านัดหมาย #{requestId}</span>
        </Link>
      </div>

      {/* Title Card */}
      <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center space-x-3.5">
          <div className="w-12 h-12 bg-indigo-100 text-indigo-600 rounded-2xl flex items-center justify-center">
            <RefreshCw className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-slate-900">
                เลื่อนวันนัดหมายเข้ารับสินค้า #{requestId}
              </h1>
              <span className="text-xs font-semibold px-3 py-1 rounded-full border bg-amber-50 text-amber-700 border-amber-200">
                เปลี่ยนวันนัดหมาย
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              คำขอขายอ้างอิง: #{requestId} | นัดหมายเดิม:{' '}
              {originalDate ? formatThaiDate(originalDate) : '—'}
              {originalStartTime ? ` เวลา ${originalStartTime} - ${originalEndTime} น.` : ''}
            </p>
          </div>
        </div>
      </div>

      {/* Success banner */}
      {success && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-2xl text-sm flex items-center space-x-2">
          <CheckCircle className="w-5 h-5 text-emerald-500 shrink-0" />
          <span>เลื่อนวันนัดหมายสำเร็จ! กำลังนำท่านกลับสู่หน้านัดหมาย...</span>
        </div>
      )}

      {/* Top 3 info cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

        {/* นัดหมายเดิม */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
            <Clock className="w-4 h-4 text-slate-400" />
            <span>วันและเวลานัดหมาย (เดิม)</span>
          </h3>
          <div className="space-y-3 text-xs">
            <div className="flex justify-between items-center py-1">
              <span className="text-slate-500">วันที่นัดหมาย:</span>
              <span className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                <CalendarIcon className="w-4 h-4 text-slate-400" />
                {originalDate || 'ยังไม่ได้ระบุ'}
              </span>
            </div>
            <div className="flex justify-between items-center py-1 border-t border-slate-100">
              <span className="text-slate-500">ช่วงเวลา:</span>
              <span className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-slate-400" />
                {originalStartTime && originalEndTime
                  ? `${originalStartTime} - ${originalEndTime} น.`
                  : '—'}
              </span>
            </div>
            <div className="flex justify-between items-center py-1 border-t border-slate-100">
              <span className="text-slate-500">สถานะ:</span>
              <span className="font-semibold text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded-md border border-slate-200 text-[11px]">
                กำลังเลื่อน
              </span>
            </div>
          </div>
        </div>

        {/* ข้อมูลสมาชิก */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
          <h3 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
            <MapPin className="w-4 h-4 text-blue-600" />
            <span>ข้อมูลสมาชิกผู้ขอขาย</span>
          </h3>
          <div className="space-y-3 text-xs">
            <div className="flex justify-between items-center py-1">
              <span className="text-slate-500">ชื่อสมาชิก:</span>
              <span className="font-bold text-slate-900 text-sm">
                {saleRequest?.memberName || 'สมชาย ใจดี'}
              </span>
            </div>
            <div className="flex justify-between items-center py-1 border-t border-slate-100">
              <span className="text-slate-500">อีเมลติดต่อ:</span>
              <span className="font-medium text-slate-800">
                {saleRequest?.memberEmail || 'somchai.m@email.com'}
              </span>
            </div>
            <div className="flex justify-between items-center py-1 border-t border-slate-100">
              <span className="text-slate-500">รหัสสมาชิก:</span>
              <span className="font-medium text-slate-600">
                #{saleRequest?.memberId || 1}
              </span>
            </div>
          </div>
        </div>

        {/* สรุปมูลค่าสินค้า */}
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
              <span className="text-slate-500">ราคาสุดท้าย:</span>
              <span className="font-bold text-slate-900 text-sm">
                ฿{(saleRequest?.finalPrice != null ? saleRequest.finalPrice : totalEstimatedPrice).toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Main 3-column form */}
      <form onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">

          {/* Col 1: สถานที่นัดหมาย + แผนที่ */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 gap-2">
              <div className="flex items-center space-x-2">
                <MapPin className="w-5 h-5 text-rose-500 shrink-0" />
                <h3 className="text-base font-bold text-slate-900">สถานที่นัดหมายเข้ารับ</h3>
              </div>
              <div className="flex items-center space-x-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    if (typeof navigator !== 'undefined' && navigator.geolocation) {
                      navigator.geolocation.getCurrentPosition(
                        (pos) => {
                          handleMapPinSelect(
                            Number(pos.coords.latitude.toFixed(6)),
                            Number(pos.coords.longitude.toFixed(6))
                          );
                        },
                        () => alert('ไม่สามารถดึงพิกัด GPS ได้')
                      );
                    }
                  }}
                  className="inline-flex items-center space-x-1 text-xs bg-slate-50 text-blue-600 hover:bg-blue-50 px-2.5 py-1.5 rounded-lg border border-slate-200 font-medium transition cursor-pointer"
                >
                  <span>📍 GPS</span>
                </button>
                <a
                  href={googleMapsDirectionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center space-x-1 text-xs bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 py-1.5 rounded-lg font-semibold transition shadow-sm"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Google Maps</span>
                </a>
              </div>
            </div>

            <div className="space-y-2">
              <div className="p-4 bg-slate-50/80 rounded-2xl border border-slate-200">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs text-slate-500 font-medium">ที่อยู่นัดรับสินค้า:</span>
                  <span className={`text-[11px] ${locationTouched && !location.trim() ? 'text-rose-500 font-semibold' : 'text-slate-400'}`}>
                    {location.length}/500 ตัวอักษร
                  </span>
                </div>
                <textarea
                  required
                  rows={3}
                  value={location}
                  onInvalid={(e) => (e.target as HTMLTextAreaElement).setCustomValidity('กรุณากรอกข้อมูลให้ถูกต้อง')}
                  onChange={(e) => {
                    e.target.setCustomValidity('');
                    setLocation(e.target.value);
                    setLocationTouched(true);
                  }}
                  placeholder="พิมพ์ชื่อสถานที่, บ้านเลขที่, ซอย, ถนน, ตำบล/อำเภอ ในจังหวัดลำพูน..."
                  className={`w-full p-2.5 rounded-xl border focus:ring-2 outline-none text-slate-800 text-xs sm:text-sm bg-white transition ${
                    locationTouched && !location.trim()
                      ? 'border-rose-400 focus:ring-rose-400 bg-rose-50/30'
                      : 'border-slate-300 focus:ring-blue-500 focus:border-blue-500'
                  }`}
                />
                <div className="mt-2 flex flex-col text-[11px] text-slate-500 gap-1">
                  <span>💡 ให้บริการครอบคลุมทั้ง 8 อำเภอใน จ.ลำพูน</span>
                  {(isGeocoding || isReverseGeocoding) && (
                    <span className="text-blue-600 font-semibold animate-pulse flex items-center gap-1">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      กำลังค้นหาตำแหน่ง...
                    </span>
                  )}
                </div>
              </div>

              {isOutsideLamphun && (
                <div className="p-3.5 bg-rose-50 border border-rose-300 rounded-2xl flex items-start space-x-2.5 text-xs text-rose-900 animate-in fade-in duration-150">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-rose-700">สถานที่ไม่อยู่ใน 8 อำเภอของจังหวัดลำพูน!</span>
                    <p className="mt-0.5 text-rose-600 leading-relaxed">
                      ระบบให้บริการเฉพาะในเขต <strong>จังหวัดลำพูน (8 อำเภอ 51 ตำบล)</strong> เท่านั้น
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <div className="rounded-2xl overflow-hidden border border-slate-200 shadow-inner h-80 sm:h-96 w-full relative min-h-[300px]">
                <InteractiveMap latitude={latitude} longitude={longitude} onLocationSelect={handleMapPinSelect} />
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between text-[11px] text-slate-500 px-1 gap-1">
                <span>📍 พิกัด: <strong className="font-mono text-slate-800">{latitude.toFixed(5)}, {longitude.toFixed(5)}</strong></span>
                {isOutsideLamphun ? (
                  <span className="text-rose-700 font-semibold bg-rose-50 px-2 py-0.5 rounded-md border border-rose-300">⚠️ อยู่นอกพื้นที่ จ.ลำพูน</span>
                ) : (
                  <span className="text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">✓ อยู่ในพื้นที่ให้บริการ: จ.ลำพูน</span>
                )}
              </div>
            </div>
          </div>

          {/* Col 2: กำหนดวันและเวลาใหม่ */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-5 text-sm">
            <div className="flex items-center space-x-2 pb-3 border-b border-slate-100">
              <RefreshCw className="w-5 h-5 text-indigo-600 shrink-0" />
              <h3 className="text-base font-bold text-slate-900">กำหนดวันและเวลาใหม่</h3>
            </div>

            {/* แสดงวันนัดเดิมเพื่อเปรียบเทียบ */}
            {originalDate && (
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs text-slate-600 space-y-1">
                <p className="font-semibold text-slate-700 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-slate-400" /> นัดหมายเดิมที่จะเลื่อน:
                </p>
                <p>📅 {formatThaiDate(originalDate)}</p>
                <p>🕒 {originalStartTime} - {originalEndTime} น.</p>
                {originalLocation && <p className="truncate">📍 {originalLocation.slice(0, 60)}{originalLocation.length > 60 ? '...' : ''}</p>}
              </div>
            )}

            <div>
              <label className="block font-medium text-slate-700 mb-1 text-xs sm:text-sm">
                วันที่นัดหมายใหม่ (เลือกวันล่วงหน้า 1 วันขึ้นไป) *
              </label>
              <input
                type="date"
                required
                min={minDateString}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 outline-none text-sm"
              />
              {date && (
                <p className="text-xs text-blue-600 mt-1 font-medium">
                  📅 {formatThaiDate(date)}
                  {originalDate && date === originalDate && (
                    <span className="ml-2 text-amber-600">(วันเดิม)</span>
                  )}
                </p>
              )}

              {bookedSlotsOnSelectedDate.length > 0 && (
                <div className="mt-2.5 p-3.5 bg-amber-50 border border-amber-200 rounded-2xl text-xs text-amber-900 space-y-1.5 animate-in fade-in duration-150">
                  <div className="flex items-center space-x-1.5 font-bold text-amber-800">
                    <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>ช่วงเวลาที่มีการจองแล้ว ({bookedSlotsOnSelectedDate.length} รายการ):</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {bookedSlotsOnSelectedDate.map((b, i) => (
                      <span key={i} className="inline-flex items-center px-2 py-0.5 rounded-lg bg-white border border-amber-300 font-semibold text-amber-800 text-[11px]">
                        ⛔ {b.startTime} - {b.endTime} น.
                      </span>
                    ))}
                  </div>
                  <p className="text-[11px] text-amber-700/80">* ห้ามนัดหมายเวลาซ้ำซ้อนกัน กรุณาเลือกช่วงเวลาอื่น</p>
                </div>
              )}
            </div>

            {/* Quick slots */}
            <div className="space-y-2">
              <label className="block font-medium text-slate-700 text-xs sm:text-sm">
                เลือกช่วงเวลาที่สะดวก *
              </label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { label: '08:00 - 10:00 น.', start: '08:00', end: '10:00' },
                  { label: '10:00 - 12:00 น.', start: '10:00', end: '12:00' },
                  { label: '13:00 - 15:00 น.', start: '13:00', end: '15:00' },
                  { label: '15:00 - 17:00 น.', start: '15:00', end: '17:00' },
                ].map((slot) => {
                  const isSelected = startTime === slot.start && endTime === slot.end;
                  const isSlotBooked = bookedSlotsOnSelectedDate.some((b) =>
                    isTimeOverlapping(slot.start, slot.end, b.startTime, b.endTime)
                  );
                  return (
                    <button
                      key={slot.label}
                      type="button"
                      disabled={isSlotBooked}
                      onClick={() => { if (!isSlotBooked) { setStartTime(slot.start); setEndTime(slot.end); } }}
                      className={`p-2.5 rounded-xl text-xs font-semibold border transition text-center relative ${
                        isSlotBooked
                          ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed opacity-60 line-through'
                          : isSelected
                          ? 'bg-blue-50 border-blue-500 text-blue-700 shadow-sm ring-1 ring-blue-500 cursor-pointer'
                          : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer'
                      }`}
                    >
                      <div>{slot.label}</div>
                      {isSlotBooked && <span className="block text-[10px] text-rose-500 font-semibold mt-0.5">(มีนัดแล้ว)</span>}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Manual time select */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-medium text-slate-700 mb-1 text-xs">เวลาเริ่ม *</label>
                <div className="relative">
                  <select
                    required
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 outline-none bg-white text-slate-800 text-xs sm:text-sm font-medium appearance-none cursor-pointer pr-8"
                  >
                    {['08:00','08:30','09:00','09:30','10:00','10:30','11:00','11:30','12:00','12:30','13:00','13:30','14:00','14:30','15:00','15:30','16:00','16:30','17:00'].map((t) => (
                      <option key={t} value={t}>{t} น.</option>
                    ))}
                  </select>
                  <Clock className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1 text-xs">เวลาสิ้นสุด *</label>
                <div className="relative">
                  <select
                    required
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 outline-none bg-white text-slate-800 text-xs sm:text-sm font-medium appearance-none cursor-pointer pr-8"
                  >
                    {['09:00','09:30','10:00','10:30','11:00','11:30','12:00','12:30','13:00','13:30','14:00','14:30','15:00','15:30','16:00','16:30','17:00','17:30','18:00'].map((t) => (
                      <option key={t} value={t}>{t} น.</option>
                    ))}
                  </select>
                  <Clock className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>
            </div>

            {/* Conflict / time check */}
            {conflictingAppointment ? (
              <div className="p-3.5 bg-rose-50 border border-rose-300 rounded-2xl flex items-start space-x-2 text-xs text-rose-900 animate-in fade-in duration-150">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-rose-700">เวลาซ้ำซ้อนกับนัดหมายอื่น!</span>
                  <p className="mt-0.5 text-rose-600 text-[11px]">
                    ช่วงเวลา {startTime} - {endTime} น. ซ้ำซ้อนกับนัดหมายอื่น ({conflictingAppointment.startTime} - {conflictingAppointment.endTime} น.)
                  </p>
                </div>
              </div>
            ) : timeToMinutes(startTime) >= timeToMinutes(endTime) ? (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-2xl flex items-center space-x-2 text-xs text-rose-700">
                <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                <span>เวลาเริ่ม ({startTime} น.) ต้องน้อยกว่าเวลาสิ้นสุด ({endTime} น.)</span>
              </div>
            ) : (
              <div className="p-3 bg-emerald-50/80 border border-emerald-200 rounded-2xl flex items-center space-x-2 text-xs text-emerald-900">
                <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                <div>
                  <span className="font-semibold text-emerald-800">ช่วงเวลาใหม่:</span>{' '}
                  <span>{startTime} - {endTime} น. (ว่าง ✓)</span>
                </div>
              </div>
            )}

            {/* Submit */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={loading || !!conflictingAppointment || timeToMinutes(startTime) >= timeToMinutes(endTime) || isOutsideLamphun}
                className={`w-full font-semibold py-3.5 rounded-2xl transition shadow-lg text-sm ${
                  conflictingAppointment || timeToMinutes(startTime) >= timeToMinutes(endTime) || isOutsideLamphun
                    ? 'bg-slate-300 text-slate-500 cursor-not-allowed shadow-none'
                    : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-600/30 cursor-pointer'
                }`}
              >
                {loading
                  ? 'กำลังบันทึกการเลื่อนนัดหมาย...'
                  : isOutsideLamphun
                  ? '⚠️ อยู่นอกพื้นที่ จ.ลำพูน'
                  : conflictingAppointment
                  ? '⚠️ เวลาซ้ำซ้อนกับนัดหมายอื่น'
                  : timeToMinutes(startTime) >= timeToMinutes(endTime)
                  ? '⚠️ เวลาเริ่มต้องน้อยกว่าเวลาสิ้นสุด'
                  : 'ยืนยันการเลื่อนวันนัดหมาย'}
              </button>
            </div>

            {/* Cancel link */}
            <div className="text-center">
              <Link
                href={`/member/pickup/${requestId}`}
                className="text-xs text-slate-500 hover:text-slate-700 underline underline-offset-2"
              >
                ยกเลิก — กลับไปหน้านัดหมายเดิม
              </Link>
            </div>
          </div>

          {/* Col 3: รายการสินค้า */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center space-x-2">
                <Package className="w-5 h-5 text-indigo-600" />
                <h3 className="text-base font-bold text-slate-900">รายการสินค้าที่ต้องเข้ารับ</h3>
              </div>
              <span className="text-xs bg-slate-100 text-slate-700 font-semibold px-2.5 py-1 rounded-full">
                {items.length} รายการ ({totalItemCount} ชิ้น)
              </span>
            </div>

            {items.length === 0 ? (
              <div className="py-8 text-center text-slate-400 text-xs">ไม่พบรายการสินค้าในคำขอนี้</div>
            ) : (
              <div className="space-y-3">
                {items.map((item, idx) => {
                  const unitPrice = getItemUnitPrice(item);
                  const rowTotal = unitPrice * (item.quantity || 1);
                  return (
                    <div
                      key={idx}
                      className="p-3 bg-slate-50/80 rounded-2xl border border-slate-200/80 flex items-center justify-between gap-3 hover:bg-slate-100/60 transition"
                    >
                      <div className="flex items-center space-x-3 min-w-0">
                        <img
                          src={item.picture || 'https://via.placeholder.com/80'}
                          alt={item.product?.productName || 'สินค้า'}
                          className="w-14 h-14 rounded-xl object-cover border border-slate-200 shrink-0 bg-white"
                        />
                        <div className="min-w-0">
                          <h4 className="font-bold text-slate-900 text-sm truncate">
                            {item.product?.productName || 'สินค้ามือสอง'}
                          </h4>
                          <div className="flex items-center gap-2 text-xs text-slate-500 mt-1">
                            <span className="bg-white px-2 py-0.5 rounded-md font-medium text-slate-600 border border-slate-200">
                              {item.product?.category?.categoryName || 'ทั่วไป'}
                            </span>
                            <span>จำนวน: {item.quantity || 1} ชิ้น</span>
                          </div>
                        </div>
                      </div>
                      {unitPrice > 0 && (
                        <div className="text-right shrink-0">
                          <span className="text-[10px] text-slate-400 block">ราคาประเมิน</span>
                          <span className="text-sm font-bold text-amber-600">฿{rowTotal.toLocaleString()}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <div className="mt-4 p-4 bg-amber-50/70 border border-amber-200 rounded-2xl flex items-center justify-between">
              <div>
                <h4 className="font-bold text-slate-800 text-sm">รวมราคาสินค้า</h4>
                <p className="text-[11px] text-slate-500">({totalItemCount} ชิ้น จาก {items.length} รายการ)</p>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-amber-600 font-medium block">ราคารวมประเมิน</span>
                <span className="text-2xl font-black text-amber-700">฿{totalEstimatedPrice.toLocaleString()}</span>
              </div>
            </div>

            <div className="p-4 bg-emerald-50/80 border border-emerald-200 rounded-2xl flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="text-xs font-semibold text-emerald-800">ราคาสรุปสุดท้าย (ชำระแล้ว):</span>
              </div>
              <span className="text-lg font-bold text-emerald-800">
                ฿{(saleRequest?.finalPrice != null ? saleRequest.finalPrice : totalEstimatedPrice).toLocaleString()}
              </span>
            </div>
          </div>

        </div>
      </form>

      {/* Popup Error Modal */}
      {popupError && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl max-w-sm w-full p-6 space-y-5 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-rose-100 rounded-2xl flex items-center justify-center shrink-0">
                  <AlertCircle className="w-5 h-5 text-rose-600" />
                </div>
                <h3 className="text-base font-bold text-slate-900">กรอกข้อมูลไม่ถูกต้อง</h3>
              </div>
              <button
                onClick={() => setPopupError('')}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-xl hover:bg-slate-100 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4">
              {popupError.split('\n').map((line, i) =>
                line.trim() === '' ? <br key={i} /> :
                <p key={i} className={`text-sm ${i === 0 ? 'font-bold text-rose-700' : 'text-rose-600'}`}>{line}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setPopupError('')}
              className="w-full bg-rose-600 hover:bg-rose-700 text-white font-semibold py-2.5 rounded-xl transition shadow-md text-sm"
            >
              ตกลง — กลับไปแก้ไข
            </button>
          </div>
        </div>
      )}

    </div>
  );
}

