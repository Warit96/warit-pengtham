'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import api from '@/services/api';
import { getSaleRequestById, updateSaleRequest } from '@/services/storageService';
import {
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Save,
  LayoutTemplate,
  MonitorSmartphone,
  Package,
  XCircle,
  AlertCircle,
  X,
  ZoomIn,
} from 'lucide-react';

interface ProductDetail {
  productDetailId: number;
  quantity: number;
  picture: string;
  product?: {
    productName: string;
    category?: {
      categoryName: string;
    };
  };
  estimatePrice?: {
    estimatedPrice: number;
  };
}

export default function MemberEstimateViewPage() {
  const params = useParams();
  const router = useRouter();
  const requestId = Number(params.id);

  const [details, setDetails] = useState<ProductDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState('ราคาประเมินต่ำกว่าที่คาดหวัง');
  const [otherReason, setOtherReason] = useState('');
  const [cancelling, setCancelling] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);

  useEffect(() => {
    fetchEstimate();
  }, [requestId]);

  const fetchEstimate = async () => {
    // 1. Try local storage
    const stored = getSaleRequestById(requestId);
    if (stored && stored.items && stored.items.length > 0) {
      setDetails(stored.items as ProductDetail[]);
      setLoading(false);
      return;
    }

    // 2. Try API endpoint
    try {
      const res = await api.get(`/sale-requests/${requestId}/details`);
      if (res.data && res.data.length > 0) {
        setDetails(res.data);
        setLoading(false);
        return;
      }
    } catch (e) {
      // Fallback mockup matching Figure 3.22 exactly
      setDetails([
        {
          productDetailId: 1,
          quantity: 2,
          picture: '',
          product: {
            productName: 'โต๊ะรับประทานอาหารไม้สัก',
            category: { categoryName: 'เฟอร์นิเจอร์' },
          },
          estimatePrice: { estimatedPrice: 1500 },
        },
        {
          productDetailId: 2,
          quantity: 4,
          picture: '',
          product: {
            productName: 'เก้าอี้นวม',
            category: { categoryName: 'เฟอร์นิเจอร์' },
          },
          estimatePrice: { estimatedPrice: 500 },
        },
        {
          productDetailId: 3,
          quantity: 1,
          picture: '',
          product: {
            productName: 'เตียงคิงไซส์ โครงเหล็ก',
            category: { categoryName: 'เฟอร์นิเจอร์' },
          },
          estimatePrice: { estimatedPrice: 5000 },
        },
        {
          productDetailId: 4,
          quantity: 1,
          picture: '',
          product: {
            productName: 'ตู้เย็น 2 ประตู 14 คิว',
            category: { categoryName: 'เครื่องใช้ไฟฟ้า' },
          },
          estimatePrice: { estimatedPrice: 4500 },
        },
        {
          productDetailId: 5,
          quantity: 2,
          picture: '',
          product: {
            productName: 'คอมเพรสเซอร์แอร์ 12,000 BTU',
            category: { categoryName: 'เครื่องใช้ไฟฟ้า' },
          },
          estimatePrice: { estimatedPrice: 3000 },
        },
        {
          productDetailId: 6,
          quantity: 3,
          picture: '',
          product: {
            productName: 'หม้อสแตนเลส (ชุด 3 ใบ)',
            category: { categoryName: 'เบ็ดเตล็ด' },
          },
          estimatePrice: { estimatedPrice: 200 },
        },
        {
          productDetailId: 7,
          quantity: 10,
          picture: '',
          product: {
            productName: 'ถุงมือผ้ากันความร้อน',
            category: { categoryName: 'เบ็ดเตล็ด' },
          },
          estimatePrice: { estimatedPrice: 50 },
        },
        {
          productDetailId: 8,
          quantity: 2,
          picture: '',
          product: {
            productName: 'ถังน้ำพลาสติก 20 ลิตร',
            category: { categoryName: 'เบ็ดเตล็ด' },
          },
          estimatePrice: { estimatedPrice: 400 },
        },
      ]);
      setLoading(false);
      return;
    }

    setLoading(false);
  };

  const handleCancelSaleRequest = async () => {
    setCancelling(true);
    const finalReason = cancelReason === 'อื่นๆ' ? (otherReason || 'ไม่ระบุ') : cancelReason;

    try {
      await api.put(`/member/sale-requests/cancel/${requestId}?reason=${encodeURIComponent(finalReason)}`);
    } catch (e) {
      // offline fallback
    }

    updateSaleRequest(requestId, { status: 'CANCELLED' });
    setCancelling(false);
    setShowCancelModal(false);
    router.push('/member/requests');
  };

  const groupedByCategory = details.reduce((acc, item) => {
    const catName = item.product?.category?.categoryName || 'ทั่วไป';
    if (!acc[catName]) acc[catName] = [];
    acc[catName].push(item);
    return acc;
  }, {} as Record<string, ProductDetail[]>);

  const categoryTotals = Object.keys(groupedByCategory).reduce((acc, cat) => {
    acc[cat] = groupedByCategory[cat].reduce((sum, item) => {
      return sum + (item.estimatePrice?.estimatedPrice || 0) * (item.quantity || 1);
    }, 0);
    return acc;
  }, {} as Record<string, number>);

  const categoryAverages = Object.keys(groupedByCategory).reduce((acc, cat) => {
    const items = groupedByCategory[cat];
    const total = items.reduce((sum, item) => sum + (item.estimatePrice?.estimatedPrice || 0), 0);
    acc[cat] = items.length > 0 ? Math.round(total / items.length) : 0;
    return acc;
  }, {} as Record<string, number>);

  const totalPrice = Object.values(categoryTotals).reduce((sum, total) => sum + total, 0);
  const totalItemsCount = details.length;

  const getCategoryIcon = (catName: string) => {
    if (catName.includes('เฟอร์นิเจอร์')) return <LayoutTemplate className="w-5 h-5" />;
    if (catName.includes('เครื่องใช้ไฟฟ้า')) return <MonitorSmartphone className="w-5 h-5" />;
    return <Package className="w-5 h-5" />;
  };

  const getCategoryEnglish = (catName: string) => {
    if (catName.includes('เฟอร์นิเจอร์')) return 'Furniture';
    if (catName.includes('เครื่องใช้ไฟฟ้า')) return 'Appliances';
    return 'Misc';
  };

  if (loading) {
    return <div className="text-center py-20 text-slate-500">กำลังโหลดข้อมูล...</div>;
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* ปุ่มย้อนกลับ */}
      <div className="flex items-center justify-between">
        <Link
          href="/member/requests"
          className="inline-flex items-center space-x-1 text-slate-600 hover:text-blue-600 text-sm font-medium transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>ย้อนกลับไปหน้ารายการของฉัน</span>
        </Link>
      </div>

      {/* Header */}
      <div className="mb-8">
        <h1 className="text-[28px] font-bold text-slate-900 leading-tight">หน้ารายการประเมิน</h1>
        <p className="text-sm text-slate-500 mt-1">ตรวจสอบและยืนยันรายการทรัพย์สินที่ได้รับการประเมินราคาเรียบร้อยแล้ว</p>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Left Content - Item List */}
        <div className="flex-1 space-y-6">
          <div className="bg-white rounded-[20px] shadow-sm border border-slate-100 overflow-hidden pb-4">
            <div className="p-6 pb-2 border-b border-slate-100">
              <h2 className="text-lg font-bold text-slate-800">รายการสินค้าที่ต้องประเมิน</h2>
              <p className="text-xs text-slate-400">ระบุราคาประเมินตามสภาพจริงโดยอ้างอิงจากราคากลาง</p>
            </div>

            {Object.keys(groupedByCategory).map((category, idx) => (
              <div key={category} className={`px-6 pt-6 ${idx > 0 ? 'mt-4 border-t border-slate-50' : ''}`}>
                <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
                  <div className="flex items-center space-x-2 text-blue-700 font-bold bg-blue-50/50 px-3 py-1.5 rounded-lg border border-blue-100">
                    {getCategoryIcon(category)}
                    <span>{category} ({getCategoryEnglish(category)})</span>
                  </div>
                  <div className="text-right">
                    <span className="text-[11px] text-slate-400 font-medium block">รวมหมวดหมู่</span>
                    <div className="text-[15px] font-bold text-blue-700">
                      ฿{categoryTotals[category].toLocaleString()}
                    </div>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-slate-400 border-b border-slate-100 text-left">
                        <th className="font-normal pb-3 w-[50%]">รายการสินค้า</th>
                        <th className="font-normal pb-3 text-center w-[15%]">จำนวน</th>
                        <th className="font-normal pb-3 text-right w-[15%]">ราคาต่อหน่วย</th>
                        <th className="font-normal pb-3 text-right w-[20%]">ราคารวม</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {groupedByCategory[category].map((item, i) => {
                        const unitPrice = item.estimatePrice?.estimatedPrice || 0;
                        const rowTotal = unitPrice * (item.quantity || 1);
                        const imgSrc = item.picture || 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=500&auto=format&fit=crop&q=60';
                        return (
                          <tr key={i} className="hover:bg-slate-50/50 transition-colors">
                            <td className="py-4 text-slate-700 font-medium">
                              <div className="flex items-center space-x-3">
                                <div
                                  className="relative group cursor-pointer shrink-0"
                                  onClick={() => setLightboxImage(imgSrc)}
                                  title="คลิกเพื่อดูรูปภาพขนาดใหญ่"
                                >
                                  <img
                                    src={imgSrc}
                                    alt={item.product?.productName || 'Product'}
                                    className="w-12 h-12 rounded-xl object-cover border border-slate-200 group-hover:brightness-75 transition shadow-sm"
                                  />
                                  <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition">
                                    <ZoomIn className="w-4 h-4 text-white drop-shadow-md" />
                                  </div>
                                </div>
                                <span>{item.product?.productName}</span>
                              </div>
                            </td>
                            <td className="py-4 text-center text-slate-600">{item.quantity}</td>
                            <td className="py-4 text-right text-slate-500">฿{unitPrice.toLocaleString()}</td>
                            <td className="py-4 text-right font-bold text-slate-800">฿{rowTotal.toLocaleString()}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Sidebar - Summary */}
        <div className="w-full lg:w-[340px] shrink-0">
          <div className="bg-white rounded-[20px] shadow-sm border border-slate-100 p-6 sticky top-6">
            <div className="flex items-center space-x-2 mb-6">
              <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center">
                <Package className="w-4 h-4 text-slate-600" />
              </div>
              <h2 className="text-lg font-bold text-slate-900">สรุปยอดประเมิน</h2>
            </div>

            <div className="space-y-4 mb-6 text-sm">
              <div className="flex justify-between items-center text-slate-500 pb-4 border-b border-slate-100">
                <span>จำนวนรายการ</span>
                <span className="font-bold text-slate-800">{totalItemsCount} รายการ</span>
              </div>

              {Object.keys(categoryTotals).map((cat) => (
                <div key={cat} className="flex justify-between items-center">
                  <span className="text-slate-600">{cat}</span>
                  <span className="font-semibold text-slate-800">฿{categoryTotals[cat].toLocaleString()}</span>
                </div>
              ))}
            </div>

            <div className="pt-4 border-t border-slate-100 mb-6">
              <div className="flex justify-between items-center mb-1">
                <span className="text-sm font-bold text-slate-500">ราคาสรุปรวมทั้งหมด</span>
              </div>
              <div className="text-[32px] font-black text-blue-700">
                ฿{totalPrice.toLocaleString()}
              </div>
            </div>

            <div className="bg-blue-50/80 border border-blue-100 rounded-xl p-3 flex items-start space-x-2 mb-6">
              <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
              <p className="text-xs text-blue-800 leading-snug">
                การประเมินได้รับการรับรองแล้ว
              </p>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                onClick={() => router.push(`/member/pickup/${requestId}`)}
                className="w-full bg-[#0a2351] hover:bg-[#081a3d] text-white font-medium py-3.5 rounded-xl transition shadow-sm text-sm flex items-center justify-center space-x-2"
              >
                <span>ยอมรับราคาและดำเนินการต่อ</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              
              <button
                type="button"
                onClick={() => setShowCancelModal(true)}
                className="w-full bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-semibold py-3.5 rounded-xl transition text-sm flex items-center justify-center space-x-2 shadow-sm"
              >
                <XCircle className="w-4 h-4 text-rose-600" />
                <span>ยกเลิก (ไม่พอใจราคาประเมิน)</span>
              </button>

              <button
                type="button"
                onClick={() => router.push('/member/requests')}
                className="w-full bg-white hover:bg-slate-50 text-slate-600 border border-slate-200 font-medium py-3 rounded-xl transition text-sm flex items-center justify-center space-x-2"
              >
                <Save className="w-4 h-4" />
                <span>บันทึกแบบร่างและกลับ</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Cancel Estimation Modal */}
      {showCancelModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white max-w-md w-full p-6 sm:p-8 rounded-3xl shadow-2xl space-y-5 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center space-x-2 text-rose-600">
                <AlertCircle className="w-5 h-5" />
                <h3 className="text-lg font-bold text-slate-900">ยกเลิกเนื่องจากไม่พอใจราคาประเมิน</h3>
              </div>
              <button
                onClick={() => setShowCancelModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-sm text-slate-600">
              <div className="bg-rose-50/60 p-4 rounded-2xl border border-rose-100 space-y-1 text-xs">
                <div className="flex justify-between text-slate-700">
                  <span className="text-slate-500 font-medium">รหัสคำขอ:</span>
                  <span className="font-bold text-slate-900">#{requestId}</span>
                </div>
                <div className="flex justify-between text-slate-700">
                  <span className="text-slate-500 font-medium">ราคาสรุปรวมที่ประเมินได้:</span>
                  <span className="font-bold text-rose-700 text-sm">฿{totalPrice.toLocaleString()}</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">
                  เหตุผลที่ต้องการยกเลิกคำขอ:
                </label>
                <div className="space-y-2 text-xs">
                  {[
                    'ราคาประเมินต่ำกว่าที่คาดหวัง',
                    'พบช่องทางจำหน่ายอื่นที่ให้ราคาสูงกว่า',
                    'เปลี่ยนใจ ไม่ต้องการขายแล้ว',
                    'อื่นๆ',
                  ].map((reason) => (
                    <label
                      key={reason}
                      className="flex items-center space-x-2.5 p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer transition"
                    >
                      <input
                        type="radio"
                        name="cancelReason"
                        value={reason}
                        checked={cancelReason === reason}
                        onChange={(e) => setCancelReason(e.target.value)}
                        className="w-4 h-4 text-rose-600 focus:ring-rose-500"
                      />
                      <span className="text-slate-700 font-medium">{reason}</span>
                    </label>
                  ))}
                </div>

                {cancelReason === 'อื่นๆ' && (
                  <input
                    type="text"
                    placeholder="ระบุเหตุผลเพิ่มเติม..."
                    value={otherReason}
                    onChange={(e) => setOtherReason(e.target.value)}
                    className="mt-2 w-full px-3.5 py-2 text-xs rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-rose-400"
                  />
                )}
              </div>

              <p className="text-xs text-rose-500 font-medium">
                * เมื่อยืนยันการยกเลิก สถานะจะเปลี่ยนเป็น &quot;ยกเลิกรายการ&quot; ทันที และจะไม่มีการจัดนัดหมายเข้ารับสินค้า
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
                onClick={handleCancelSaleRequest}
                className="flex-1 bg-rose-600 hover:bg-rose-700 text-white font-semibold py-2.5 rounded-xl transition shadow-md shadow-rose-600/30 text-sm disabled:opacity-50"
              >
                {cancelling ? 'กำลังยกเลิก...' : 'ยืนยันยกเลิกคำขอ'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Image Lightbox Modal */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLightboxImage(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxImage(null)}
            className="absolute top-6 right-6 text-white/80 hover:text-white transition z-10"
          >
            <X className="w-8 h-8" />
          </button>
          <img
            src={lightboxImage}
            alt="Product Full View"
            className="max-w-full max-h-[85vh] rounded-2xl shadow-2xl object-contain animate-in fade-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}
