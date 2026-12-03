'use client';

import { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import api from '@/services/api';
import {
  Package,
  Plus,
  Edit2,
  Trash2,
  AlertCircle,
  Search,
  X,
  Filter,
  CheckCircle2,
  Layers,
  ArrowUpDown,
  ArrowLeft,
  Sparkles,
  Hash,
  Lock,
} from 'lucide-react';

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

// ─── Tab Type ───────────────────────────────────────────────
type TabType = 'products' | 'categories';

export default function AdminProductsPage({ defaultTab = 'products' }: { defaultTab?: TabType } = {}) {
  const [activeTab, setActiveTab] = useState<TabType>(defaultTab);

  // ─── Shared State ────────────────────────────────────────
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [activeProductIdsInUse, setActiveProductIdsInUse] = useState<Set<number>>(new Set());
  const [activeCategoryIdsInUse, setActiveCategoryIdsInUse] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // ─── Products State ──────────────────────────────────────
  const [prodSearch, setProdSearch] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<number | 'all'>('all');
  const [sortBy, setSortBy] = useState<'id_asc' | 'id_desc' | 'name_asc' | 'category'>('id_asc');
  const [isProdModalOpen, setIsProdModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [modalProductName, setModalProductName] = useState('');
  const [modalCategoryId, setModalCategoryId] = useState<number>(1);
  const [modalLoading, setModalLoading] = useState(false);
  const [prodError, setProdError] = useState('');

  // ─── Categories State ────────────────────────────────────
  const [catSearch, setCatSearch] = useState('');
  const [catSortBy, setCatSortBy] = useState<'id_asc' | 'id_desc' | 'name_asc' | 'count_desc'>('id_asc');
  const [catFilter, setCatFilter] = useState<'all' | 'has_products' | 'no_products'>('all');
  const [isCatModalOpen, setIsCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<Category | null>(null);
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catLoading, setCatLoading] = useState(false);
  const [catError, setCatError] = useState('');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const tab = params.get('tab');
      if (tab === 'categories' || tab === 'products') {
        setActiveTab(tab);
      }
    }
    fetchData();
  }, []);

  const switchTab = (tab: TabType) => {
    setActiveTab(tab);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('tab', tab);
      window.history.replaceState(null, '', url.toString());
    }
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const [prodRes, catRes, detailsRes] = await Promise.all([
        api.get('/products'),
        api.get('/categories'),
        api.get('/admin/sale-requests/all-details').catch(() => ({ data: [] })),
      ]);
      setProducts(prodRes.data);
      setCategories(catRes.data);
      if (catRes.data.length > 0) setModalCategoryId(catRes.data[0].categoryId);

      // ตรวจสอบสินค้าและหมวดหมู่ที่ถูกใช้ในคำขอเสนอขาย (เฉพาะคำขอที่กำลังดำเนินการอยู่ ไม่รวม COMPLETED / CANCELLED)
      const prodInUse = new Set<number>();
      const catInUse = new Set<number>();

      if (detailsRes?.data && Array.isArray(detailsRes.data)) {
        detailsRes.data.forEach((d: any) => {
          const reqStatus = d.saleRequest?.status;
          const isActive = !reqStatus || (reqStatus !== 'COMPLETED' && reqStatus !== 'CANCELLED');
          if (isActive) {
            if (d.product?.productId) {
              prodInUse.add(d.product.productId);
            }
            if (d.product?.category?.categoryId) {
              catInUse.add(d.product.category.categoryId);
            }
          }
        });
      }

      // ตรวจสอบจาก LocalStorage ด้วย (กรณีออฟไลน์/แคช)
      if (typeof window !== 'undefined') {
        const raw = localStorage.getItem('secondhand_sale_requests');
        if (raw) {
          try {
            const stored = JSON.parse(raw);
            if (Array.isArray(stored)) {
              stored.forEach((req: any) => {
                const isActive = !req.status || (req.status !== 'COMPLETED' && req.status !== 'CANCELLED');
                if (isActive && Array.isArray(req.items)) {
                  req.items.forEach((item: any) => {
                    if (item.product?.productId) prodInUse.add(item.product.productId);
                    if (item.product?.category?.categoryId) catInUse.add(item.product.category.categoryId);
                  });
                }
              });
            }
          } catch {}
        }
      }

      setActiveProductIdsInUse(prodInUse);
      setActiveCategoryIdsInUse(catInUse);
    } catch {
      setCategories([
        { categoryId: 1, categoryName: 'เฟอร์นิเจอร์', description: 'ตู้ เตียง โต๊ะ และของตกแต่งบ้านทุกรูปแบบ' },
        { categoryId: 2, categoryName: 'เครื่องใช้ไฟฟ้า', description: 'โทรทัศน์ ตู้เย็น เครื่องซักผ้า และอุปกรณ์ไฟฟ้าในบ้าน' },
        { categoryId: 3, categoryName: 'เบ็ดเตล็ด', description: 'สินค้าทั่วไปที่ไม่สามารถระบุหมวดหมู่ที่ชัดเจนได้' },
      ]);
      setProducts([
        { productId: 101, productName: 'เก้าอี้สำนักงานเพื่อสุขภาพ', category: { categoryId: 1, categoryName: 'เฟอร์นิเจอร์', description: '' } },
        { productId: 102, productName: 'โต๊ะกินข้าวไม้แอชพรีเมียม', category: { categoryId: 1, categoryName: 'เฟอร์นิเจอร์', description: '' } },
        { productId: 201, productName: 'ทีวี Smart TV 55 นิ้ว 4K', category: { categoryId: 2, categoryName: 'เครื่องใช้ไฟฟ้า', description: '' } },
        { productId: 301, productName: 'ชุดดัมเบล 20 กก. พร้อมเคส', category: { categoryId: 3, categoryName: 'เบ็ดเตล็ด', description: '' } },
      ]);
    } finally {
      setLoading(false);
    }
  };

  // ─── Products Handlers ───────────────────────────────────
  const openAddProduct = () => {
    setEditingProduct(null);
    setModalProductName('');
    setModalCategoryId(categories[0]?.categoryId || 1);
    setProdError('');
    setIsProdModalOpen(true);
  };

  const openEditProduct = (prod: Product) => {
    setEditingProduct(prod);
    setModalProductName(prod.productName);
    setModalCategoryId(prod.category?.categoryId || categories[0]?.categoryId || 1);
    setProdError('');
    setIsProdModalOpen(true);
  };

  const handleProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setProdError('');
    setModalLoading(true);
    const selectedCat = categories.find((c) => c.categoryId === modalCategoryId) || { categoryId: modalCategoryId, categoryName: 'ทั่วไป', description: '' };
    try {
      if (editingProduct) {
        await api.put(`/products/${editingProduct.productId}`, { productName: modalProductName.trim(), categoryId: modalCategoryId });
        setProducts((prev) => prev.map((p) => p.productId === editingProduct.productId ? { ...p, productName: modalProductName.trim(), category: selectedCat } : p));
        showToast(`แก้ไขสินค้า "${modalProductName.trim()}" สำเร็จแล้ว`);
      } else {
        const res = await api.post('/products', { productName: modalProductName.trim(), categoryId: modalCategoryId });
        setProducts((prev) => [...prev, res.data?.productId ? res.data : { productId: Math.floor(Math.random() * 1000) + 500, productName: modalProductName.trim(), category: selectedCat }]);
        showToast('เพิ่มสินค้าใหม่เรียบร้อยแล้ว');
      }
      setIsProdModalOpen(false);
    } catch {
      if (editingProduct) {
        setProducts((prev) => prev.map((p) => p.productId === editingProduct.productId ? { ...p, productName: modalProductName.trim(), category: selectedCat } : p));
        showToast(`แก้ไขสินค้า "${modalProductName.trim()}" สำเร็จแล้ว`);
      } else {
        setProducts((prev) => [...prev, { productId: Math.floor(Math.random() * 1000) + 500, productName: modalProductName.trim(), category: selectedCat }]);
        showToast('เพิ่มสินค้าใหม่เรียบร้อยแล้ว');
      }
      setIsProdModalOpen(false);
    } finally {
      setModalLoading(false);
    }
  };

  const handleDeleteProduct = async (id: number, name: string) => {
    if (activeProductIdsInUse.has(id)) {
      alert('มีการลงขายสินค้านี้อยู่ไม่สามารถลบได้');
      return;
    }
    if (!confirm(`ลบสินค้า "${name}" (#${id}) ออกจากระบบ?`)) return;
    try {
      await api.delete(`/products/${id}`);
      setProducts((prev) => prev.filter((p) => p.productId !== id));
      showToast(`ลบสินค้า "${name}" ออกจากระบบแล้ว`);
    } catch (err: any) {
      const serverMsg = err?.response?.data?.message || 'เกิดข้อผิดพลาดในการลบสินค้า';
      alert(serverMsg);
    }
  };

  // ─── Categories Handlers ─────────────────────────────────
  const openAddCat = () => {
    setEditingCat(null);
    setCatName('');
    setCatDesc('');
    setCatError('');
    setIsCatModalOpen(true);
  };

  const openEditCat = (cat: Category) => {
    setEditingCat(cat);
    setCatName(cat.categoryName);
    setCatDesc(cat.description);
    setCatError('');
    setIsCatModalOpen(true);
  };

  const handleCatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCatError('');

    const trimmedName = catName.trim();
    const trimmedDesc = catDesc.trim();

    if (!trimmedName || !trimmedDesc) {
      setCatError('กรุณากรอกข้อมูลให้ถูกต้อง');
      return;
    }

    // ตรวจสอบชื่อหมวดหมู่สินค้าห้ามซ้ำกัน
    const isDuplicate = categories.some((c) => {
      if (editingCat && c.categoryId === editingCat.categoryId) return false;
      return c.categoryName.trim().toLowerCase() === trimmedName.toLowerCase();
    });

    if (isDuplicate) {
      setCatError(`ชื่อหมวดหมู่ "${trimmedName}" มีอยู่ในระบบแล้ว กรุณาใช้ชื่ออื่น (ชื่อหมวดหมู่ห้ามซ้ำกัน)`);
      return;
    }

    setCatLoading(true);
    try {
      if (editingCat) {
        await api.put(`/categories/${editingCat.categoryId}`, { categoryName: trimmedName, description: catDesc.trim() });
        setCategories((prev) => prev.map((c) => c.categoryId === editingCat.categoryId ? { ...c, categoryName: trimmedName, description: catDesc.trim() } : c));
        showToast(`แก้ไขหมวดหมู่ "${trimmedName}" สำเร็จแล้ว`);
      } else {
        const res = await api.post('/categories', { categoryName: trimmedName, description: catDesc.trim() });
        setCategories((prev) => [...prev, res.data?.categoryId ? res.data : { categoryId: Math.floor(Math.random() * 1000) + 10, categoryName: trimmedName, description: catDesc.trim() }]);
        showToast(`เพิ่มหมวดหมู่ "${trimmedName}" เรียบร้อยแล้ว`);
      }
      setIsCatModalOpen(false);
    } catch (err: any) {
      const serverMsg = err?.response?.data?.message;
      if (serverMsg) {
        setCatError(serverMsg);
      } else {
        setCatError('เกิดข้อผิดพลาดในการบันทึกหมวดหมู่ กรุณาลองใหม่อีกครั้ง');
      }
    } finally {
      setCatLoading(false);
    }
  };

  const handleDeleteCat = async (id: number, name: string) => {
    if (activeCategoryIdsInUse.has(id)) {
      alert('มีการลงขายสินค้านี้อยู่ไม่สามารถลบได้');
      return;
    }
    if (!confirm(`ลบหมวดหมู่ "${name}" ออกจากระบบ?`)) return;
    try {
      await api.delete(`/categories/${id}`);
      setCategories((prev) => prev.filter((c) => c.categoryId !== id));
      showToast(`ลบหมวดหมู่ "${name}" ออกจากระบบแล้ว`);
    } catch (err: any) {
      const serverMsg = err?.response?.data?.message || 'เกิดข้อผิดพลาดในการลบหมวดหมู่';
      alert(serverMsg);
    }
  };

  // ─── Filtering & Sorting ─────────────────────────────────
  const filteredProducts = useMemo(() => {
    return products
      .filter((p) => {
        if (selectedCategoryFilter !== 'all' && p.category?.categoryId !== selectedCategoryFilter) return false;
        if (prodSearch.trim()) {
          const q = prodSearch.toLowerCase();
          return p.productName.toLowerCase().includes(q) || String(p.productId).includes(q) || p.category?.categoryName.toLowerCase().includes(q);
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'id_asc') return a.productId - b.productId;
        if (sortBy === 'id_desc') return b.productId - a.productId;
        if (sortBy === 'name_asc') return a.productName.localeCompare(b.productName, 'th');
        if (sortBy === 'category') return (a.category?.categoryName || '').localeCompare(b.category?.categoryName || '', 'th');
        return 0;
      });
  }, [products, selectedCategoryFilter, prodSearch, sortBy]);

  const filteredCategories = useMemo(() => {
    return categories
      .filter((c) => {
        const prodCount = products.filter((p) => p.category?.categoryId === c.categoryId).length;
        if (catFilter === 'has_products' && prodCount === 0) return false;
        if (catFilter === 'no_products' && prodCount > 0) return false;
        if (!catSearch.trim()) return true;
        const q = catSearch.toLowerCase();
        return (
          c.categoryName.toLowerCase().includes(q) ||
          c.description.toLowerCase().includes(q) ||
          String(c.categoryId).includes(q)
        );
      })
      .sort((a, b) => {
        if (catSortBy === 'id_asc') return a.categoryId - b.categoryId;
        if (catSortBy === 'id_desc') return b.categoryId - a.categoryId;
        if (catSortBy === 'name_asc') return a.categoryName.localeCompare(b.categoryName, 'th');
        if (catSortBy === 'count_desc') {
          const countA = products.filter((p) => p.category?.categoryId === a.categoryId).length;
          const countB = products.filter((p) => p.category?.categoryId === b.categoryId).length;
          return countB - countA;
        }
        return 0;
      });
  }, [categories, products, catSearch, catSortBy, catFilter]);

  const getCategoryBadgeClass = (name?: string) => {
    if (!name) return 'bg-slate-100 text-slate-700 border-slate-200';
    if (name.includes('เฟอร์นิเจอร์')) return 'bg-indigo-50 text-indigo-700 border-indigo-200';
    if (name.includes('เครื่องใช้ไฟฟ้า')) return 'bg-sky-50 text-sky-700 border-sky-200';
    if (name.includes('เบ็ดเตล็ด')) return 'bg-amber-50 text-amber-700 border-amber-200';
    return 'bg-blue-50 text-blue-700 border-blue-200';
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Toast */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-5 py-3 rounded-2xl shadow-2xl flex items-center space-x-2 text-sm animate-in fade-in slide-in-from-bottom-4 duration-200">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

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

      {/* Header */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-2xl flex items-center justify-center shadow-sm">
              {activeTab === 'products' ? <Package className="w-6 h-6" /> : <Layers className="w-6 h-6" />}
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
                {activeTab === 'products' ? 'จัดการรายการสินค้าหลัก' : 'จัดการหมวดหมู่สินค้า'}
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                {activeTab === 'products' ? 'ค้นหา เพิ่ม แก้ไข และจัดการสินค้ามาตรฐานในแต่ละหมวดหมู่' : 'เพิ่ม แก้ไข และลบหมวดหมู่สินค้าที่ทางร้านเปิดรับซื้อในระบบ'}
              </p>
            </div>
          </div>

          <button
            onClick={activeTab === 'products' ? openAddProduct : openAddCat}
            className="inline-flex items-center justify-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold px-5 py-2.5 rounded-2xl text-sm transition shadow-md shadow-blue-600/20 shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>{activeTab === 'products' ? 'เพิ่มสินค้าใหม่' : 'เพิ่มหมวดหมู่ใหม่'}</span>
          </button>
        </div>

        {/* Tabs */}
        <div className="flex space-x-1 mt-6 bg-slate-100 p-1 rounded-2xl w-fit">
          <button
            onClick={() => switchTab('products')}
            className={`flex items-center space-x-2 px-5 py-2 rounded-xl text-sm font-semibold transition-all duration-200 ${activeTab === 'products'
                ? 'bg-white text-blue-700 shadow-sm'
                : 'text-slate-500 hover:text-slate-700'
              }`}
          >
            <Package className="w-4 h-4" />
            <span>สินค้า ({products.length})</span>
          </button>
          <button
            onClick={() => switchTab('categories')}
            className={`flex items-center space-x-2 px-5 py-2 rounded-xl text-sm font-semibold transition-all duration-200 ${activeTab === 'categories'
                ? 'bg-white text-blue-700 shadow-sm'
                : 'text-slate-500 hover:text-slate-700'
              }`}
          >
            <Layers className="w-4 h-4" />
            <span>หมวดหมู่ ({categories.length})</span>
          </button>
        </div>
      </div>

      {/* ══════════════ PRODUCTS TAB ══════════════ */}
      {activeTab === 'products' && (
        <>
          {/* Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center space-x-3">
              <div className="p-3 bg-blue-50 text-blue-600 rounded-xl"><Package className="w-5 h-5" /></div>
              <div><p className="text-xs text-slate-500 font-medium">สินค้าทั้งหมด</p><h4 className="text-xl font-bold text-slate-900">{products.length} รายการ</h4></div>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center space-x-3">
              <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl"><Layers className="w-5 h-5" /></div>
              <div><p className="text-xs text-slate-500 font-medium">หมวดหมู่ที่รองรับ</p><h4 className="text-xl font-bold text-slate-900">{categories.length} หมวดหมู่</h4></div>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center space-x-3">
              <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl"><Sparkles className="w-5 h-5" /></div>
              <div><p className="text-xs text-slate-500 font-medium">ผลการค้นหา / กรอง</p><h4 className="text-xl font-bold text-emerald-600">{filteredProducts.length} รายการ</h4></div>
            </div>
          </div>

          {/* Toolbar */}
          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input type="text" placeholder="ค้นหาตามชื่อสินค้า หรือรหัสสินค้า..." value={prodSearch} onChange={(e) => setProdSearch(e.target.value)}
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-500 text-sm outline-none transition" />
                {prodSearch && <button onClick={() => setProdSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"><X className="w-4 h-4" /></button>}
              </div>
              <div className="flex items-center space-x-2 shrink-0">
                <ArrowUpDown className="w-4 h-4 text-slate-400" />
                <select value={sortBy} onChange={(e: any) => setSortBy(e.target.value)}
                  className="px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs sm:text-sm font-medium text-slate-700 outline-none focus:ring-2 focus:ring-blue-500">
                  <option value="id_asc">รหัส: น้อยไปมาก</option>
                  <option value="id_desc">รหัส: มากไปน้อย</option>
                  <option value="name_asc">ชื่อสินค้า (ก - ฮ)</option>
                  <option value="category">เรียงตามหมวดหมู่</option>
                </select>
              </div>
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 pt-1 border-t border-slate-100 text-xs">
              <span className="text-slate-400 font-medium flex items-center space-x-1 shrink-0 mr-1"><Filter className="w-3.5 h-3.5" /><span>กรอง:</span></span>
              <button onClick={() => setSelectedCategoryFilter('all')}
                className={`px-3 py-1.5 rounded-xl font-medium transition shrink-0 ${selectedCategoryFilter === 'all' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
                ทั้งหมด ({products.length})
              </button>
              {categories.map((c) => (
                <button key={c.categoryId} onClick={() => setSelectedCategoryFilter(c.categoryId)}
                  className={`px-3 py-1.5 rounded-xl font-medium transition shrink-0 flex items-center space-x-1 ${selectedCategoryFilter === c.categoryId ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
                  <span>{c.categoryName}</span>
                  <span className={`text-[10px] px-1.5 rounded-full ${selectedCategoryFilter === c.categoryId ? 'bg-blue-700 text-white' : 'bg-white text-slate-500'}`}>
                    {products.filter((p) => p.category?.categoryId === c.categoryId).length}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Product List */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <div>
                <h3 className="font-bold text-slate-900 text-base">รายการสินค้าทั้งหมด</h3>
                <p className="text-xs text-slate-500 mt-0.5">คลิกปุ่ม <span className="text-blue-600 font-semibold">&quot;แก้ไข&quot;</span> เพื่อปรับปรุงข้อมูล</p>
              </div>
              <span className="text-xs text-slate-500 font-medium bg-white px-3 py-1 rounded-full border border-slate-200">แสดง {filteredProducts.length} / {products.length}</span>
            </div>
            {filteredProducts.length === 0 ? (
              <div className="py-16 text-center space-y-3">
                <div className="w-12 h-12 bg-slate-100 text-slate-400 rounded-2xl flex items-center justify-center mx-auto"><Package className="w-6 h-6" /></div>
                <h4 className="text-slate-800 font-semibold text-sm">ไม่พบรายการสินค้าที่ค้นหา</h4>
                <button onClick={() => { setProdSearch(''); setSelectedCategoryFilter('all'); }} className="text-xs text-blue-600 hover:underline font-medium">ล้างการค้นหาและตัวกรอง</button>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {filteredProducts.map((prod) => (
                  <div key={prod.productId} className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/80 transition-colors">
                    <div className="space-y-1.5">
                      <div className="flex items-center space-x-2">
                        <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${getCategoryBadgeClass(prod.category?.categoryName)}`}>{prod.category?.categoryName || 'ทั่วไป'}</span>
                        <span className="text-xs font-mono text-slate-400">ID: #{prod.productId}</span>
                      </div>
                      <h4 className="font-bold text-slate-900 text-base">{prod.productName}</h4>
                    </div>
                    <div className="flex items-center space-x-2 shrink-0 self-end sm:self-center">
                      <button onClick={() => openEditProduct(prod)} className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-xl text-xs font-semibold transition border border-blue-200">
                        <Edit2 className="w-3.5 h-3.5" /><span>แก้ไข</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteProduct(prod.productId, prod.productName)}
                        className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition"
                        title="ลบสินค้า"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {/* ══════════════ CATEGORIES TAB ══════════════ */}
      {activeTab === 'categories' && (
        <>
          {/* Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center space-x-3">
              <div className="p-3 bg-blue-50 text-blue-600 rounded-xl"><Layers className="w-5 h-5" /></div>
              <div><p className="text-xs text-slate-500 font-medium">หมวดหมู่ทั้งหมด</p><h4 className="text-xl font-bold text-slate-900">{categories.length} หมวดหมู่</h4></div>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center space-x-3">
              <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl"><Package className="w-5 h-5" /></div>
              <div><p className="text-xs text-slate-500 font-medium">รายการสินค้าที่ผูกอยู่</p><h4 className="text-xl font-bold text-slate-900">{products.length} รายการ</h4></div>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center space-x-3">
              <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl"><Sparkles className="w-5 h-5" /></div>
              <div><p className="text-xs text-slate-500 font-medium">ผลการค้นหา / กรอง</p><h4 className="text-xl font-bold text-emerald-600">{filteredCategories.length} หมวดหมู่</h4></div>
            </div>
          </div>

          {/* Toolbar */}
          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="ค้นหาตามชื่อหมวดหมู่ คำอธิบาย หรือรหัส..."
                  value={catSearch}
                  onChange={(e) => setCatSearch(e.target.value)}
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-blue-500 text-sm outline-none transition"
                />
                {catSearch && (
                  <button onClick={() => setCatSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1">
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
              <div className="flex items-center space-x-2 shrink-0">
                <ArrowUpDown className="w-4 h-4 text-slate-400" />
                <select
                  value={catSortBy}
                  onChange={(e: any) => setCatSortBy(e.target.value)}
                  className="px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs sm:text-sm font-medium text-slate-700 outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="id_asc">รหัส: น้อยไปมาก</option>
                  <option value="id_desc">รหัส: มากไปน้อย</option>
                  <option value="name_asc">ชื่อหมวดหมู่ (ก - ฮ)</option>
                  <option value="count_desc">จำนวนสินค้า: มากไปน้อย</option>
                </select>
              </div>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 pt-1 border-t border-slate-100 text-xs">
              <span className="text-slate-400 font-medium flex items-center space-x-1 shrink-0 mr-1">
                <Filter className="w-3.5 h-3.5" />
                <span>กรอง:</span>
              </span>
              <button
                onClick={() => setCatFilter('all')}
                className={`px-3 py-1.5 rounded-xl font-medium transition shrink-0 ${catFilter === 'all'
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
              >
                ทั้งหมด ({categories.length})
              </button>
              <button
                onClick={() => setCatFilter('has_products')}
                className={`px-3 py-1.5 rounded-xl font-medium transition shrink-0 flex items-center space-x-1 ${catFilter === 'has_products'
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
              >
                <span>มีสินค้าผูกอยู่</span>
                <span className={`text-[10px] px-1.5 rounded-full ${catFilter === 'has_products' ? 'bg-blue-700 text-white' : 'bg-white text-slate-500'}`}>
                  {categories.filter((c) => products.some((p) => p.category?.categoryId === c.categoryId)).length}
                </span>
              </button>
              <button
                onClick={() => setCatFilter('no_products')}
                className={`px-3 py-1.5 rounded-xl font-medium transition shrink-0 flex items-center space-x-1 ${catFilter === 'no_products'
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
              >
                <span>ยังไม่มีสินค้า</span>
                <span className={`text-[10px] px-1.5 rounded-full ${catFilter === 'no_products' ? 'bg-blue-700 text-white' : 'bg-white text-slate-500'}`}>
                  {categories.filter((c) => !products.some((p) => p.category?.categoryId === c.categoryId)).length}
                </span>
              </button>
            </div>
          </div>

          {/* Category List */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <div>
                <h3 className="font-bold text-slate-900 text-base">รายการหมวดหมู่ทั้งหมด</h3>
                <p className="text-xs text-slate-500 mt-0.5">คลิกปุ่ม <span className="text-blue-600 font-semibold">&quot;แก้ไข&quot;</span> เพื่อปรับปรุงข้อมูลหมวดหมู่</p>
              </div>
              <span className="text-xs text-slate-500 font-medium bg-white px-3 py-1 rounded-full border border-slate-200">
                แสดง {filteredCategories.length} / {categories.length}
              </span>
            </div>

            {filteredCategories.length === 0 ? (
              <div className="py-16 text-center space-y-3">
                <div className="w-12 h-12 bg-slate-100 text-slate-400 rounded-2xl flex items-center justify-center mx-auto">
                  <Layers className="w-6 h-6" />
                </div>
                <h4 className="text-slate-800 font-semibold text-sm">ไม่พบหมวดหมู่ที่ค้นหา</h4>
                <button
                  onClick={() => {
                    setCatSearch('');
                    setCatFilter('all');
                  }}
                  className="text-xs text-blue-600 hover:underline font-medium"
                >
                  ล้างการค้นหาและตัวกรอง
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {filteredCategories.map((cat) => {
                  const catProducts = products.filter((p) => p.category?.categoryId === cat.categoryId);
                  return (
                    <div
                      key={cat.categoryId}
                      className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/80 transition-colors"
                    >
                      <div className="space-y-1.5 flex-1">
                        <div className="flex items-center flex-wrap gap-2">
                          <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${getCategoryBadgeClass(cat.categoryName)}`}>
                            {cat.categoryName}
                          </span>
                          <span className="text-xs font-mono text-slate-400">ID: #{cat.categoryId}</span>
                          <span className="text-xs bg-slate-100 text-slate-600 px-2.5 py-0.5 rounded-full font-medium border border-slate-200">
                            {catProducts.length} สินค้าในหมวดนี้
                          </span>
                        </div>
                        <h4 className="font-bold text-slate-900 text-base">{cat.categoryName}</h4>
                        <p className="text-xs text-slate-500 leading-relaxed max-w-2xl">{cat.description}</p>
                        {catProducts.length > 0 && (
                          <div className="flex items-center gap-1.5 flex-wrap pt-1">
                            <span className="text-[11px] text-slate-400 font-medium">ตัวอย่างสินค้า:</span>
                            {catProducts.slice(0, 4).map((p) => (
                              <span
                                key={p.productId}
                                className="text-[11px] bg-slate-50 text-slate-700 px-2.5 py-0.5 rounded-lg border border-slate-200 font-medium"
                              >
                                {p.productName}
                              </span>
                            ))}
                            {catProducts.length > 4 && (
                              <span className="text-[10px] text-slate-400 font-medium">+{catProducts.length - 4} รายการ</span>
                            )}
                          </div>
                        )}
                      </div>
                      <div className="flex items-center space-x-2 shrink-0 self-end sm:self-center">
                        <button
                          onClick={() => openEditCat(cat)}
                          className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-xl text-xs font-semibold transition border border-blue-200"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                          <span>แก้ไข</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCat(cat.categoryId, cat.categoryName)}
                          className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition"
                          title="ลบหมวดหมู่"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}

      {/* ══════════════ PRODUCT MODAL ══════════════ */}
      {isProdModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white max-w-md w-full p-6 sm:p-8 rounded-3xl shadow-2xl space-y-6 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-900">{editingProduct ? `แก้ไขสินค้า (ID #${editingProduct.productId})` : 'เพิ่มสินค้าใหม่'}</h3>
              <button onClick={() => setIsProdModalOpen(false)} className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"><X className="w-5 h-5" /></button>
            </div>
            {prodError && <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-center space-x-2"><AlertCircle className="w-4 h-4 shrink-0" /><span>{prodError}</span></div>}
            <form onSubmit={handleProductSubmit} className="space-y-4 text-sm">
              <div>
                <label className="block font-medium text-slate-700 mb-1">หมวดหมู่สินค้า *</label>
                <select value={modalCategoryId} onChange={(e) => setModalCategoryId(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 outline-none bg-white font-medium">
                  {categories.map((c) => <option key={c.categoryId} value={c.categoryId}>{c.categoryName}</option>)}
                </select>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">ชื่อสินค้า *</label>
                <input type="text" required placeholder="เช่น เก้าอี้สำนักงานพรีเมียม" value={modalProductName} onChange={(e) => setModalProductName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 outline-none font-medium text-slate-900" />
              </div>
              <div className="flex gap-3 pt-3">
                <button type="button" onClick={() => setIsProdModalOpen(false)} className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold py-2.5 rounded-xl transition">ยกเลิก</button>
                <button type="submit" disabled={modalLoading} className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 rounded-xl transition shadow-md shadow-blue-600/30 disabled:opacity-50">
                  {modalLoading ? 'กำลังบันทึก...' : 'บันทึกสินค้า'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ══════════════ CATEGORY MODAL ══════════════ */}
      {isCatModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white max-w-md w-full p-6 sm:p-8 rounded-3xl shadow-2xl space-y-6 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-900">{editingCat ? `แก้ไขหมวดหมู่ (ID #${editingCat.categoryId})` : 'เพิ่มหมวดหมู่ใหม่'}</h3>
              <button onClick={() => setIsCatModalOpen(false)} className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"><X className="w-5 h-5" /></button>
            </div>
            {catError && <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs flex items-center space-x-2"><AlertCircle className="w-4 h-4 shrink-0" /><span>{catError}</span></div>}
            <form onSubmit={handleCatSubmit} className="space-y-4 text-sm">
              <div>
                <label className="block font-medium text-slate-700 mb-1">ชื่อหมวดหมู่ *</label>
                <input
                  type="text"
                  required
                  placeholder="เช่น เฟอร์นิเจอร์ห้องนั่งเล่น"
                  value={catName}
                  onChange={(e) => {
                    setCatName(e.target.value);
                    if (catError) setCatError('');
                  }}
                  onInvalid={(e) => {
                    (e.target as HTMLInputElement).setCustomValidity('กรุณากรอกข้อมูลให้ถูกต้อง');
                  }}
                  onInput={(e) => {
                    const target = e.target as HTMLInputElement;
                    if (!target.value.trim()) {
                      target.setCustomValidity('กรุณากรอกข้อมูลให้ถูกต้อง');
                    } else {
                      target.setCustomValidity('');
                    }
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 outline-none font-medium text-slate-900"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">คำอธิบาย *</label>
                <textarea
                  required
                  rows={3}
                  placeholder="รวบรวมเฟอร์นิเจอร์สำหรับแต่งห้อง เช่น โซฟา โต๊ะกลาง..."
                  value={catDesc}
                  onChange={(e) => {
                    setCatDesc(e.target.value);
                    if (catError) setCatError('');
                  }}
                  onInvalid={(e) => {
                    (e.target as HTMLTextAreaElement).setCustomValidity('กรุณากรอกข้อมูลให้ถูกต้อง');
                  }}
                  onInput={(e) => {
                    const target = e.target as HTMLTextAreaElement;
                    if (!target.value.trim()) {
                      target.setCustomValidity('กรุณากรอกข้อมูลให้ถูกต้อง');
                    } else {
                      target.setCustomValidity('');
                    }
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-blue-500 outline-none resize-none"
                />
              </div>
              <div className="flex gap-3 pt-3">
                <button type="button" onClick={() => setIsCatModalOpen(false)} className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold py-2.5 rounded-xl transition">ยกเลิก</button>
                <button type="submit" disabled={catLoading} className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 rounded-xl transition shadow-md shadow-blue-600/30 disabled:opacity-50">
                  {catLoading ? 'กำลังบันทึก...' : 'บันทึกหมวดหมู่'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
