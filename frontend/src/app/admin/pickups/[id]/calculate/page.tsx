'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import api from '@/services/api';
import { getStoredSaleRequests, updateSaleRequest, SavedSaleRequest, ProductDetailItem } from '@/services/storageService';
import { ArrowLeft, CheckCircle, Calculator, FileText, AlertCircle, LayoutTemplate, MonitorSmartphone, Package } from 'lucide-react';

export default function AdminCalculateFinalPricePage() {
  const params = useParams();
  const router = useRouter();
  const appointmentId = Number(params.id);

  const [saleRequest, setSaleRequest] = useState<SavedSaleRequest | null>(null);
  const [details, setDetails] = useState<ProductDetailItem[]>([]);
  const [prices, setPrices] = useState<{ [key: number]: number }>({});
  const [basePrices, setBasePrices] = useState<{ [key: number]: number }>({});
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    fetchData();
  }, [appointmentId]);

  const fetchData = () => {
    setLoading(true);
    const stored = getStoredSaleRequests();
    const request = stored.find(r => r.appointment?.appointmentId === appointmentId);

    if (request && request.items) {
      setSaleRequest(request);
      setDetails(request.items);
      
      // Initialize prices from the estimated prices
      const initialPrices: { [key: number]: number } = {};
      request.items.forEach((item) => {
        initialPrices[item.productDetailId] = item.estimatePrice?.estimatedPrice || 0;
      });
      setPrices(initialPrices);
      setBasePrices({ ...initialPrices });
    } else {
      // Fallback mock
      const mockItems: ProductDetailItem[] = [
        {
          productDetailId: 101,
          quantity: 2,
          picture: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=500&auto=format&fit=crop&q=60',
          product: { productName: 'โซฟาหนัง 3 ที่นั่ง', category: { categoryId: 1, categoryName: 'เฟอร์นิเจอร์' } },
          estimatePrice: { estimatedPrice: 12500 }
        },
        {
          productDetailId: 102,
          quantity: 1,
          picture: 'https://images.unsplash.com/photo-1593998066526-65fcab3021a2?w=500&auto=format&fit=crop&q=60',
          product: { productName: 'Smart TV 55 นิ้ว 4K', category: { categoryId: 2, categoryName: 'เครื่องใช้ไฟฟ้า' } },
          estimatePrice: { estimatedPrice: 18900 }
        }
      ];
      setDetails(mockItems);
      const initialPrices: { [key: number]: number } = {};
      mockItems.forEach((item) => {
        initialPrices[item.productDetailId] = item.estimatePrice?.estimatedPrice || 0;
      });
      setPrices(initialPrices);
      setBasePrices({ ...initialPrices });
    }
    setLoading(false);
  };

  const handlePriceChange = (detailId: number, val: number) => {
    setPrices({ ...prices, [detailId]: val });
  };

  const calculateTotal = () => {
    return details.reduce((sum, item) => {
      const p = prices[item.productDetailId] || 0;
      return sum + (p * (item.quantity || 1));
    }, 0);
  };

  const finalPrice = calculateTotal();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (finalPrice <= 0) {
      setError('ยอดราคารับซื้อสุทธิต้องเป็นจำนวนเงินมากกว่า 0 บาท');
      return;
    }

    setLoading(true);

    try {
      await api.post(`/admin/appointments/${appointmentId}/final-price`, {
        finalPrice: finalPrice,
      });
    } catch (err: any) {
      // Fallback for demo mock mode
    }

    const updatedItems = details.map((item) => {
      const p = prices[item.productDetailId] !== undefined ? Number(prices[item.productDetailId]) : (item.estimatePrice?.estimatedPrice || 0);
      return {
        ...item,
        estimatedPrice: p,
        estimatePrice: {
          ...item.estimatePrice,
          estimatedPrice: p,
        },
      };
    });

    if (saleRequest) {
      updateSaleRequest(saleRequest.requestId, {
        status: 'COMPLETED',
        finalPrice: finalPrice,
        items: updatedItems,
      });
    }

    setSuccess(true);
    setTimeout(() => {
      router.push(`/member/receipt/${appointmentId}`);
    }, 1500);
    setLoading(false);
  };

  const groupedByCategory = details.reduce((acc, item) => {
    const catName = item.product?.category?.categoryName || 'ทั่วไป';
    if (!acc[catName]) acc[catName] = [];
    acc[catName].push(item);
    return acc;
  }, {} as Record<string, ProductDetailItem[]>);

  const getCategoryIcon = (catName: string) => {
    if (catName.includes('เฟอร์นิเจอร์')) return <LayoutTemplate className="w-5 h-5" />;
    if (catName.includes('เครื่องใช้ไฟฟ้า')) return <MonitorSmartphone className="w-5 h-5" />;
    return <Package className="w-5 h-5" />;
  };

  const getCategoryEnglish = (catName: string) => {
    if (catName.includes('เฟอร์นิเจอร์')) return 'Furniture';
    if (catName.includes('เครื่องใช้ไฟฟ้า')) return 'Electronics';
    return 'Miscellaneous';
  };

  if (loading) {
    return <div className="text-center py-20 text-slate-500">กำลังโหลด...</div>;
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <Link
          href="/admin/pickups"
          className="inline-flex items-center space-x-1 text-slate-600 hover:text-blue-600 text-sm font-medium transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>ย้อนกลับไปหน้าตารางนัดหมาย</span>
        </Link>
      </div>

      <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm space-y-2">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-blue-100 text-blue-600 rounded-xl flex items-center justify-center font-bold">
            <Calculator className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">คำนวณและยืนยันราคารับซื้อสุทธิหน้างาน</h1>
            <p className="text-xs text-slate-500">ปรับปรุงราคารับซื้อสุทธิตามสภาพสิ่งของจริง ณ วันเข้ารับ พร้อมออกใบเสร็จรับเงิน</p>
          </div>
        </div>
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
          <span>บันทึกราคาสุดท้ายและออกใบเสร็จสำเร็จ! กำลังแสดงใบเสร็จธุรกรรม...</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-white rounded-[20px] shadow-sm border border-slate-100 overflow-hidden pb-4">
          {Object.keys(groupedByCategory).map((category, idx) => {
            const categoryItems = groupedByCategory[category];
            
            return (
              <div key={category} className={`px-6 pt-6 ${idx > 0 ? 'mt-4 border-t border-slate-50' : ''}`}>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center space-x-2 text-blue-700 font-bold bg-blue-50/50 px-3 py-1.5 rounded-lg border border-blue-100">
                    {getCategoryIcon(category)}
                    <span>{category} ({getCategoryEnglish(category)})</span>
                  </div>
                  <div className="text-[11px] text-slate-400 font-medium">รวม {categoryItems.length} รายการ</div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-slate-400 border-b border-slate-100 text-left">
                        <th className="font-normal pb-3 w-16">รูปภาพ</th>
                        <th className="font-normal pb-3 pl-4">ชื่อสินค้า</th>
                        <th className="font-normal pb-3 text-center">จำนวน</th>
                        <th className="font-normal pb-3 text-right">ราคารวม (฿)</th>
                        <th className="font-normal pb-3 text-right w-52">ราคาต่อหน่วย (฿)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {categoryItems.map((item, i) => {
                        const unitPrice = prices[item.productDetailId] || 0;
                        const rowTotal = unitPrice * (item.quantity || 1);
                        return (
                          <tr key={i} className="hover:bg-slate-50/50 transition-colors">
                            <td className="py-4">
                              <img
                                src={item.picture || 'https://via.placeholder.com/80'}
                                alt="Product"
                                className="w-12 h-12 rounded-xl object-cover border border-slate-200"
                              />
                            </td>
                            <td className="py-4 pl-4 text-slate-800 font-bold text-sm">
                              {item.product?.productName || 'สินค้ามือสอง'}
                            </td>
                            <td className="py-4 text-center text-slate-500 text-sm">
                              {item.quantity}
                            </td>
                            <td className="py-4 text-right text-slate-500 font-medium">
                              {rowTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </td>
                            <td className="py-4 text-right">
                              <div className="relative flex items-center">
                                <span className="absolute left-3 text-slate-400 font-bold text-sm">฿</span>
                                <input
                                  type="number"
                                  min={0}
                                  required
                                  value={prices[item.productDetailId] === 0 ? '' : prices[item.productDetailId]}
                                  onChange={(e) => handlePriceChange(item.productDetailId, Number(e.target.value))}
                                  className="w-full pl-7 pr-24 py-2 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 outline-none text-slate-800 font-bold text-sm"
                                  placeholder="0.00"
                                />
                                {prices[item.productDetailId] !== basePrices[item.productDetailId] && (
                                  <span className="absolute right-1.5 px-2 py-0.5 text-[11px] font-semibold rounded-lg bg-blue-50 text-blue-700 border border-blue-100 pointer-events-none select-none">
                                    ปรับราคา
                                  </span>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}
        </div>

        {/* Summary Card */}
        <div className="bg-gradient-to-r from-blue-50 via-indigo-50 to-slate-50 rounded-[20px] p-6 flex flex-col sm:flex-row justify-between items-center gap-6 border border-blue-100">
          <div>
            <span className="text-xs text-blue-700 font-bold uppercase tracking-wider block mb-1">สรุปราคากลางรวมทั้งหมด</span>
            <div className="text-[32px] font-black text-blue-900 leading-none">
              ฿{finalPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
          </div>

          <div className="flex space-x-3 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => router.push('/admin/pickups')}
              className="w-full sm:w-auto bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 font-bold px-8 py-3.5 rounded-2xl transition flex items-center justify-center"
            >
              บันทึกแบบร่าง
            </button>
            <button
              type="submit"
              disabled={loading}
              className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-white font-bold px-8 py-3.5 rounded-2xl transition shadow-lg shadow-blue-600/30 flex items-center justify-center space-x-2 disabled:opacity-50"
            >
              <CheckCircle className="w-5 h-5" />
              <span>{loading ? 'กำลังบันทึก...' : 'บันทึกข้อมูล'}</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
