'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import api from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { saveSaleRequest } from '@/services/storageService';
import { Plus, Trash2, Image as ImageIcon, CheckCircle, AlertCircle, ShoppingCart, ArrowLeft } from 'lucide-react';

interface Category {
  categoryId: number;
  categoryName: string;
}

interface Product {
  productId: number;
  productName: string;
  category: Category;
  price?: number;
}

interface ItemInput {
  categoryId: number;
  productId: number | null;
  customProductName: string;
  itemDescription: string;
  quantity: number | string;
  picture: string;
}

/**
 * ย่อขนาดและบีบอัดรูปภาพฝั่ง Client ก่อนบันทึก
 * ลดขนาดจาก 5-10 MB เหลือ ~100-200 KB ทำให้เว็บโหลดเร็วขึ้นมากและป้องกัน LocalStorage เต็ม
 */
function compressImage(file: File, maxWidth = 1200, maxHeight = 1200, quality = 0.8): Promise<string> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        let width = img.width;
        let height = img.height;

        // คำนวณรักษาสัดส่วนภาพ (Aspect Ratio)
        if (width > maxWidth || height > maxHeight) {
          if (width / height > maxWidth / maxHeight) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          } else {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(event.target?.result as string);
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);
        // บีบอัดเป็น JPEG คุณภาพ 80% (ภาพยังคงคมชัดสูง แต่ประหยัดพื้นที่กว่า 90%)
        const compressedBase64 = canvas.toDataURL('image/jpeg', quality);
        resolve(compressedBase64);
      };
      img.onerror = () => {
        resolve(event.target?.result as string);
      };
    };
    reader.onerror = () => {
      resolve('');
    };
  });
}

function SellForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();

  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const [submitAttempted, setSubmitAttempted] = useState(false);

  const [items, setItems] = useState<ItemInput[]>([
    {
      categoryId: Number(searchParams.get('category')) || 1,
      productId: Number(searchParams.get('product')) || null,
      customProductName: '',
      itemDescription: '',
      quantity: 1,
      picture: '',
    },
  ]);

  useEffect(() => {
    if (user?.role === 'ROLE_ADMIN') {
      router.push('/admin/dashboard');
      return;
    }
    fetchMasterData();
  }, [user]);

  const fetchMasterData = async () => {
    try {
      const [catRes, prodRes] = await Promise.all([
        api.get('/categories'),
        api.get('/products')
      ]);
      setCategories(catRes.data);
      setProducts(prodRes.data);
    } catch (e) {
      // Mock data matching SRS if backend not running
      setCategories([
        { categoryId: 1, categoryName: 'เฟอร์นิเจอร์' },
        { categoryId: 2, categoryName: 'เครื่องใช้ไฟฟ้า' },
        { categoryId: 3, categoryName: 'เบ็ดเตล็ด' },
      ]);
      setProducts([
        { productId: 101, productName: 'เก้าอี้สำนักงานเพื่อสุขภาพ', category: { categoryId: 1, categoryName: 'เฟอร์นิเจอร์' } },
        { productId: 102, productName: 'โต๊ะกินข้าวไม้แอชพรีเมียม', category: { categoryId: 1, categoryName: 'เฟอร์นิเจอร์' } },
        { productId: 201, productName: 'ทีวี Smart TV 55 นิ้ว 4K', category: { categoryId: 2, categoryName: 'เครื่องใช้ไฟฟ้า' } },
        { productId: 202, productName: 'ตู้เย็น Inverter 2 ประตู 14 คิว', category: { categoryId: 2, categoryName: 'เครื่องใช้ไฟฟ้า' } },
        { productId: 301, productName: 'ชุดดัมเบล 20 กก. พร้อมเคส', category: { categoryId: 3, categoryName: 'เบ็ดเตล็ด' } }
      ]);
    }
  };

  const handleAddItem = () => {
    setItems([
      ...items,
      {
        categoryId: categories[0]?.categoryId || 1,
        productId: null,
        customProductName: '',
        itemDescription: '',
        quantity: 1,
        picture: '',
      },
    ]);
  };

  const handleRemoveItem = (index: number) => {
    if (items.length === 1) return;
    setItems(items.filter((_, i) => i !== index));
  };

  const handleItemChange = (index: number, field: keyof ItemInput, value: any) => {
    const newItems = [...items];
    newItems[index] = { ...newItems[index], [field]: value };
    setItems(newItems);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!user) {
      router.push('/login');
      return;
    }

    setSubmitAttempted(true);

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const qtyNum = parseInt(String(item.quantity)) || 0;
      if (!item.productId && (!item.customProductName || item.customProductName.trim().length < 2)) {
        setError(`รายการที่ ${i + 1}: กรุณาระบุชื่อสินค้าหรือเลือกจากหมวดหมู่ให้ถูกต้อง`);
        return;
      }
      if (qtyNum <= 0) {
        setError(`รายการที่ ${i + 1}: จำนวนสินค้าต้องเป็นจำนวนเต็มบวกมากกว่า 0`);
        return;
      }
      if (!item.picture) {
        setError(`รายการที่ ${i + 1}: กรุณาอัปโหลดรูปภาพสินค้าก่อนส่งคำขอ`);
        return;
      }
    }

    setLoading(true);

    let newRequestId = Math.floor(Math.random() * 900) + 100;
    let fetchedItems: any = null;

    try {
      const res = await api.post('/member/sale-requests', {
        memberId: user?.userId || 1,
        items: items.map((it) => ({ ...it, quantity: parseInt(String(it.quantity)) || 1 })),
      });
      if (res.data && res.data.requestId) {
        newRequestId = res.data.requestId;
        // Fetch real details to get real productDetailId for the DB
        try {
          const detailsRes = await api.get(`/sale-requests/${newRequestId}/details`);
          if (detailsRes.data && detailsRes.data.length > 0) {
            fetchedItems = detailsRes.data;
          }
        } catch (e) { }
      }
    } catch (err: any) {
      // API call offline or demo mode
    }

    // Save submitted sale request to local storage so exact items render on all pages
    const formattedItems = items.map((item, idx) => {
      let prodName = item.customProductName;
      let prodPrice: number | undefined = undefined;
      if (item.productId) {
        const found = products.find((p) => p.productId === item.productId);
        if (found) {
          if (!prodName) prodName = found.productName;
          prodPrice = found.price;
        }
      }
      if (!prodName) prodName = 'สินค้าเสนอขายมือสอง';

      const foundCat = categories.find((c) => c.categoryId === item.categoryId);

      // Use real ID if available, else mock
      const realDetailId = fetchedItems && fetchedItems[idx] ? fetchedItems[idx].productDetailId : (newRequestId * 10 + idx + 1);

      return {
        productDetailId: realDetailId,
        quantity: parseInt(String(item.quantity)) || 1,
        picture: item.picture || 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=500&auto=format&fit=crop&q=60',
        itemDescription: item.itemDescription?.trim() || '',
        product: {
          productId: item.productId || undefined,
          productName: prodName,
          price: prodPrice,
          category: {
            categoryId: item.categoryId,
            categoryName: foundCat ? foundCat.categoryName : 'ทั่วไป',
          },
        },
      };
    });

    const newSavedRequest = {
      requestId: newRequestId,
      requestDate: new Date().toISOString().split('T')[0],
      status: 'PENDING_EVALUATION' as const,
      memberId: user?.userId || 1,
      memberName: user?.name || 'สมชาย ใจดี',
      memberEmail: user?.email || 'somchai.m@email.com',
      items: formattedItems,
    };

    saveSaleRequest(newSavedRequest);

    setSuccess(true);
    setTimeout(() => {
      router.push('/member/requests');
    }, 1200);
    setLoading(false);
  };

  return (
    <div className="space-y-8">
      {/* ปุ่มย้อนกลับ */}
      <div>
        <Link
          href="/"
          className="inline-flex items-center space-x-1 text-slate-600 hover:text-blue-600 text-sm font-medium transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>ย้อนกลับไปหน้าหลัก</span>
        </Link>
      </div>

      <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm space-y-2">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-blue-100 text-blue-600 rounded-xl flex items-center justify-center font-bold">
            <ShoppingCart className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">ลงขายสินค้ามือสอง</h1>
            <p className="text-xs text-slate-500">กรอกรายละเอียดสินค้าที่ต้องการเสนอขายให้ร้านประเมินราคา (เพิ่มได้มากกว่า 1 ชิ้นในคำขอเดียว)</p>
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
          <span>ลงขายสินค้าสำเร็จ! ระบบกำลังนำท่านไปยังหน้ารายการสินค้าของฉัน...</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {items.map((item, index) => {
          const categoryProducts = products.filter((p) => p.category?.categoryId === item.categoryId);

          return (
            <div key={index} className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4 relative">
              <div className="flex justify-between items-center pb-3 border-b border-slate-100">
                <span className="font-bold text-slate-800 text-sm bg-blue-50 text-blue-700 px-3 py-1 rounded-full border border-blue-100">
                  รายการสินค้าที่ {index + 1}
                </span>
                {items.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveItem(index)}
                    className="text-red-500 hover:text-red-700 p-1.5 rounded-lg hover:bg-red-50 transition"
                    title="ลบรายการนี้"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">หมวดหมู่สินค้า *</label>
                  <select
                    value={item.categoryId}
                    onChange={(e) => handleItemChange(index, 'categoryId', Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 outline-none bg-white"
                  >
                    {categories.map((c) => (
                      <option key={c.categoryId} value={c.categoryId}>
                        {c.categoryName}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">เลือกสินค้ามาตรฐานหรือระบุเอง</label>
                  <select
                    value={item.productId || ''}
                    onChange={(e) => {
                      const val = e.target.value ? Number(e.target.value) : null;
                      handleItemChange(index, 'productId', val);
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 outline-none bg-white"
                  >
                    <option value="">-- อื่นๆ (ระบุชื่อสินค้าเอง) --</option>
                    {categoryProducts.map((p) => (
                      <option key={p.productId} value={p.productId}>
                        {p.productName}
                      </option>
                    ))}
                  </select>
                </div>

                {!item.productId && (
                  <div className="sm:col-span-2">
                    <label className="block font-medium text-slate-700 mb-1">อื่นๆ *</label>
                    <input
                      type="text"
                      placeholder="เช่น เก้าอี้"
                      value={item.customProductName}
                      onChange={(e) => handleItemChange(index, 'customProductName', e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 outline-none"
                    />
                  </div>
                )}

                <div className="sm:col-span-2">
                  <label className="block font-medium text-slate-700 mb-1">
                    รายละเอียดสินค้า{' '}
                    <span className="text-xs font-normal text-slate-400">(ข้อมูลเพิ่มเติม)</span>
                  </label>
                  <textarea
                    rows={2}
                    placeholder="เช่น ยาว 10นิ้ว "
                    value={item.itemDescription}
                    onChange={(e) => handleItemChange(index, 'itemDescription', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 outline-none text-sm resize-none"
                  />
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">จำนวนชิ้น ( quantity &gt; 0 ) *</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    value={item.quantity}
                    onChange={(e) => {
                      const cleanVal = e.target.value.replace(/[^0-9]/g, '');
                      handleItemChange(index, 'quantity', cleanVal);
                    }}
                    onKeyDown={(e) => {
                      if (['e', 'E', '+', '-', '.', ',', ' ', 'e', 'E'].includes(e.key)) {
                        e.preventDefault();
                      }
                    }}
                    onBlur={() => {
                      const num = parseInt(String(item.quantity));
                      if (isNaN(num) || num < 1) {
                        handleItemChange(index, 'quantity', 1);
                      } else {
                        handleItemChange(index, 'quantity', num);
                      }
                    }}
                    onFocus={(e) => e.target.select()}
                    placeholder="เช่น 1"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    รูปภาพสินค้า *{' '}
                    <span className="text-xs font-normal text-rose-500">(จำเป็นต้องอัปโหลดรูป)</span>
                  </label>
                  {item.picture ? (
                    <div className="relative group border border-slate-200 rounded-2xl p-2 bg-slate-50 flex items-center space-x-3">
                      <img
                        src={item.picture}
                        alt="Product preview"
                        className="w-16 h-16 rounded-xl object-cover border border-slate-200 bg-white shrink-0"
                      />
                      <div className="flex-grow min-w-0 text-xs">
                        <p className="font-semibold text-slate-800 truncate">รูปภาพอัปโหลดแล้ว</p>
                        <p className="text-slate-400 text-[10px]">รองรับ JPG, PNG (ไม่เกิน 10MB)</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleItemChange(index, 'picture', '')}
                        className="text-xs bg-red-50 text-red-600 hover:bg-red-100 font-medium px-3 py-1.5 rounded-lg transition"
                      >
                        ลบรูป
                      </button>
                    </div>
                  ) : (
                    <label className={`border-2 border-dashed rounded-2xl p-4 flex flex-col items-center justify-center cursor-pointer transition text-center space-y-1 ${
                      submitAttempted && !item.picture
                        ? 'border-rose-400 bg-rose-50 hover:border-rose-500 hover:bg-rose-100/50'
                        : 'border-slate-300 hover:border-blue-500 bg-slate-50 hover:bg-blue-50/50'
                    }`}>
                      <div className={`w-9 h-9 rounded-full flex items-center justify-center ${
                        submitAttempted && !item.picture ? 'bg-rose-100 text-rose-500' : 'bg-blue-100 text-blue-600'
                      }`}>
                        <ImageIcon className="w-5 h-5" />
                      </div>
                      <span className={`text-xs font-semibold ${
                        submitAttempted && !item.picture ? 'text-rose-600' : 'text-slate-700'
                      }`}>
                        {submitAttempted && !item.picture ? '⚠ กรุณาอัปโหลดรูปภาพสินค้า' : 'คลิกเพื่อเลือกไฟล์รูปภาพจากเครื่อง'}
                      </span>
                      <span className={`text-[10px] ${
                        submitAttempted && !item.picture ? 'text-rose-400' : 'text-slate-400'
                      }`}>
                        ไฟล์ PNG หรือ JPG ขนาดไม่เกิน 10MB
                      </span>
                      <input
                        type="file"
                        accept="image/png, image/jpeg, image/jpg, image/webp"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            if (file.size > 20 * 1024 * 1024) {
                              alert('ขนาดไฟล์รูปภาพเกิน 20MB กรุณาเลือกไฟล์ที่มีขนาดเล็กลง');
                              return;
                            }
                            try {
                              // ย่อรูปภาพให้อัตโนมัติ (ความกว้างสูงสุด 1200px คุณภาพ 80%)
                              const compressed = await compressImage(file);
                              handleItemChange(index, 'picture', compressed);
                            } catch {
                              const reader = new FileReader();
                              reader.onloadend = () => {
                                handleItemChange(index, 'picture', reader.result as string);
                              };
                              reader.readAsDataURL(file);
                            }
                          }
                        }}
                      />
                    </label>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        <div className="flex flex-wrap gap-4">
          <button
            type="button"
            onClick={handleAddItem}
            className="border-2 border-dashed border-slate-300 hover:border-blue-500 text-slate-700 hover:text-blue-600 font-semibold py-3 px-6 rounded-2xl transition flex items-center justify-center space-x-2 flex-grow bg-white"
          >
            <Plus className="w-5 h-5" />
            <span>+ เพิ่มสินค้าอีก 1 ชิ้นในคำขอนี้</span>
          </button>

          <button
            type="submit"
            disabled={loading}
            className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3.5 px-8 rounded-2xl transition shadow-lg shadow-blue-600/30 disabled:opacity-50 min-w-[200px]"
          >
            {loading ? 'กำลังส่งคำขอ...' : 'ส่งคำขอเสนอขายสินค้า'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function SellProductPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-slate-500">กำลังโหลด...</div>}>
      <SellForm />
    </Suspense>
  );
}

