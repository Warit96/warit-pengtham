'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import api from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { Package, Search, PlusCircle, ArrowRight, Info } from 'lucide-react';

interface Category {
  categoryId: number;
  categoryName: string;
  description: string;
}

interface Product {
  productId: number;
  productName: string;
  category: Category;
}

export default function CategoriesPage() {
  const { user } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedCatId, setSelectedCatId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [catRes, prodRes] = await Promise.all([
        api.get('/categories'),
        api.get('/products')
      ]);
      setCategories(catRes.data);
      setProducts(prodRes.data);
    } catch (e) {
      console.error('Error fetching data from database:', e);
      setCategories([]);
      setProducts([]);
    } finally {
      setLoading(false);
    }
  };

  const filteredProducts = selectedCatId
    ? products.filter((p) => p.category?.categoryId === selectedCatId)
    : products;

  const getCategoryBadgeClass = (name?: string) => {
    if (!name) return 'bg-slate-100 text-slate-700 border-slate-200';
    if (name.includes('เฟอร์นิเจอร์')) return 'bg-indigo-50 text-indigo-700 border-indigo-200';
    if (name.includes('เครื่องใช้ไฟฟ้า')) return 'bg-sky-50 text-sky-700 border-sky-200';
    if (name.includes('เบ็ดเตล็ด')) return 'bg-amber-50 text-amber-700 border-amber-200';
    return 'bg-blue-50 text-blue-700 border-blue-200';
  };

  return (
    <div className="space-y-8">
      <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex justify-between items-center flex-wrap gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">หมวดหมู่และรายการสินค้าที่รับซื้อ</h1>
            <p className="text-slate-500 text-sm mt-1">
              เลือกดูหมวดหมู่และตรวจสอบรายการสินค้าที่ระบบเปิดรับซื้อในปัจจุบัน
            </p>
          </div>
          {(!user || user.role === 'ROLE_MEMBER') && (
            <Link
              href="/sell"
              className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-2xl text-sm font-semibold transition flex items-center space-x-2 shadow-md shadow-blue-600/20"
            >
              <PlusCircle className="w-4 h-4" />
              <span>เสนอลงขายสินค้า</span>
            </Link>
          )}
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
          <button
            onClick={() => setSelectedCatId(null)}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition ${selectedCatId === null
                ? 'bg-blue-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
          >
            ทั้งหมด
          </button>
          {categories.map((cat) => (
            <button
              key={cat.categoryId}
              onClick={() => setSelectedCatId(cat.categoryId)}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition ${selectedCatId === cat.categoryId
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
            >
              {cat.categoryName}
            </button>
          ))}
        </div>
      </div>

      {/* Category Cards Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {categories.map((cat) => (
          <div key={cat.categoryId} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-3">
            <div className="w-10 h-10 bg-blue-100 text-blue-600 rounded-xl flex items-center justify-center font-bold">
              <Package className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">{cat.categoryName}</h3>
            <p className="text-xs text-slate-500 leading-relaxed">{cat.description}</p>
          </div>
        ))}
      </div>

      {/* Products Table / Grid */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex justify-between items-center">
          <h2 className="font-bold text-slate-900 text-lg">รายการสินค้าตัวอย่างในหมวดหมู่</h2>
          <span className="text-xs text-slate-500 bg-slate-100 px-3 py-1 rounded-full font-medium">
            พบ {filteredProducts.length} รายการ
          </span>
        </div>

        {filteredProducts.length === 0 ? (
          <div className="p-12 text-center text-slate-400 space-y-2">
            <Info className="w-8 h-8 mx-auto text-slate-300" />
            <p>ไม่พบหมวดหมู่หรือรายการสินค้า</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredProducts.map((prod) => (
              <div key={prod.productId} className="p-5 flex justify-between items-center hover:bg-slate-50 transition">
                <div className="space-y-1">
                  <span className={`text-xs font-semibold px-2.5 py-1 rounded-md border ${getCategoryBadgeClass(prod.category?.categoryName)}`}>
                    {prod.category?.categoryName || 'หมวดหมู่ทั่วไป'}
                  </span>
                  <h4 className="font-semibold text-slate-900 text-base pt-1">{prod.productName}</h4>
                </div>
                {(!user || user.role === 'ROLE_MEMBER') && (
                  <Link
                    href={`/sell?category=${prod.category?.categoryId}&product=${prod.productId}`}
                    className="bg-slate-100 hover:bg-blue-600 hover:text-white text-slate-700 text-xs font-semibold px-4 py-2 rounded-xl transition flex items-center space-x-1"
                  >
                    <span>ลงขายรายการนี้</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
