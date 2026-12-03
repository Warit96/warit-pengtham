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
  XCircle,
  X,
  Loader2,
  User,
  Coins,
  ExternalLink,
  Navigation,
  CheckCircle2,
} from 'lucide-react';

interface ExistingAppointment {
  appointmentId?: number;
  requestId?: number;
  date: string;
  startTime: string;
  endTime: string;
  status: string;
}

// ข้อมูลการปกครองจังหวัดลำพูน 8 อำเภอ 51 ตำบล สำหรับตรวจสอบความถูกต้อง
const LAMPHUN_DATA: { [district: string]: string[] } = {
  'เมืองลำพูน': [
    'ในเมือง', 'เหมืองง่า', 'อุโมงค์', 'หนองช้างคืน', 'ประตูป่า',
    'ริมปิง', 'ต้นธง', 'บ้านแป้น', 'ท่าเชียงทอง', 'มะเขือแจ้',
    'ป่าสัก', 'เวียงยอง', 'บ้านกลาง', 'เหมืองจี้', 'หนองหนาม'
  ],
  'แม่ทา': [
    'ทาสบเส้า', 'ทาอากาศ', 'ทาขุมเงิน', 'ทาทุ่งหลวง', 'ทาปลาดุก', 'ทาแม่ลอบ'
  ],
  'บ้านโฮ่ง': [
    'บ้านโฮ่ง', 'ป่าพลู', 'เหล่ายาว', 'ศรีเตี้ย', 'หนองปลาสะวาย'
  ],
  'ลี้': [
    'ลี้', 'แม่ตืน', 'นาทราย', 'ดงดำ', 'ก้อ', 'แม่ลาน', 'ป่าไผ่', 'ศรีวิชัย'
  ],
  'ทุ่งหัวช้าง': [
    'ทุ่งหัวช้าง', 'บ้านปวง', 'ตะเคียนปม'
  ],
  'ป่าซาง': [
    'ป่าซาง', 'ปากบ่อง', 'ม่วงน้อย', 'บ้านเรือน', 'มะกอก',
    'ท่าตุ้ม', 'น้ำดิบ', 'แม่แรง', 'นครเจดีย์'
  ],
  'บ้านธิ': [
    'บ้านธิ', 'ห้วยยาบ'
  ],
  'เวียงหนองล่อง': [
    'หนองล่อง', 'หนองยวง', 'วังผาง'
  ]
};

const ALL_LAMPHUN_DISTRICTS = Object.keys(LAMPHUN_DATA);
const ALL_LAMPHUN_SUBDISTRICTS = Object.values(LAMPHUN_DATA).flat();

// Dynamic import Leaflet component with SSR disabled
const InteractiveMap = dynamic(() => import('@/components/InteractiveMap'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-80 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 text-xs">
      กำลังโหลดแผนที่...
    </div>
  ),
});

