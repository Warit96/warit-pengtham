'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import api from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { getSaleRequestById, getStoredSaleRequests, updateSaleRequest, SavedSaleRequest } from '@/services/storageService';
import { ArrowLeft, Calculator, CheckCircle, AlertCircle, DollarSign, Package, ZoomIn, X, Eye, Lock } from 'lucide-react';

interface ProductDetail {
  productDetailId: number;
  quantity: number;
  picture: string;
  itemDescription?: string;
  product?: {
    productId?: number;
    productName: string;
    price?: number;
    category?: {
      categoryId?: number;
      categoryName: string;
    };
  };
  estimatePrice?: {
    estimatedPrice: number;
  };
}

export default function AdminEstimatePricePage() {
  const params = useParams();
  const router = useRouter();
  const requestId = Number(params.id);
  const { user } = useAuth();

  const [details, setDetails] = useState<ProductDetail[]>([]);
  const [prices, setPrices] = useState<{ [key: number]: number }>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);
  const [productAvgHints, setProductAvgHints] = useState<{ [detailId: number]: { avgPrice: number; count: number } }>({});
  const [basePrices, setBasePrices] = useState<{ [key: number]: number }>({});
  const [modifiedIds, setModifiedIds] = useState<{ [key: number]: boolean }>({});
  const [requestStatus, setRequestStatus] = useState<string>('PENDING_EVALUATION');

  // เป็น View Only ถ้าสถานะไม่ใช่ PENDING_EVALUATION
  const isViewOnly = requestStatus !== 'PENDING_EVALUATION';

  useEffect(() => {
    fetchDetails();
  }, [requestId]);

  const fetchDetails = async () => {
    let fetchedDetails: ProductDetail[] = [];

    // 1. Try local storage for exact user submitted items
    const stored = getSaleRequestById(requestId);
    if (stored && stored.items && stored.items.length > 0) {
      fetchedDetails = stored.items as ProductDetail[];
      // ดึงสถานะจาก local storage
      if (stored.status) {
        setRequestStatus(stored.status);
      }
    } else {
      // 2. Try API endpoint
      try {
        const res = await api.get(`/sale-requests/${requestId}/details`);
        if (res.data && res.data.length > 0) {
          fetchedDetails = res.data;
        }
        // ดึงสถานะจาก API ด้วย
        try {
          const reqRes = await api.get(`/sale-requests/${requestId}`);
          if (reqRes.data?.status) {
            setRequestStatus(reqRes.data.status);
          }
        } catch (_) {}
      } catch (e) {
        // Fallback mockup
        fetchedDetails = [
          {
            productDetailId: 601,
            quantity: 1,
            picture: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=500&auto=format&fit=crop&q=60',
            product: {
              productName: 'เก้าอี้สำนักงานเพื่อสุขภาพ',
              category: { categoryName: 'เฟอร์นิเจอร์' },
            },
          },
        ];
      }
    }

    setDetails(fetchedDetails);

    // 1. ดึงประวัติคำขอเสนอขายทั้งหมดในระบบ (ทั้งจาก LocalStorage และ API)
    let allRequests: SavedSaleRequest[] = getStoredSaleRequests();
    try {
      const apiReqs = await api.get('/admin/sale-requests');
      if (apiReqs.data && Array.isArray(apiReqs.data)) {
        apiReqs.data.forEach((ar: any) => {
          if (!allRequests.some((r) => r.requestId === ar.requestId)) {
            allRequests.push({
              requestId: ar.requestId,
              requestDate: ar.requestDate,
              status: ar.status,
              memberId: ar.member?.memberId || 1,
              memberName: ar.member?.firstName ? `${ar.member.firstName} ${ar.member.lastName || ''}`.trim() : 'สมาชิก',
              memberEmail: ar.member?.email || '',
              items: (ar.productDetails || []).map((pd: any) => ({
                productDetailId: pd.productDetailId,
                quantity: pd.quantity || 1,
                picture: pd.picture || '',
                estimatedPrice: pd.estimatePrice?.estimatedPrice,
                estimatePrice: pd.estimatePrice,
                product: pd.product ? {
                  productId: pd.product.productId,
                  productName: pd.product.productName,
                  category: pd.product.category,
                } : undefined,
              })),
            });
          }
        });
      }
    } catch (_) {}

    // ⭐️ คำนวณราคาเฉลี่ยของสินค้านั้นๆ จากประวัติที่เคยมีคนลงขาย (เอาราคามารวมและหารให้เป็นค่าเฉลี่ย)
    const productAvgMap: { [detailId: number]: { avgPrice: number; count: number } } = {};
    const initialPrices: { [key: number]: number } = {};
    const baseMap: { [key: number]: number } = {};
    const initialModified: { [key: number]: boolean } = {};

    fetchedDetails.forEach((d) => {
      // ค้นหาราคาของสินค้านี้จากประวัติคำขออื่นๆ ที่เคยมีคนลงขายและประเมินราคาแล้ว
      const pastPrices: number[] = [];

      allRequests.forEach((req) => {
        if (req.requestId !== requestId && req.items) {
          req.items.forEach((it: any) => {
            const p = it.estimatePrice?.estimatedPrice || it.estimatedPrice;
            if (p !== undefined && p !== null && Number(p) > 0) {
              const sameId = d.product?.productId && it.product?.productId && d.product.productId === it.product.productId;
              const sameName = d.product?.productName && it.product?.productName &&
                d.product.productName.trim().toLowerCase() === it.product.productName.trim().toLowerCase();
              if (sameId || sameName) {
                pastPrices.push(Number(p));
              }
            }
          });
        }
      });

      // นำราคาสินค้านั้นๆ ที่เคยลงขายมารวมกันและหารเป็นค่าเฉลี่ย
      let avgProductPrice = 0;
      if (pastPrices.length > 0) {
        const sum = pastPrices.reduce((acc, curr) => acc + curr, 0);
        avgProductPrice = Math.round(sum / pastPrices.length);
      }

      productAvgMap[d.productDetailId] = {
        avgPrice: avgProductPrice,
        count: pastPrices.length,
      };

      // 1) ราคาประเมินเดิมในคำขอนี้ (ถ้าเคยบันทึกไว้แล้ว)
      const existingPrice = d.estimatePrice?.estimatedPrice || (d as any).estimatedPrice;

      // 2) นำราคาเฉลี่ยของสินค้านั้นๆ มาแสดงในช่องราคา (ถ้ายังไม่มีประวัติให้เป็น 0)
      const realProductPrice = (existingPrice && Number(existingPrice) > 0)
        ? Number(existingPrice)
        : (avgProductPrice > 0 ? avgProductPrice : 0);

      initialPrices[d.productDetailId] = realProductPrice;
      baseMap[d.productDetailId] = realProductPrice;
      initialModified[d.productDetailId] = false;
    });

    setProductAvgHints(productAvgMap);
    setPrices(initialPrices);
    setBasePrices(baseMap);
    setModifiedIds(initialModified);
  };

  const handlePriceChange = (detailId: number, val: number | string) => {
    const numVal = val === '' ? ('' as any) : Number(val);
    setPrices((prev) => ({ ...prev, [detailId]: numVal }));

    // ถ้าค่าตั้งต้นเดิมเป็น 0: หากกรอกราคามากกว่า 0 ให้ถือว่าปรับราคาแล้ว
    // ถ้าค่าตั้งต้นเดิมมากกว่า 0: หากราคาเปลี่ยนไปจากฐานเดิม ให้ถือว่าปรับราคาแล้ว
    const base = basePrices[detailId] ?? 0;
    setModifiedIds((prev) => ({
      ...prev,
      [detailId]: numVal !== '' && (base === 0 ? Number(numVal) > 0 : Number(numVal) !== base),
    }));
  };

  const calculateTotal = () => {
    return details.reduce((sum, d) => {
      const p = Number(prices[d.productDetailId]) || 0;
      return sum + p * (d.quantity || 1);
    }, 0);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    // ตรวจสอบว่าสินค้าทุกรายการต้องมีราคาประเมินมากกว่า 0 บาท
    const hasInvalidPrice = details.some((d) => {
      const p = Number(prices[d.productDetailId]);
      return isNaN(p) || p <= 0;
    });

    if (hasInvalidPrice) {
      setError('กรุณากำหนดราคาประเมินให้มากกว่า 0 บาท สำหรับทุกรายการสินค้า');
      setLoading(false);
      return;
    }

    try {
      const total = calculateTotal();
      const stored = getSaleRequestById(requestId);
      if (stored) {
        const updatedItems = stored.items?.map((it) => {
          const p = Number(prices[it.productDetailId]) || 0;
          return {
            ...it,
            estimatedPrice: p,
            estimatePrice: { estimatedPrice: p },
            isPriceModified: modifiedIds[it.productDetailId] || false,
          };
        });
        updateSaleRequest(requestId, {
          status: 'ESTIMATED',
          items: updatedItems,
          finalPrice: total,
        });
      }

      // Try API as well if available
      try {
        await api.post('/admin/estimate-price', {
          requestId,
          items: Object.entries(prices).map(([id, price]) => ({
            productDetailId: Number(id),
            estimatedPrice: Number(price) || 0,
          })),
        });
      } catch (err) {
        // Mock fallback mode
      }

      setSuccess(true);
      setTimeout(() => {
        router.push('/admin/requests');
      }, 1200);
    } catch (err) {
      setError('เกิดข้อผิดพลาดในการบันทึกราคาประเมิน');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <Link
          href="/admin/requests"
          className="inline-flex items-center space-x-1 text-slate-600 hover:text-blue-600 text-sm font-medium transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>ย้อนกลับไปหน้ารายการคำขอทั้งหมด</span>
        </Link>
        <span className="text-xs bg-amber-100 text-amber-800 px-3 py-1 rounded-full font-bold border border-amber-200">
          ประเมินคำขอขาย #{requestId}
        </span>
      </div>

      <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm space-y-2">
        <div className="flex items-center space-x-3">
          <div className={`w-10 h-10 ${isViewOnly ? 'bg-slate-100 text-slate-500' : 'bg-amber-100 text-amber-600'} rounded-xl flex items-center justify-center font-bold`}>
            {isViewOnly ? <Eye className="w-5 h-5" /> : <Calculator className="w-5 h-5" />}
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              {isViewOnly ? 'ดูรายละเอียดการประเมินราคา (View Only)' : 'กำหนดราคากลางประเมินสินค้า (Add Estimate Price)'}
            </h1>
            <p className="text-xs text-slate-500">
              {isViewOnly
                ? 'รายการนี้ได้รับการประเมินราคาแล้ว ไม่สามารถแก้ไขได้'
                : 'ตรวจสอบรายละเอียดสภาพสินค้า แนบราคาประเมินต่อหน่วย และยืนยันราคารวมให้สมาชิกรับทราบ'}
            </p>
          </div>
        </div>

        {/* View Only Badge */}
        {isViewOnly && (
          <div className="flex items-center gap-2 mt-2 p-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs text-slate-600">
            <Lock className="w-4 h-4 text-slate-400 shrink-0" />
            <span>คำขอนี้มีสถานะ <strong className="text-slate-800">{
              requestStatus === 'ESTIMATED' ? 'ประเมินราคาแล้ว' :
              requestStatus === 'APPOINTMENT_SCHEDULED' ? 'รอนัดหมายเข้ารับ' :
              requestStatus === 'COMPLETED' ? 'เสร็จสมบูรณ์' :
              requestStatus === 'CANCELLED' ? 'ยกเลิก' : requestStatus
            }</strong> — ดูข้อมูลได้อย่างเดียว ไม่สามารถแก้ไขราคาประเมินได้</span>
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
          <span>บันทึกราคาประเมินสำเร็จ! ระบบได้ส่งแจ้งเตือนราคาไปยังสมาชิกแล้ว...</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden divide-y divide-slate-100">
          <div className="p-6 bg-slate-50 border-b border-slate-200 flex justify-between items-center">
            <span className="font-bold text-slate-800 text-sm">รายการสินค้าที่ต้องประเมินราคา</span>
            <span className="text-xs text-slate-500">คำนวณตามสภาพตลาด</span>
          </div>

          {details.map((item) => (
            <div key={item.productDetailId} className="p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div className="flex items-center space-x-4">
                <div
                  className="relative group cursor-pointer shrink-0"
                  onClick={() => setLightboxImage(item.picture || 'https://via.placeholder.com/80')}
                >
                  <img
                    src={item.picture || 'https://via.placeholder.com/80'}
                    alt="Product"
                    className="w-20 h-20 rounded-2xl object-cover border border-slate-200 group-hover:brightness-75 transition"
                  />
                  <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition">
                    <ZoomIn className="w-6 h-6 text-white drop-shadow-lg" />
                  </div>
                </div>
                <div>
                  <span className="text-xs font-semibold text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-100">
                    {item.product?.category?.categoryName || 'ทั่วไป'}
                  </span>
                  <h4 className="font-bold text-slate-900 text-base pt-1">
                    {item.product?.productName || 'สินค้าเสนอขาย'}
                  </h4>
                  <p className="text-xs text-slate-400 mt-0.5">จำนวนเสนอขาย: {item.quantity} ชิ้น</p>
                  {item.itemDescription?.trim() && (
                    <p className="text-xs text-slate-600 mt-1.5 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200/80 max-w-md whitespace-pre-line">
                      <span className="font-semibold text-slate-700">รายละเอียดสินค้า: </span>
                      {item.itemDescription}
                    </p>
                  )}
                </div>
              </div>

              <div className="w-full sm:w-64 space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  {isViewOnly ? 'ราคาประเมินต่อหน่วย (บาท)' : 'กำหนดราคาประเมินต่อหน่วย (บาท) *'}
                </label>
                <div className="relative flex items-center">
                  <span className="absolute left-3.5 text-slate-400 font-bold text-sm">฿</span>
                  <input
                    type="number"
                    min={1}
                    required={!isViewOnly}
                    disabled={isViewOnly}
                    value={prices[item.productDetailId] !== undefined && prices[item.productDetailId] !== ('' as any) ? prices[item.productDetailId] : ''}
                    onChange={(e) => {
                      if (isViewOnly) return;
                      e.target.setCustomValidity('');
                      handlePriceChange(item.productDetailId, e.target.value);
                    }}
                    onInvalid={(e) => {
                      (e.target as HTMLInputElement).setCustomValidity('กรุณากรอกข้อมูลให้ถูกต้อง');
                    }}
                    onInput={(e) => {
                      const target = e.target as HTMLInputElement;
                      if (!target.value || Number(target.value) <= 0) {
                        target.setCustomValidity('กรุณากรอกข้อมูลให้ถูกต้อง');
                      } else {
                        target.setCustomValidity('');
                      }
                    }}
                    onFocus={(e) => {
                      if (e.target.value === '0') {
                        e.target.select();
                      }
                    }}
                    className={`w-full pl-8 pr-36 py-2.5 rounded-2xl border font-bold text-slate-900 outline-none text-base transition shadow-xs ${
                      isViewOnly
                        ? 'bg-slate-100 border-slate-200 text-slate-500 cursor-not-allowed'
                        : 'bg-white border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100'
                    }`}
                  />
                  {prices[item.productDetailId] !== undefined && prices[item.productDetailId] !== ('' as any) && (
                    <span
                      className={`absolute right-2 px-2.5 py-1 text-xs rounded-xl border pointer-events-none select-none transition-colors duration-150 ${
                        isViewOnly
                          ? ((item as any).isPriceModified || modifiedIds[item.productDetailId]
                              ? 'bg-blue-50 text-blue-700 border-blue-200 font-bold'
                              : 'bg-slate-100 text-slate-600 border-slate-200 font-medium')
                          : (modifiedIds[item.productDetailId]
                              ? 'bg-blue-50 text-blue-700 border-blue-200 font-bold'
                              : Number(prices[item.productDetailId]) === 0
                              ? 'bg-slate-100 text-slate-600 border-slate-200 font-medium'
                              : 'bg-amber-50 text-amber-700 border-amber-200 font-medium')
                      }`}
                    >
                      {isViewOnly
                        ? ((item as any).isPriceModified || modifiedIds[item.productDetailId] ? 'ปรับราคาแล้ว' : 'ราคาประเมิน')
                        : (modifiedIds[item.productDetailId]
                            ? 'ปรับราคาแล้ว'
                            : (productAvgHints[item.productDetailId]?.avgPrice || 0) > 0
                            ? 'ราคาเฉลี่ย'
                            : 'ยังไม่มีประวัติราคา')}
                    </span>
                  )}
                  {isViewOnly && (!prices[item.productDetailId] || Number(prices[item.productDetailId]) <= 0) && (
                    <span className="absolute right-3">
                      <Lock className="w-4 h-4 text-slate-300" />
                    </span>
                  )}
                </div>
                {!isViewOnly && (
                  <div className="space-y-0.5 px-1 pt-0.5">
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span>ราคาเฉลี่ยจากประวัติที่เคยลงขาย:</span>
                      <span className={`font-bold ${(productAvgHints[item.productDetailId]?.avgPrice || 0) > 0 ? 'text-amber-600' : 'text-slate-400'}`}>
                        {(productAvgHints[item.productDetailId]?.avgPrice || 0) > 0
                          ? `฿${productAvgHints[item.productDetailId].avgPrice.toLocaleString()} (จาก ${productAvgHints[item.productDetailId].count} รายการ)`
                          : 'ยังไม่มีประวัติการขาย (฿0)'}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}

          {/* Evaluation Total Summary */}
          <div className="p-6 bg-amber-50/50 flex flex-col sm:flex-row justify-between items-center gap-4">
            <div>
              <span className="text-xs text-amber-800 font-bold uppercase tracking-wider">สรุปราคารวมประเมินทั้งหมด (Total Estimated)</span>
              <h2 className="text-3xl font-black text-amber-900 mt-0.5">
                ฿{calculateTotal().toLocaleString()}
              </h2>
            </div>

            {/* แสดงปุ่มยืนยันเฉพาะเมื่อเป็น PENDING_EVALUATION เท่านั้น */}
            {!isViewOnly && (
              <button
                type="submit"
                disabled={loading}
                className="w-full sm:w-auto bg-amber-500 hover:bg-amber-600 text-white font-bold px-8 py-3.5 rounded-2xl transition shadow-lg shadow-amber-500/30 disabled:opacity-50"
              >
                {loading ? 'กำลังบันทึกราคา...' : 'ยืนยันและส่งผลการประเมินราคาให้สมาชิก'}
              </button>
            )}

            {/* ปุ่มกลับแทนเมื่อ View Only */}
            {isViewOnly && (
              <Link
                href="/admin/requests"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold px-8 py-3.5 rounded-2xl transition border border-slate-200"
              >
                <ArrowLeft className="w-4 h-4" />
                กลับไปหน้ารายการ
              </Link>
            )}
          </div>
        </div>
      </form>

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
