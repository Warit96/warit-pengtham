'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import api from '@/services/api';
import { getStoredSaleRequests } from '@/services/storageService';

export interface NotificationItem {
  notificationId: number;
  message: string;
  type: string; // 'admin' | 'member'
  createdAt?: string;
  saleRequest?: {
    requestId: number;
    requestDate?: string;
    status?: string;
    member?: {
      memberId: number;
      firstName: string;
      lastName: string;
      email?: string;
      phoneNumber?: string;
    };
    appointment?: {
      appointmentId: number;
      date?: string;
      startTime?: string;
      endTime?: string;
      location?: string;
      status?: string;
    };
  };
}

interface NotificationContextType {
  notifications: NotificationItem[];
  unreadCount: number;
  readIds: number[];
  markAsRead: (id: number) => void;
  markAllAsRead: () => void;
  deleteNotification: (id: number) => void;
  clearAll: () => void;
  popups: NotificationItem[];
  removePopup: (id: number) => void;
  refreshNotifications: () => Promise<void>;
  isLoading: boolean;
}

const NotificationContext = createContext<NotificationContextType>({
  notifications: [],
  unreadCount: 0,
  readIds: [],
  markAsRead: () => {},
  markAllAsRead: () => {},
  deleteNotification: () => {},
  clearAll: () => {},
  popups: [],
  removePopup: () => {},
  refreshNotifications: async () => {},
  isLoading: false,
});

