'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import api from '@/services/api';
import { getStoredSaleRequests, SavedSaleRequest } from '@/services/storageService';
import { ArrowLeft, CheckCircle2, FileText, Printer, ShieldCheck } from 'lucide-react';

interface Receipt {
  receiptId: number;
  finalPrice: number;
  receiptDate: string;
  status: string;
  appointment?: {
    appointmentId: number;
    location: string;
  };
}

export default function ViewPurchaseReceiptPage() {
  const params = useParams();
  const appointmentId = params.id;

  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [saleRequest, setSaleRequest] = useState<SavedSaleRequest | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchReceipt();
  }, [appointmentId]);

  const fetchReceipt = async () => {
    setLoading(true);

    // ค้นหาข้อมูลคำขอขายจาก Local Storage (ค้นหาทั้งจาก appointmentId หรือ requestId)
    const stored = getStoredSaleRequests();
    const req = stored.find(
      (r) =>
        r.appointment?.appointmentId === Number(appointmentId) ||
        r.requestId === Number(appointmentId)
    );
    if (req) {
      setSaleRequest(req);
    }

    // คำนวณยอดรวมราคาสินค้าทั้งหมดที่มีในคำขอขาย
    const itemsTotal =
      req?.items?.reduce((sum, item) => {
        const p = item.estimatePrice?.estimatedPrice ?? item.estimatedPrice ?? 0;
        return sum + p * (item.quantity || 1);
      }, 0) || 0;

    // ยอดเงินสุทธิที่แท้จริง: ใช้ finalPrice ของคำขอขายที่ admin บันทึกหน้างาน
    // ถ้าไม่มีให้ fallback ไปที่ยอดรวมจาก estimated prices ของสินค้า
    const actualFinalPrice =
      req?.finalPrice && req.finalPrice > 0
        ? req.finalPrice
        : itemsTotal > 0
        ? itemsTotal
        : 0;

    try {
      const res = await api.get(`/receipts/appointment/${appointmentId}`);
      if (res.data && res.data.finalPrice && res.data.finalPrice > 0) {
        setReceipt(res.data);
      } else {
        setReceipt({
          receiptId: req ? req.requestId : Number(appointmentId),
          finalPrice: actualFinalPrice,
          receiptDate: req?.requestDate || new Date().toISOString().split('T')[0],
          status: 'PAID',
          appointment: {
            appointmentId: Number(appointmentId),
            location: req?.appointment?.location || '',
          },
        });
      }
    } catch (e) {
      // กรณี Mockup หรือไม่มีใน DB ให้ใช้ยอดคำนวณจริงจากสินค้า
      setReceipt({
        receiptId: req ? req.requestId : Number(appointmentId),
        finalPrice: actualFinalPrice,
        receiptDate: req?.requestDate || new Date().toISOString().split('T')[0],
        status: 'PAID',
        appointment: {
          appointmentId: Number(appointmentId),
          location: req?.appointment?.location || '',
        },
      });
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="flex items-center justify-between print:hidden">
        <Link
          href="/member/requests"
          className="inline-flex items-center space-x-1 text-slate-600 hover:text-blue-600 text-sm font-medium transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>ย้อนกลับไปหน้ารายการของฉัน</span>
        </Link>
        <button
          onClick={handlePrint}
          className="bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold px-4 py-2 rounded-xl transition flex items-center space-x-1 border border-slate-200"
        >
          <Printer className="w-4 h-4" />
          <span>พิมพ์ใบเสร็จรับเงิน</span>
        </button>
      </div>

      {/* Official Receipt Card */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-lg space-y-6 print:shadow-none print:border-none print:p-0">
        {/* Receipt Header */}
        <div className="flex justify-between items-start border-b border-slate-100 pb-5">
          <div>
            <h1 className="text-2xl font-black text-slate-900">ใบเสร็จรับเงิน</h1>
            <p className="text-xs text-slate-500 mt-1">
              วันที่: {receipt?.receiptDate || new Date().toISOString().split('T')[0]}
            </p>
          </div>
          <div>
            <span className="inline-flex items-center space-x-1 bg-emerald-50 text-emerald-700 px-3 py-1 rounded-full text-xs font-bold border border-emerald-200">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              <span>{receipt?.status === 'PAID' ? 'ชำระเงินเรียบร้อย' : 'เสร็จสมบูรณ์'}</span>
            </span>
          </div>
        </div>

        {/* Member Info */}
        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 text-xs flex justify-between items-center">
          <div>
            <span className="text-slate-400 font-medium">ผู้ขาย</span>
            <h4 className="font-bold text-slate-900 text-sm mt-0.5">{saleRequest?.memberName || 'สมาชิก'}</h4>
            {saleRequest?.memberEmail && (
              <p className="text-slate-500">{saleRequest.memberEmail}</p>
            )}
          </div>
          {saleRequest?.appointment?.location && (
            <div className="text-right max-w-[50%]">
              <span className="text-slate-400 font-medium">สถานที่รับสินค้า</span>
              <p className="text-slate-700 truncate mt-0.5" title={saleRequest.appointment.location}>
                {saleRequest.appointment.location}
              </p>
            </div>
          )}
        </div>

        {/* Itemized Table */}
        <div className="space-y-2.5">
          <h4 className="font-bold text-slate-800 text-sm">รายการสินค้า</h4>
          <div className="border border-slate-200 rounded-2xl overflow-hidden divide-y divide-slate-100 text-sm">
            {saleRequest && saleRequest.items && saleRequest.items.length > 0 ? (
              saleRequest.items.map((item, idx) => {
                let unitPrice = item.estimatePrice?.estimatedPrice ?? item.estimatedPrice ?? 0;

                // หากมีสินค้าเพียง 1 รายการ ให้ราคาสินค้าตรงกับยอดเงินสุทธิของใบเสร็จทันที
                if (saleRequest.items.length === 1 && receipt?.finalPrice && receipt.finalPrice > 0) {
                  unitPrice = receipt.finalPrice / (item.quantity || 1);
                }

                const itemTotal = unitPrice * (item.quantity || 1);
                return (
                  <div key={idx} className="p-3.5 sm:px-4 flex justify-between items-center hover:bg-slate-50/60 transition">
                    <div>
                      <p className="font-semibold text-slate-900">{item.product?.productName || 'สินค้ามือสอง'}</p>
                      <p className="text-xs text-slate-400">จำนวน: {item.quantity || 1} ชิ้น</p>
                    </div>
                    <span className="font-bold text-slate-800">
                      ฿{itemTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                );
              })
            ) : (
              <div className="p-3.5 sm:px-4 flex justify-between items-center hover:bg-slate-50/60 transition">
                <div>
                  <p className="font-semibold text-slate-900">สินค้ามือสองตามรายการรับซื้อ</p>
                  <p className="text-xs text-slate-400">จำนวน: 1 ชิ้น</p>
                </div>
                <span className="font-bold text-slate-800">
                  ฿{(receipt?.finalPrice || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Total Price */}
        <div className="pt-4 border-t border-slate-200 flex justify-between items-center">
          <span className="text-sm font-bold text-slate-700">ยอดเงินสุทธิ</span>
          <h2 className="text-2xl sm:text-3xl font-black text-emerald-600">
            ฿{(receipt?.finalPrice || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </h2>
        </div>
      </div>
    </div>
  );
}
