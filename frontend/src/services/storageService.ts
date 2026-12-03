export interface ProductDetailItem {
  productDetailId: number;
  quantity: number;
  picture: string;
  itemDescription?: string;
  product?: {
    productId?: number;
    productName: string;
    description?: string;
    condition?: string;
    brand?: string;
    category?: {
      categoryId: number;
      categoryName: string;
    };
  };
  estimatedPrice?: number;
  estimatePrice?: {
    estimatedPrice: number;
  };
}

export interface SavedSaleRequest {
  requestId: number;
  requestDate: string;
  status: 'PENDING_EVALUATION' | 'ESTIMATED' | 'APPOINTMENT_SCHEDULED' | 'COMPLETED' | 'CANCELLED';
  memberId: number;
  memberName: string;
  memberEmail: string;
  items: ProductDetailItem[];
  appointment?: {
    appointmentId: number;
    date: string;
    startTime: string;
    endTime: string;
    location: string;
    status: string;
  };
  finalPrice?: number;
  /** timestamp ล่าสุดที่ sync กับ API (ms) */
  _syncedAt?: number;
}

const STORAGE_KEY = 'secondhand_sale_requests';

export const getStoredSaleRequests = (): SavedSaleRequest[] => {
  if (typeof window === 'undefined') return [];
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return [];
  try {
    const list: SavedSaleRequest[] = JSON.parse(raw);
    let changed = false;
    list.forEach((r) => {
      if (r.appointment) {
        if (r.appointment.startTime === '09:00' && r.appointment.endTime === '11:00') {
          r.appointment.startTime = '08:00';
          r.appointment.endTime = '10:00';
          changed = true;
        }
      }
    });
    if (changed) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    }
    return list;
  } catch (e) {
    return [];
  }
};

export const saveSaleRequest = (newReq: SavedSaleRequest) => {
  const current = getStoredSaleRequests();
  const withTimestamp = { ...newReq, _syncedAt: Date.now() };
  const updated = [withTimestamp, ...current.filter(r => r.requestId !== newReq.requestId)];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return updated;
};

export const getSaleRequestById = (id: number): SavedSaleRequest | undefined => {
  const current = getStoredSaleRequests();
  return current.find(r => r.requestId === id);
};

export const updateSaleRequest = (id: number, updates: Partial<SavedSaleRequest>) => {
  const current = getStoredSaleRequests();
  const updated = current.map(r => {
    if (r.requestId === id) {
      return { ...r, ...updates, _syncedAt: Date.now() };
    }
    return r;
  });
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return updated;
};

export const clearStoredSaleRequests = () => {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(STORAGE_KEY);
};

/**
 * ดึงข้อมูล SaleRequest จาก API ก่อน แล้ว fallback ไป localStorage ถ้า API ไม่ตอบสนอง
 * ใช้แทน getSaleRequestById() ในหน้าที่ต้องการข้อมูลล่าสุดจากระบบจริง
 */
export const getSaleRequestWithApiFallback = async (
  id: number,
  apiFetcher: (id: number) => Promise<SavedSaleRequest | null>
): Promise<SavedSaleRequest | undefined> => {
  try {
    const fromApi = await apiFetcher(id);
    if (fromApi) {
      // อัปเดต localStorage ด้วยข้อมูลจาก API
      updateSaleRequest(id, fromApi);
      return fromApi;
    }
  } catch {
    // API ไม่ตอบสนอง → ใช้ localStorage แทน
  }
  return getSaleRequestById(id);
};