export default function MemberPickupConfirmPage() {
  const params = useParams();
  const router = useRouter();
  const requestId = params.id;

  // Calculate default tomorrow date (Format YYYY-MM-DD)
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const minDateString = tomorrow.toISOString().split('T')[0];

  // Helper จัดรูปแบบเวลาไทยให้อ่านและเข้าใจง่าย (เช่น 09:00 น.)
  const formatThaiTime = (timeStr: string) => {
    if (!timeStr) return '';
    return `${timeStr} น.`;
  };

  // Helper แปลงวันที่เป็นรูปแบบภาษาไทย เช่น 23 ตุลาคม 2569
  const formatThaiDate = (dateStr: string) => {
    if (!dateStr) return '';
    try {
      const d = new Date(dateStr + 'T00:00:00');
      return d.toLocaleDateString('th-TH', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  const [date, setDate] = useState(minDateString);
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('12:00');
  const [location, setLocation] = useState('');
  const [latitude, setLatitude] = useState(18.5744);   // พิกัดกลางจังหวัดลำพูน
  const [longitude, setLongitude] = useState(99.0087); // พิกัดกลางจังหวัดลำพูน

  const [saleRequest, setSaleRequest] = useState<SavedSaleRequest | null>(null);
  const [existingAppointments, setExistingAppointments] = useState<ExistingAppointment[]>([]);
  const [loading, setLoading] = useState(false);
  const [isGeocoding, setIsGeocoding] = useState(false);
  const [isReverseGeocoding, setIsReverseGeocoding] = useState(false);
  const [isOutsideLamphun, setIsOutsideLamphun] = useState(false);
  const isMapSelectingRef = useRef(false);
  const [cancelling, setCancelling] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [error, setError] = useState('');
  const [popupError, setPopupError] = useState('');
  const [locationTouched, setLocationTouched] = useState(false);
  const [success, setSuccess] = useState(false);

  // แปลงเวลา "HH:mm" เป็นจำนวนนาทีเพื่อคำนวณการทับซ้อน
  const timeToMinutes = (t: string) => {
    if (!t) return 0;
    const parts = t.split(':');
    return (parseInt(parts[0], 10) || 0) * 60 + (parseInt(parts[1], 10) || 0);
  };

  // ตรวจสอบว่าช่วงเวลา A (startA - endA) ทับซ้อนกับช่วงเวลา B (startB - endB) หรือไม่
  const isTimeOverlapping = (startA: string, endA: string, startB: string, endB: string) => {
    const sA = timeToMinutes(startA);
    const eA = timeToMinutes(endA);
    const sB = timeToMinutes(startB);
    const eB = timeToMinutes(endB);
    return sA < eB && sB < eA;
  };

  // ดึงรายการนัดหมายทั้งหมดในวันที่เลือก (ยกเว้นคำขอนี้)
  const bookedSlotsOnSelectedDate = useMemo(() => {
    if (!date) return [];
    return existingAppointments.filter((a) => a.date === date);
  }, [date, existingAppointments]);

  // ตรวจสอบว่าเวลาที่กำลังเลือก ทับซ้อนกับนัดหมายที่มีอยู่แล้วในวันเดียวกันหรือไม่
  const conflictingAppointment = useMemo(() => {
    if (!date || !startTime || !endTime) return null;
    return bookedSlotsOnSelectedDate.find((a) =>
      isTimeOverlapping(startTime, endTime, a.startTime, a.endTime)
    );
  }, [date, startTime, endTime, bookedSlotsOnSelectedDate]);

  // เมื่อกดหรือเลื่อนหมุดบนแผนที่ -> ตรวจสอบว่าอยู่ใน 8 อำเภอ 51 ตำบลของจังหวัดลำพูน และดึงชื่อสถานที่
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

      // ตรวจสอบกับรายชื่อ 8 อำเภอ และ 51 ตำบลของจังหวัดลำพูน
      const matchedDistrict = ALL_LAMPHUN_DISTRICTS.find((d) =>
        displayName.includes(d) || county.includes(d)
      );
      const matchedSubdistrict = ALL_LAMPHUN_SUBDISTRICTS.find((s) =>
        displayName.includes(s) || suburb.includes(s)
      );

      // ตรวจสอบว่ามีชื่อจังหวัดหรืออำเภออื่นที่ไม่ใช่ลำพูนหรือไม่
      const isOtherArea = 
        displayName.includes('เชียงใหม่') ||
        displayName.includes('หางดง') ||
        displayName.includes('สารภี') ||
        displayName.includes('สันป่าตอง') ||
        displayName.includes('จอมทอง') ||
        province.includes('เชียงใหม่') ||
        province.includes('ลำปาง') ||
        province.includes('ตาก');

      const isLamphun = !isOtherArea && (
        province.includes('ลำพูน') ||
        matchedDistrict !== undefined ||
        matchedSubdistrict !== undefined
      );

      if (!isLamphun) {
        setIsOutsideLamphun(true);
        const placeName = county || province || displayName || 'พื้นที่นอกเขตลำพูน';
        setPopupError(
          `จุดที่คุณเลือก (${placeName}) ไม่อยู่ใน 8 อำเภอของจังหวัดลำพูน!\n\n` +
          `ระบบให้บริการเฉพาะ 8 อำเภอในจังหวัดลำพูนเท่านั้น ได้แก่:\n` +
          `1. อำเภอเมืองลำพูน (15 ตำบล)\n` +
          `2. อำเภอแม่ทา (6 ตำบล)\n` +
          `3. อำเภอบ้านโฮ่ง (5 ตำบล)\n` +
          `4. อำเภอลี้ (8 ตำบล)\n` +
          `5. อำเภอทุ่งหัวช้าง (3 ตำบล)\n` +
          `6. อำเภอป่าซาง (9 ตำบล)\n` +
          `7. อำเภอบ้านธิ (2 ตำบล)\n` +
          `8. อำเภอเวียงหนองล่อง (3 ตำบล)\n\n` +
          `กรุณาเลือกจุดนัดหมายภายใน 8 อำเภอดังกล่าว`
        );
        return;
      }

      // ถ้าอยู่ใน 8 อำเภอ 51 ตำบลของลำพูนจริง อัปเดตพิกัดและที่อยู่
      setIsOutsideLamphun(false);
      setLatitude(lat);
      setLongitude(lng);
      setLocation(displayName);
      setLocationTouched(true);
    } catch {
      // Fallback
    } finally {
      setIsReverseGeocoding(false);
    }
  };

  // เมื่อพิมพ์ในช่องข้อความสถานที่นัดหมาย -> ค้นหาพิกัดและขยับแผนที่ตามอัตโนมัติ (อิง 8 อำเภอ 51 ตำบล)
  useEffect(() => {
    if (isMapSelectingRef.current) {
      isMapSelectingRef.current = false;
      return;
    }

    if (!location || location.trim().length < 3) {
      setIsOutsideLamphun(false);
      return;
    }

    // ตรวจสอบเบื้องต้นว่ามีชื่ออำเภอหรือจังหวัดอื่นหรือไม่
    const otherProvinces = [
      'เชียงใหม่', 'หางดง', 'สารภี', 'สันป่าตอง', 'สันทราย', 'แม่ริม', 'จอมทอง',
      'ลำปาง', 'เชียงราย', 'กรุงเทพ', 'นนทบุรี', 'ปทุมธานี'
    ];
    const hasOtherProvince = otherProvinces.some((p) => location.includes(p) && !location.includes('ลำพูน'));
    if (hasOtherProvince) {
      setIsOutsideLamphun(true);
      return;
    }

    // ตรวจสอบว่าในข้อความมีคำว่า ลำพูน หรือชื่ออำเภอ/ตำบลในลำพูนหรือไม่
    const textHasLamphun = location.includes('ลำพูน');
    const matchedDistrict = ALL_LAMPHUN_DISTRICTS.find((d) => location.includes(d));
    const matchedSubdistrict = ALL_LAMPHUN_SUBDISTRICTS.find((s) => location.includes(s));

    if (textHasLamphun || matchedDistrict || matchedSubdistrict) {
      setIsOutsideLamphun(false);
    }

    const timer = setTimeout(async () => {
      setIsGeocoding(true);
      try {
        // 1. ลองค้นหาด้วยข้อความเต็มก่อน
        const query = location.includes('ลำพูน') ? location.trim() : `${location.trim()} ลำพูน`;
        let res = await fetch(
          `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
            query
          )}&format=json&limit=1&accept-language=th`,
          { headers: { 'User-Agent': 'SecondHandPurchaseApp/1.0' } }
        );
        let data = await res.json();

        // 2. ถ้าค้นหาด้วยชื่อเต็มไม่เจอ (เช่น เป็นชื่อหมู่บ้านเฉพาะ เช่น แม่สารป่าขาม) ให้ค้นหาด้วย ตำบล/อำเภอ + ลำพูน
        if (!data || data.length === 0) {
          const fallbackParts = [matchedSubdistrict, matchedDistrict, 'ลำพูน'].filter(Boolean);
          if (fallbackParts.length > 0) {
            const fallbackQuery = fallbackParts.join(' ');
            res = await fetch(
              `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
                fallbackQuery
              )}&format=json&limit=1&accept-language=th`,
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
            setLatitude(lat);
            setLongitude(lon);
            setIsOutsideLamphun(false);
          } else if (textHasLamphun || matchedDistrict || matchedSubdistrict) {
            // ถ้าข้อความผู้ใช้ระบุลำพูนชัดเจน ไม่ต้องมาร์คว่าอยู่นอกลำพูน
            setIsOutsideLamphun(false);
          } else {
            setIsOutsideLamphun(true);
          }
        } else {
          // ถ้า OpenStreetMap ค้นไม่เจอพิกัด แต่ข้อความผู้ใช้ระบุอำเภอ/ตำบลในลำพูนชัดเจน
          if (textHasLamphun || matchedDistrict || matchedSubdistrict) {
            setIsOutsideLamphun(false);
            // ปักหมุดที่ตัวเมืองลำพูนเป็นค่าเริ่มต้น
            setLatitude(18.5744);
            setLongitude(99.0087);
          } else {
            setIsOutsideLamphun(true);
          }
        }
      } catch {
        // Fallback: ถ้าเกิดข้อผิดพลาดเน็ตเวิร์ก แต่ข้อความระบุลำพูน ให้ผ่าน
        if (textHasLamphun || matchedDistrict || matchedSubdistrict) {
          setIsOutsideLamphun(false);
        }
      } finally {
        setIsGeocoding(false);
      }
    }, 600);

    return () => clearTimeout(timer);
  }, [location]);

  useEffect(() => {
    const data = getSaleRequestById(Number(requestId));
    if (data) {
      setSaleRequest(data);
      if (data.appointment) {
        if (data.appointment.date) setDate(data.appointment.date);
        if (data.appointment.startTime) setStartTime(data.appointment.startTime);
        if (data.appointment.endTime) setEndTime(data.appointment.endTime);
        if (data.appointment.location) setLocation(data.appointment.location);
      }
    }

    // โหลดนัดหมายที่มีอยู่ทั้งหมดในระบบเพื่อตรวจสอบเวลาทับซ้อน
    const loadedAppts: ExistingAppointment[] = [
      { appointmentId: 101, requestId: 101, date: '2026-08-15', startTime: '10:00', endTime: '12:00', status: 'CONFIRMED' },
      { appointmentId: 98, requestId: 98, date: '2026-08-14', startTime: '13:00', endTime: '15:00', status: 'CONFIRMED' }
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
          setExistingAppointments([...loadedAppts]);
        }
      })
      .catch(() => {
        setExistingAppointments([...loadedAppts]);
      });

    setExistingAppointments([...loadedAppts]);
  }, [requestId]);

  const handleCancelAppointment = async () => {
    setCancelling(true);
    try {
      const apptId = saleRequest?.appointment?.appointmentId || Number(requestId);
      await api.put(`/member/appointment/cancel/${apptId}`);
    } catch (e) {
      // Offline fallback
    }

    updateSaleRequest(Number(requestId), {
      status: 'CANCELLED',
      appointment: saleRequest?.appointment
        ? { ...saleRequest.appointment, status: 'CANCELLED' }
        : undefined,
    });

    setCancelling(false);
    setShowCancelModal(false);
    router.push('/member/requests');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setPopupError('');

    // Validation matching SRS 3.1.8
    if (!date || date < minDateString) {
      setError('ต้องเลือกวันที่จะนัดหลังวันลงขายอย่างน้อย 1 วัน และไม่อนุญาตให้นัดย้อนหลัง');
      return;
    }

    // ตรวจสอบเวลาเริ่มต้นและสิ้นสุด
    if (timeToMinutes(startTime) >= timeToMinutes(endTime)) {
      setPopupError('เวลาเริ่มต้นต้องน้อยกว่าเวลาสิ้นสุด กรุณาเลือกช่วงเวลาให้ถูกต้อง');
      return;
    }

    // ตรวจสอบเวลาทับซ้อนกับนัดหมายอื่นในวันเดียวกัน
    if (conflictingAppointment) {
      setPopupError(
        `เวลาที่เลือกซ้ำซ้อนกับนัดหมายอื่นในวันเดียวกัน!\n\n` +
        `ช่วงเวลาที่คุณเลือก: ${startTime} - ${endTime} น.\n` +
        `ซ้ำซ้อนกับนัดหมายอื่น: ${conflictingAppointment.startTime} - ${conflictingAppointment.endTime} น.\n` +
        `ในวันที่: ${formatThaiDate(date)}\n\n` +
        `กรุณาเลือกช่วงเวลาอื่นที่ไม่มีการจองคิวเข้ารับสินค้า`
      );
      return;
    }

    // ตรวจสอบว่าพิกัดหมุดอยู่ในขอบเขต 8 อำเภอของจังหวัดลำพูน
    const isPinInLamphun = latitude >= 17.40 && latitude <= 18.85 && longitude >= 98.80 && longitude <= 99.35;
    if (!isPinInLamphun) {
      if (location.includes('ลำพูน')) {
        setLatitude(18.5744);
        setLongitude(99.0087);
      } else {
        setPopupError('สถานที่นัดหมายต้องอยู่ใน 8 อำเภอของจังหวัดลำพูนเท่านั้น!\n\nพิกัดบนแผนที่อยู่นอกพื้นที่จังหวัดลำพูน กรุณาเลือกจุดนัดหมายให้อยู่ภายในจังหวัดลำพูน');
        return;
      }
    }

    // ตรวจสอบว่าสถานที่อิงตาม 8 อำเภอ หรือ 51 ตำบลของจังหวัดลำพูน
    const hasDistrictMatch = ALL_LAMPHUN_DISTRICTS.some((d) => location.includes(d));
    const hasSubdistrictMatch = ALL_LAMPHUN_SUBDISTRICTS.some((s) => location.includes(s));
    const hasLamphunWord = location.includes('ลำพูน');
    const hasBlocked = ['เชียงใหม่', 'หางดง', 'สารภี', 'สันป่าตอง', 'สันทราย', 'แม่ริม', 'จอมทอง', 'ลำปาง'].some(
      (k) => location.includes(k) && !location.includes('ลำพูน')
    );

    if (hasBlocked || (!hasDistrictMatch && !hasSubdistrictMatch && !hasLamphunWord)) {
      setPopupError(
        'สถานที่นัดหมายต้องอยู่ใน 8 อำเภอของจังหวัดลำพูนเท่านั้น!\n\n' +
        'กรุณาระบุตำบลหรืออำเภอให้ตรงกับเขตการปกครองในจังหวัดลำพูน เช่น:\n' +
        '• อ.เมืองลำพูน (เช่น ต.ในเมือง, ต.บ้านกลาง, ต.อุโมงค์, ต.เหมืองง่า, ต.ป่าสัก)\n' +
        '• อ.ป่าซาง, อ.แม่ทา, อ.บ้านโฮ่ง, อ.ลี้, อ.ทุ่งหัวช้าง, อ.บ้านธิ, อ.เวียงหนองล่อง'
      );
      return;
    }

    // Validate location field specifically
    setLocationTouched(true);
    if (!location.trim()) {
      setPopupError(`กรุณากรอกข้อมูลให้ถูกต้อง\n\nกรุณาระบุสถานที่นัดหมายเข้ารับสินค้าในจังหวัดลำพูนให้ครบถ้วน เช่น บ้านเลขที่ ซอย ถนน ตำบล อำเภอ (อย่างน้อย 50 ตัวอักษร)`);
      return;
    }
    if (location.trim().length < 50) {
      setPopupError(`สถานที่นัดหมายยังสั้นเกินไป

กรอกแล้ว: ${location.trim().length} ตัวอักษร
ต้องการอย่างน้อย: 50 ตัวอักษร

กรุณาระบุรายละเอียดสถานที่ให้ครบถ้วนมากขึ้น`);
      return;
    }
    if (location.trim().length > 500) {
      setPopupError(`สถานที่นัดหมายยาวเกินไป

กรอกแล้ว: ${location.trim().length} ตัวอักษร
สูงสุด: 500 ตัวอักษร

กรุณาย่อเนื้อหาให้สั้นลง`);
      return;
    }

    setLoading(true);

    try {
      await api.post('/member/appointment/confirm', {
        requestId: Number(requestId),
        date: date,
        startTime: startTime + ':00',
        endTime: endTime + ':00',
        location: location,
        latitude: latitude,
        longitude: longitude,
      });
    } catch (err: any) {
      // Ignored: API fails because requestId is a mock ID generated in frontend (e.g. 401)
      // that doesn't exist in the backend DB.
    }

    // Always update local storage so the flow can continue
    updateSaleRequest(Number(requestId), {
      status: 'APPOINTMENT_SCHEDULED',
      appointment: {
        appointmentId: Number(requestId) * 10, // Generate a mock appointment ID
        date: date,
        startTime: startTime,
        endTime: endTime,
        location: location,
        status: 'CONFIRMED'
      }
    });

    setSuccess(true);
    setTimeout(() => {
      router.push('/member/requests');
    }, 1500);
    setLoading(false);
  };

  // คำนวณสรุปราคาสินค้าและจำนวนชิ้น
  const items = saleRequest?.items || [];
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
  const googleMapsDirectionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`;

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      {/* Navigation Header */}
      <div>
        <Link
          href="/member/requests"
          className="inline-flex items-center space-x-1.5 text-slate-600 hover:text-blue-600 text-sm font-medium transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>ย้อนกลับไปหน้ารายการของฉัน</span>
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
                ยืนยันการนัดหมายเข้ารับสินค้า #{requestId}
              </h1>
              <span
                className={`text-xs font-semibold px-3 py-1 rounded-full border ${
                  saleRequest?.status === 'CANCELLED'
                    ? 'bg-red-50 text-red-700 border-red-200'
                    : saleRequest?.appointment
                      ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                      : 'bg-amber-50 text-amber-700 border-amber-200'
                }`}
              >
                {saleRequest?.status === 'CANCELLED'
                  ? 'ยกเลิกแล้ว'
                  : saleRequest?.appointment
                    ? 'ยืนยันนัดหมายแล้ว'
                    : 'รอยืนยันนัดหมาย'}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              คำขอขายอ้างอิง: #{requestId} (วันที่ขอ: {saleRequest?.requestDate || '-'})
            </p>
          </div>
        </div>

        {saleRequest?.appointment && saleRequest.status !== 'CANCELLED' && (
          <div className="flex items-center gap-2">
            <Link
              href={`/member/pickup/${requestId}/reschedule`}
              className="text-xs text-indigo-600 hover:text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 font-semibold px-4 py-2 rounded-xl transition flex items-center space-x-1.5"
            >
              <Navigation className="w-4 h-4" />
              <span>เลื่อนวันนัดหมาย</span>
            </Link>
            <button
              type="button"
              onClick={() => setShowCancelModal(true)}
              disabled={cancelling}
              className="text-xs text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 font-semibold px-4 py-2 rounded-xl transition flex items-center space-x-1.5"
            >
              <XCircle className="w-4 h-4" />
              <span>ยกเลิกนัดรับซื้อ</span>
            </button>
          </div>
        )}
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-2xl text-xs flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-2xl text-sm flex items-center space-x-2">
          <CheckCircle className="w-5 h-5 text-emerald-500 shrink-0" />
          <span>บันทึกการนัดหมายสำเร็จ! กำลังนำท่านกลับไปยังหน้ารายการ...</span>
        </div>
      )}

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
                {date || 'ยังไม่ได้ระบุ'}
              </span>
            </div>
            <div className="flex justify-between items-center py-1 border-t border-slate-100">
              <span className="text-slate-500">ช่วงเวลา:</span>
              <span className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-indigo-600" />
                {startTime} - {endTime} น.
              </span>
            </div>
            <div className="flex justify-between items-center py-1 border-t border-slate-100">
              <span className="text-slate-500">สถานะ:</span>
              <span className="font-semibold text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-md border border-indigo-100">
                {saleRequest?.status === 'CANCELLED'
                  ? 'ยกเลิก'
                  : saleRequest?.appointment
                    ? 'เสร็จสมบูรณ์'
                    : 'รอยืนยันนัดหมาย'}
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
              <span className="text-slate-500">ราคาสุดท้าย (ชำระแล้ว):</span>
              <span className="font-bold text-slate-900 text-sm">
                ฿{(saleRequest?.finalPrice != null ? saleRequest.finalPrice : totalEstimatedPrice).toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Grid Row 2 — View-only (นัดหมายแล้ว/ยกเลิก) หรือ Form (รอนัด) */}
      {saleRequest?.appointment || saleRequest?.status === 'CANCELLED' ? (
        /* VIEW-ONLY MODE */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">

          {/* Col 1: สถานที่นัดหมาย + แผนที่ — Read-only */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 gap-2">
              <div className="flex items-center space-x-2">
                <MapPin className="w-5 h-5 text-rose-500 shrink-0" />
                <h3 className="text-base font-bold text-slate-900">สถานที่นัดหมายเข้ารับ</h3>
              </div>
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

            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-1">
              <span className="text-[11px] text-slate-400 font-medium block">ที่อยู่นัดรับสินค้า:</span>
              <p className="text-sm text-slate-800 font-medium leading-relaxed whitespace-pre-wrap break-words">
                {location || '—'}
              </p>
            </div>

            <div className="space-y-2">
              <div className="rounded-2xl overflow-hidden border border-slate-200 shadow-inner h-80 sm:h-96 w-full relative min-h-[300px]">
                <InteractiveMap latitude={latitude} longitude={longitude} onLocationSelect={() => {}} />
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-500 px-1">
                <span>📍 พิกัด: <strong className="font-mono text-slate-800">{latitude.toFixed(5)}, {longitude.toFixed(5)}</strong></span>
                <span className="text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">✓ จ.ลำพูน</span>
              </div>
            </div>
          </div>

          {/* Col 2: วันและเวลา — Read-only */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-5">
            <div className="flex items-center space-x-2 pb-3 border-b border-slate-100">
              <Clock className="w-5 h-5 text-indigo-600 shrink-0" />
              <h3 className="text-base font-bold text-slate-900">วันและเวลานัดหมายเข้ารับสินค้า</h3>
            </div>

            <div className="p-4 bg-indigo-50/60 border border-indigo-100 rounded-2xl space-y-1">
              <span className="text-[11px] text-indigo-400 font-medium block uppercase tracking-wide">วันที่นัดหมาย</span>
              <p className="text-lg font-black text-indigo-700 flex items-center gap-2">
                <CalendarIcon className="w-5 h-5 text-indigo-500 shrink-0" />
                {date || '—'}
              </p>
              {date && <p className="text-xs text-indigo-500 font-medium">{formatThaiDate(date)}</p>}
            </div>

            <div className="p-4 bg-blue-50/60 border border-blue-100 rounded-2xl space-y-1">
              <span className="text-[11px] text-blue-400 font-medium block uppercase tracking-wide">ช่วงเวลาเข้ารับ</span>
              <p className="text-lg font-black text-blue-700 flex items-center gap-2">
                <Clock className="w-5 h-5 text-blue-500 shrink-0" />
                {startTime} — {endTime} น.
              </p>
              <p className="text-xs text-blue-500">
                {(() => {
                  const diff = timeToMinutes(endTime) - timeToMinutes(startTime);
                  if (diff <= 0) return '—';
                  const h = Math.floor(diff / 60);
                  const m = diff % 60;
                  return (h > 0 ? h + ' ชม. ' : '') + (m > 0 ? m + ' นาที' : '');
                })()}
              </p>
            </div>

            <div className={`p-4 rounded-2xl border space-y-1 ${saleRequest?.status === 'CANCELLED' ? 'bg-rose-50/60 border-rose-100' : 'bg-emerald-50/60 border-emerald-100'}`}>
              <span className={`text-[11px] font-medium block uppercase tracking-wide ${saleRequest?.status === 'CANCELLED' ? 'text-rose-400' : 'text-emerald-400'}`}>สถานะนัดหมาย</span>
              <p className={`text-base font-bold flex items-center gap-2 ${saleRequest?.status === 'CANCELLED' ? 'text-rose-700' : 'text-emerald-700'}`}>
                {saleRequest?.status === 'CANCELLED'
                  ? <><XCircle className="w-5 h-5 text-rose-500 shrink-0" /> ยกเลิกนัดหมายแล้ว</>
                  : <><CheckCircle className="w-5 h-5 text-emerald-500 shrink-0" /> ยืนยันนัดหมายแล้ว</>
                }
              </p>
            </div>

            {saleRequest?.status !== 'CANCELLED' && (
              <div className="pt-1">
                <Link
                  href={`/member/pickup/${requestId}/reschedule`}
                  className="w-full flex items-center justify-center gap-2 font-semibold py-3 rounded-2xl border-2 border-indigo-300 text-indigo-700 hover:bg-indigo-50 transition text-sm"
                >
                  <Navigation className="w-4 h-4" />
                  เลื่อนวันนัดหมาย
                </Link>
              </div>
            )}
          </div>

          {/* Col 3: รายการสินค้า — Read-only */}
{/* คอลัมน์ที่ 3 (ขวา): รายการสินค้าที่ต้องเข้ารับ + สรุปราคา */}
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
                <div className="py-8 text-center text-slate-400 text-xs">
                  ไม่พบรายการสินค้าในคำขอนี้
                </div>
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
                            <span className="text-sm font-bold text-amber-600">
                              ฿{rowTotal.toLocaleString()}
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* กล่องสรุปรวมราคาสินค้า (สีส้มอ่อนเหมือนในรูป) */}
              <div className="mt-4 p-4 bg-amber-50/70 border border-amber-200 rounded-2xl flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-slate-800 text-sm">รวมราคาสินค้า</h4>
                  <p className="text-[11px] text-slate-500">
                    ({totalItemCount} ชิ้น จาก {items.length} รายการ)
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-amber-600 font-medium block">ราคารวมประเมิน</span>
                  <span className="text-2xl font-black text-amber-700">
                    ฿{totalEstimatedPrice.toLocaleString()}
                  </span>
                </div>
              </div>

              {/* กล่องราคาสรุปสุดท้าย (สีเขียวอ่อนเหมือนในรูป) */}
              <div className="p-4 bg-emerald-50/80 border border-emerald-200 rounded-2xl flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="text-xs font-semibold text-emerald-800">
                    ราคาสรุปสุดท้าย (ชำระแล้ว):
                  </span>
                </div>
                <span className="text-lg font-bold text-emerald-800">
                  ฿{(saleRequest?.finalPrice != null ? saleRequest.finalPrice : totalEstimatedPrice).toLocaleString()}
                </span>
              </div>
            </div>

        </div>
      ) : (
        /* FORM MODE (ยังไม่นัดหมาย) */
        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">

          {/* คอลัมน์ที่ 1 (ซ้าย): กล่องสถานที่นัดหมายเข้ารับ */}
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
                          const lat = Number(pos.coords.latitude.toFixed(6));
                          const lng = Number(pos.coords.longitude.toFixed(6));
                          handleMapPinSelect(lat, lng);
                        },
                        () => {
                          alert('ไม่สามารถดึงตำแหน่งพิกัดได้ กรุณาอนุญาตการเข้าถึงพิกัด GPS ในเบราว์เซอร์');
                        }
                      );
                    } else {
                      alert('เบราว์เซอร์ของท่านไม่รองรับการดึงตำแหน่งพิกัด GPS');
                    }
                  }}
                  className="inline-flex items-center space-x-1 text-xs bg-slate-50 text-blue-600 hover:bg-blue-50 px-2.5 py-1.5 rounded-lg border border-slate-200 font-medium transition cursor-pointer"
                  title="ดึงพิกัด GPS ปัจจุบัน"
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

            {/* ข้อความที่อยู่นัดรับสินค้า */}
            <div className="space-y-2">
              <div className="p-4 bg-slate-50/80 rounded-2xl border border-slate-200">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs text-slate-500 font-medium">ที่อยู่นัดรับสินค้า:</span>
                  <span className={`text-[11px] ${
                    locationTouched && !location.trim() ? 'text-rose-500 font-semibold' : 'text-slate-400'
                  }`}>
                    {location.length}/500 ตัวอักษร
                  </span>
                </div>
                <textarea
                  required
                  rows={3}
                  value={location}
                  onInvalid={(e) => {
                    (e.target as HTMLTextAreaElement).setCustomValidity('กรุณากรอกข้อมูลให้ถูกต้อง');
                  }}
                  onChange={(e) => {
                    const val = e.target.value;
                    e.target.setCustomValidity('');
                    setLocation(val);
                    setLocationTouched(true);
                  }}
                  placeholder="พิมพ์ชื่อสถานที่, บ้านเลขที่, ซอย, ถนน, ตำบล/อำเภอ ในจังหวัดลำพูน เช่น 123/45 หมู่ 2 ต.ป่าสัก อ.เมือง จ.ลำพูน 51000..."
                  className={`w-full p-2.5 rounded-xl border focus:ring-2 outline-none text-slate-800 text-xs sm:text-sm bg-white transition ${
                    locationTouched && !location.trim()
                      ? 'border-rose-400 focus:ring-rose-400 bg-rose-50/30'
                      : 'border-slate-300 focus:ring-blue-500 focus:border-blue-500'
                  }`}
                />
                <div className="mt-2 flex flex-col text-[11px] text-slate-500 gap-1">
                  <span>
                    💡 ให้บริการครอบคลุมทั้ง 8 อำเภอใน จ.ลำพูน (พิมพ์สถานที่หรือคลิกหมุดบนแผนที่ได้)
                  </span>
                  {(isGeocoding || isReverseGeocoding) && (
                    <span className="text-blue-600 font-semibold animate-pulse shrink-0 flex items-center gap-1">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      กำลังค้นหาตำแหน่ง...
                    </span>
                  )}
                </div>
              </div>

              {/* แจ้งเตือนเมื่ออยู่นอกพื้นที่บริการจังหวัดลำพูน */}
              {isOutsideLamphun && (
                <div className="p-3.5 bg-rose-50 border border-rose-300 rounded-2xl flex items-start space-x-2.5 text-xs text-rose-900 animate-in fade-in duration-150">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-rose-700">สถานที่ไม่อยู่ใน 8 อำเภอของจังหวัดลำพูน!</span>
                    <p className="mt-0.5 text-rose-600 leading-relaxed">
                      ระบบให้บริการรับซื้อสินค้าเฉพาะในเขต <strong>จังหวัดลำพูน (8 อำเภอ 51 ตำบล)</strong> เท่านั้น
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* แผนที่ Leaflet */}
            <div className="space-y-2">
              <div className="rounded-2xl overflow-hidden border border-slate-200 shadow-inner h-80 sm:h-96 w-full relative min-h-[300px]">
                <InteractiveMap
                  latitude={latitude}
                  longitude={longitude}
                  onLocationSelect={handleMapPinSelect}
                />
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between text-[11px] text-slate-500 px-1 gap-1">
                <span>
                  📍 พิกัด: <strong className="font-mono text-slate-800">{latitude.toFixed(5)}, {longitude.toFixed(5)}</strong>
                </span>
                {isOutsideLamphun ? (
                  <span className="text-rose-700 font-semibold bg-rose-50 px-2 py-0.5 rounded-md border border-rose-300">
                    ⚠️ อยู่นอกพื้นที่ จ.ลำพูน
                  </span>
                ) : (
                  <span className="text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                    ✓ อยู่ในพื้นที่ให้บริการ: จ.ลำพูน
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* คอลัมน์ที่ 2 (คั่นกลาง): กำหนดวันและเวลาเข้ารับสินค้า */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-5 text-sm">
            <div className="flex items-center space-x-2 pb-3 border-b border-slate-100">
              <Clock className="w-5 h-5 text-indigo-600 shrink-0" />
              <h3 className="text-base font-bold text-slate-900">กำหนดวันและเวลาเข้ารับสินค้า</h3>
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1 text-xs sm:text-sm">
                วันที่นัดหมาย (เลือกวันล่วงหน้า 1 วันขึ้นไป) *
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
                </p>
              )}

              {/* รายการเวลานัดหมายที่มีคนจองแล้วในวันที่เลือก */}
              {bookedSlotsOnSelectedDate.length > 0 && (
                <div className="mt-2.5 p-3.5 bg-amber-50 border border-amber-200 rounded-2xl text-xs text-amber-900 space-y-1.5 animate-in fade-in duration-150">
                  <div className="flex items-center space-x-1.5 font-bold text-amber-800">
                    <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>ช่วงเวลาที่มีการจองแล้ว ({bookedSlotsOnSelectedDate.length} รายการ):</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {bookedSlotsOnSelectedDate.map((b, i) => (
                      <span
                        key={i}
                        className="inline-flex items-center px-2 py-0.5 rounded-lg bg-white border border-amber-300 font-semibold text-amber-800 text-[11px] shadow-xs"
                      >
                        ⛔ {b.startTime} - {b.endTime} น.
                      </span>
                    ))}
                  </div>
                  <p className="text-[11px] text-amber-700/80">
                    * ห้ามนัดหมายเวลาซ้ำซ้อนกัน กรุณาเลือกช่วงเวลาอื่น
                  </p>
                </div>
              )}
            </div>

            {/* ตัวเลือกช่วงเวลาแบบไทย */}
            <div className="space-y-2">
              <label className="block font-medium text-slate-700 text-xs sm:text-sm">
                เลือกช่วงเวลาที่สะดวกเข้ารับสินค้า (เวลาไทย) *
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
                      onClick={() => {
                        if (!isSlotBooked) {
                          setStartTime(slot.start);
                          setEndTime(slot.end);
                        }
                      }}
                      className={`p-2.5 rounded-xl text-xs font-semibold border transition text-center relative ${
                        isSlotBooked
                          ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed opacity-60 line-through'
                          : isSelected
                          ? 'bg-blue-50 border-blue-500 text-blue-700 shadow-sm ring-1 ring-blue-500 cursor-pointer'
                          : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer'
                      }`}
                      title={isSlotBooked ? 'เวลานี้มีนัดหมายอื่นจองแล้ว (ห้ามซ้ำซ้อน)' : undefined}
                    >
                      <div>{slot.label}</div>
                      {isSlotBooked && (
                        <span className="block text-[10px] text-rose-500 font-semibold no-underline mt-0.5">
                          (มีนัดแล้ว)
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-medium text-slate-700 mb-1 text-xs">
                  เวลาเริ่ม *
                </label>
                <div className="relative">
                  <select
                    required
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none bg-white text-slate-800 text-xs sm:text-sm font-medium appearance-none cursor-pointer pr-8"
                  >
                    {[
                      '08:00', '08:30', '09:00', '09:30', '10:00', '10:30',
                      '11:00', '11:30', '12:00', '12:30', '13:00', '13:30',
                      '14:00', '14:30', '15:00', '15:30', '16:00', '16:30', '17:00'
                    ].map((t) => (
                      <option key={t} value={t}>
                        {t} น.
                      </option>
                    ))}
                  </select>
                  <Clock className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1 text-xs">
                  เวลาสิ้นสุด *
                </label>
                <div className="relative">
                  <select
                    required
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none bg-white text-slate-800 text-xs sm:text-sm font-medium appearance-none cursor-pointer pr-8"
                  >
                    {[
                      '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
                      '12:00', '12:30', '13:00', '13:30', '14:00', '14:30',
                      '15:00', '15:30', '16:00', '16:30', '17:00', '17:30', '18:00'
                    ].map((t) => (
                      <option key={t} value={t}>
                        {t} น.
                      </option>
                    ))}
                  </select>
                  <Clock className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>
            </div>

            {/* กล่องตรวจสอบและแจ้งเตือนเวลาทับซ้อน */}
            {conflictingAppointment ? (
              <div className="p-3.5 bg-rose-50 border border-rose-300 rounded-2xl flex items-start space-x-2 text-xs text-rose-900 animate-in fade-in duration-150">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-rose-700">เวลาซ้ำซ้อนกับนัดหมายอื่น!</span>
                  <p className="mt-0.5 text-rose-600 leading-relaxed text-[11px]">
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
                  <span className="font-semibold text-emerald-800">ช่วงเวลานัดหมาย:</span>{' '}
                  <span>{startTime} - {endTime} น. (ว่าง ✓)</span>
                </div>
              </div>
            )}

            <div className="pt-2">
              <button
                type="submit"
                disabled={loading || cancelling || !!conflictingAppointment || timeToMinutes(startTime) >= timeToMinutes(endTime) || isOutsideLamphun}
                className={`w-full font-semibold py-3.5 rounded-2xl transition shadow-lg text-sm ${
                  conflictingAppointment || timeToMinutes(startTime) >= timeToMinutes(endTime) || isOutsideLamphun
                    ? 'bg-slate-300 text-slate-500 cursor-not-allowed shadow-none'
                    : 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-600/30 cursor-pointer'
                }`}
              >
                {loading
                  ? 'กำลังบันทึกนัดหมาย...'
                  : isOutsideLamphun
                  ? '⚠️ อยู่นอกพื้นที่ จ.ลำพูน'
                  : conflictingAppointment
                  ? '⚠️ เวลาซ้ำซ้อนกับนัดหมายอื่น'
                  : timeToMinutes(startTime) >= timeToMinutes(endTime)
                  ? '⚠️ เวลาเริ่มต้องน้อยกว่าเวลาสิ้นสุด'
                  : saleRequest?.appointment
                  ? 'บันทึกการเปลี่ยนแปลงวันนัดหมาย'
                  : 'ยืนยันวันนัดหมายเข้ารับสินค้า'}
              </button>
            </div>
          </div>


          {/* คอลัมน์ที่ 3 (ขวา): รายการสินค้าที่ต้องเข้ารับ + สรุปราคา */}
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
                <div className="py-8 text-center text-slate-400 text-xs">
                  ไม่พบรายการสินค้าในคำขอนี้
                </div>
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
                            <span className="text-sm font-bold text-amber-600">
                              ฿{rowTotal.toLocaleString()}
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* กล่องสรุปรวมราคาสินค้า (สีส้มอ่อนเหมือนในรูป) */}
              <div className="mt-4 p-4 bg-amber-50/70 border border-amber-200 rounded-2xl flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-slate-800 text-sm">รวมราคาสินค้า</h4>
                  <p className="text-[11px] text-slate-500">
                    ({totalItemCount} ชิ้น จาก {items.length} รายการ)
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-amber-600 font-medium block">ราคารวมประเมิน</span>
                  <span className="text-2xl font-black text-amber-700">
                    ฿{totalEstimatedPrice.toLocaleString()}
                  </span>
                </div>
              </div>

              {/* กล่องราคาสรุปสุดท้าย (สีเขียวอ่อนเหมือนในรูป) */}
              <div className="p-4 bg-emerald-50/80 border border-emerald-200 rounded-2xl flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="text-xs font-semibold text-emerald-800">
                    ราคาสรุปสุดท้าย (ชำระแล้ว):
                  </span>
                </div>
                <span className="text-lg font-bold text-emerald-800">
                  ฿{(saleRequest?.finalPrice != null ? saleRequest.finalPrice : totalEstimatedPrice).toLocaleString()}
                </span>
              </div>
            </div>

          </div>
        </form>
      )}

      {/* Cancel Confirmation Modal */}
      {showCancelModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white max-w-md w-full p-6 sm:p-8 rounded-3xl shadow-2xl space-y-6 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center space-x-2 text-rose-600">
                <AlertCircle className="w-5 h-5" />
                <h3 className="text-lg font-bold text-slate-900">ยืนยันการยกเลิกนัดรับซื้อ</h3>
              </div>
              <button
                onClick={() => setShowCancelModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-sm text-slate-600">
              <p>
                คุณต้องการยกเลิกการนัดหมายเข้ารับสินค้าสำหรับคำขอ{' '}
                <span className="font-bold text-slate-900">#{requestId}</span> ใช่หรือไม่?
              </p>
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 text-xs space-y-1.5">
                <p>
                  <span className="text-slate-400 font-medium">วันที่นัดหมาย:</span>{' '}
                  <span className="font-semibold text-slate-800">{formatThaiDate(date)}</span>
                </p>
                <p>
                  <span className="text-slate-400 font-medium">ช่วงเวลา:</span>{' '}
                  <span className="font-semibold text-slate-800">
                    {startTime} น. - {endTime} น.
                  </span>
                </p>
                <p className="truncate">
                  <span className="text-slate-400 font-medium">สถานที่:</span>{' '}
                  <span className="font-semibold text-slate-800">{location}</span>
                </p>
              </div>
              <p className="text-xs text-rose-500 font-medium">
                * เมื่อยกเลิกแล้ว เจ้าหน้าที่จะระงับการเดินทางเข้ารับสินค้า และสถานะรายการจะเปลี่ยนเป็น &quot;ยกเลิกรายการ&quot;
              </p>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowCancelModal(false)}
                className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold py-2.5 rounded-xl transition text-sm"
              >
                ย้อนกลับ
              </button>
              <button
                type="button"
                disabled={cancelling}
                onClick={handleCancelAppointment}
                className="flex-1 bg-rose-600 hover:bg-rose-700 text-white font-semibold py-2.5 rounded-xl transition shadow-md shadow-rose-600/30 text-sm disabled:opacity-50"
              >
                {cancelling ? 'กำลังยกเลิก...' : 'ยืนยันยกเลิกนัดรับซื้อ'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Popup Error Modal */}
      {popupError && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl max-w-sm w-full p-6 space-y-5 animate-in fade-in zoom-in-95 duration-200">
            {/* Header */}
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

            {/* Body */}
            <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4">
              {popupError.split('\n').map((line, i) => (
                line.trim() === '' ? <br key={i} /> :
                <p key={i} className={`text-sm ${
                  i === 0 ? 'font-bold text-rose-700' : 'text-rose-600'
                }`}>{line}</p>
              ))}
            </div>

            {/* Actions */}
            <button
              type="button"
              onClick={() => setPopupError('')}
              className="w-full bg-rose-600 hover:bg-rose-700 text-white font-semibold py-2.5 rounded-xl transition shadow-md shadow-rose-600/30 text-sm"
            >
              ตกลง — กลับไปแก้ไข
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