export const NotificationProvider = ({ children }: { children: React.ReactNode }) => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [readIds, setReadIds] = useState<number[]>([]);
  const [deletedIds, setDeletedIds] = useState<number[]>([]);
  const [popups, setPopups] = useState<NotificationItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Storage keys based on current user session
  const getReadStorageKey = useCallback(() => {
    if (!user) return 'notifs_read_guest';
    return `notifs_read_${user.role}_${user.userId}`;
  }, [user]);

  const getShownStorageKey = useCallback(() => {
    if (!user) return 'notifs_shown_guest';
    return `notifs_shown_${user.role}_${user.userId}`;
  }, [user]);

  const getDeletedStorageKey = useCallback(() => {
    if (!user) return 'notifs_deleted_guest';
    return `notifs_deleted_${user.role}_${user.userId}`;
  }, [user]);

  // Load initial read and deleted state from localStorage when user changes
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!user) {
      setNotifications([]);
      setReadIds([]);
      setDeletedIds([]);
      setPopups([]);
      return;
    }

    try {
      const storedRead = localStorage.getItem(getReadStorageKey());
      if (storedRead) setReadIds(JSON.parse(storedRead));
      else setReadIds([]);

      const storedDeleted = localStorage.getItem(getDeletedStorageKey());
      if (storedDeleted) setDeletedIds(JSON.parse(storedDeleted));
      else setDeletedIds([]);
    } catch (e) {
      console.error('Error loading notification preferences', e);
    }
  }, [user, getReadStorageKey, getDeletedStorageKey]);

  // Fetch notifications from backend API
  const fetchNotifications = useCallback(async () => {
    if (!user) return;

    const isAdmin = user.role === 'ROLE_ADMIN' || (user.role as string) === 'ADMIN';
    const roleType = isAdmin ? 'admin' : 'member';

    try {
      let rawData: NotificationItem[] = [];
      try {
        const res = await api.get(`/notifications/${roleType}`);
        rawData = Array.isArray(res.data) ? res.data : [];
      } catch (e) {
        // API offline or fallback
      }

      // สร้างการแจ้งเตือนจากคำขอขายใน LocalStorage ด้วย เพื่อให้ทดสอบทันทีได้แม้ไม่ได้ต่อ DB
      const localRequests = getStoredSaleRequests();
      const localNotifs: NotificationItem[] = [];

      localRequests.forEach((req) => {
        // สำหรับ Admin: แจ้งเตือนเมื่อมีคำขอใหม่ หรือมีนัดหมาย
        if (isAdmin) {
          if (req.status === 'PENDING_EVALUATION') {
            localNotifs.push({
              notificationId: 900000 + req.requestId,
              message: `มีคำขอขายสินค้าใหม่ #${req.requestId} จาก ${req.memberName || 'สมาชิก'} รอการประเมินราคา`,
              type: 'admin',
              createdAt: `${req.requestDate}T10:00:00`,
              saleRequest: {
                requestId: req.requestId,
                requestDate: req.requestDate,
                status: req.status,
                member: {
                  memberId: req.memberId,
                  firstName: req.memberName,
                  lastName: '',
                  email: req.memberEmail,
                },
              },
            });
          } else if (req.status === 'APPOINTMENT_SCHEDULED' && req.appointment) {
            localNotifs.push({
              notificationId: 910000 + req.requestId,
              message: `สมาชิกลงวันและเวลานัดหมายเข้ารับสินค้าสำหรับคำขอ #${req.requestId} (วันที่ ${req.appointment.date})`,
              type: 'admin',
              createdAt: `${req.appointment.date}T10:00:00`,
              saleRequest: {
                requestId: req.requestId,
                requestDate: req.requestDate,
                status: req.status,
                member: {
                  memberId: req.memberId,
                  firstName: req.memberName,
                  lastName: '',
                  email: req.memberEmail,
                },
                appointment: req.appointment,
              },
            });
          }
        } else {
          // สำหรับ Member: แจ้งเตือนเมื่อสินค้าได้รับการประเมินราคาแล้ว
          const isMyRequest = !user.email || req.memberEmail === user.email || req.memberId === user.userId;
          if (isMyRequest && req.status === 'ESTIMATED') {
            const totalEst = req.items?.reduce(
              (sum, item) => sum + (item.estimatePrice?.estimatedPrice || 0) * (item.quantity || 1),
              0
            ) || 0;
            localNotifs.push({
              notificationId: 920000 + req.requestId,
              message: `คำขอขายสินค้า #${req.requestId} ได้รับการประเมินราคาเรียบร้อยแล้ว (ราคารวมประเมิน: ฿${totalEst.toLocaleString('th-TH', { minimumFractionDigits: 2 })})`,
              type: 'member',
              createdAt: `${req.requestDate}T12:00:00`,
              saleRequest: {
                requestId: req.requestId,
                requestDate: req.requestDate,
                status: req.status,
                member: {
                  memberId: req.memberId,
                  firstName: req.memberName,
                  lastName: '',
                  email: req.memberEmail,
                },
              },
            });
          }
        }
      });

      // Filter API notifications for customer/member (match by memberId OR email)
      let filteredApiData = rawData;
      if (!isAdmin) {
        filteredApiData = rawData.filter(item => {
          if (item.saleRequest?.member?.memberId && user.userId) {
            if (item.saleRequest.member.memberId === user.userId) return true;
          }
          if (item.saleRequest?.member?.email && user.email) {
            if (item.saleRequest.member.email.toLowerCase() === user.email.toLowerCase()) return true;
          }
          // If no member attached, show to all members
          return !item.saleRequest?.member;
        });
      }

      // Merge API notifications and local notifications (avoid duplicate notificationId)
      const mergedMap = new Map<number, NotificationItem>();
      filteredApiData.forEach(item => mergedMap.set(item.notificationId, item));
      localNotifs.forEach(item => {
        if (!mergedMap.has(item.notificationId)) {
          mergedMap.set(item.notificationId, item);
        }
      });

      let allMerged = Array.from(mergedMap.values());

      // Filter out deleted notifications
      const currentDeletedStr = localStorage.getItem(getDeletedStorageKey()) || '[]';
      const currentDeleted: number[] = JSON.parse(currentDeletedStr);
      allMerged = allMerged.filter(item => !currentDeleted.includes(item.notificationId));

      setNotifications(allMerged);
    } catch (err) {
      console.warn('Could not fetch notifications', err);
    }
  }, [user, getDeletedStorageKey]);

  // Initial fetch and polling every 6 seconds
  useEffect(() => {
    if (!user) return;

    setIsLoading(true);
    fetchNotifications().finally(() => setIsLoading(false));

    const interval = setInterval(fetchNotifications, 6000);
    return () => clearInterval(interval);
  }, [user, fetchNotifications]);

  // Mark single notification as read
  const markAsRead = (id: number) => {
    setReadIds(prev => {
      if (prev.includes(id)) return prev;
      const updated = [...prev, id];
      if (typeof window !== 'undefined') {
        localStorage.setItem(getReadStorageKey(), JSON.stringify(updated));
      }
      return updated;
    });
  };

  // Mark all currently fetched notifications as read
  const markAllAsRead = () => {
    const allIds = notifications.map(n => n.notificationId);
    setReadIds(prev => {
      const merged = Array.from(new Set([...prev, ...allIds]));
      if (typeof window !== 'undefined') {
        localStorage.setItem(getReadStorageKey(), JSON.stringify(merged));
      }
      return merged;
    });
  };

  // Delete / hide a notification
  const deleteNotification = (id: number) => {
    setDeletedIds(prev => {
      const updated = [...prev, id];
      if (typeof window !== 'undefined') {
        localStorage.setItem(getDeletedStorageKey(), JSON.stringify(updated));
      }
      return updated;
    });
    setNotifications(prev => prev.filter(n => n.notificationId !== id));
    setPopups(prev => prev.filter(n => n.notificationId !== id));
  };

  // Clear all notifications
  const clearAll = () => {
    const allIds = notifications.map(n => n.notificationId);
    setDeletedIds(prev => {
      const merged = Array.from(new Set([...prev, ...allIds]));
      if (typeof window !== 'undefined') {
        localStorage.setItem(getDeletedStorageKey(), JSON.stringify(merged));
      }
      return merged;
    });
    setNotifications([]);
    setPopups([]);
  };

  // Remove popup from toast view
  const removePopup = (id: number) => {
    setPopups(prev => prev.filter(p => p.notificationId !== id));
  };

  // Calculate unread count
  const unreadCount = notifications.filter(n => !readIds.includes(n.notificationId)).length;

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        readIds,
        markAsRead,
        markAllAsRead,
        deleteNotification,
        clearAll,
        popups,
        removePopup,
        refreshNotifications: fetchNotifications,
        isLoading,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => useContext(NotificationContext);
