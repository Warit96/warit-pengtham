'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useNotifications, NotificationItem } from '@/context/NotificationContext';
import {
  Bell,
  CheckCheck,
  PackagePlus,
  ShoppingBag,
  Calendar,
  AlertCircle,
  Sparkles,
  ChevronRight,
  Clock,
  RotateCw,
  Trash2,
  BellOff,
  X,
} from 'lucide-react';

export default function NotificationBell() {
  const { user } = useAuth();
  const router = useRouter();
  const {
    notifications,
    unreadCount,
    readIds,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    clearAll,
    refreshNotifications,
    isLoading,
  } = useNotifications();

  const [isOpen, setIsOpen] = useState(false);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click or ESC key
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  if (!user) return null;

  const isAdmin = user.role === 'ROLE_ADMIN' || (user.role as string) === 'ADMIN';

  // Filter items based on active tab
  const displayedNotifications = notifications.filter(item => {
    if (filter === 'unread') {
      return !readIds.includes(item.notificationId);
    }
    return true;
  });

  const handleManualRefresh = async () => {
    setIsRefreshing(true);
    await refreshNotifications();
    setTimeout(() => setIsRefreshing(false), 500);
  };

  const handleNotificationClick = (item: NotificationItem) => {
    // Mark as read
    markAsRead(item.notificationId);
    setIsOpen(false);

    // Smart navigation based on role and notification content
    if (isAdmin) {
      if (item.message.includes('นัดหมาย') || item.message.includes('เข้ารับ')) {
        router.push('/admin/pickups');
      } else {
        router.push('/admin/requests');
      }
    } else {
      router.push('/member/requests');
    }
  };

  // Helper to format relative or exact time in Thai
  const formatTimeAgo = (dateStr?: string) => {
    if (!dateStr) return 'เมื่อสักครู่';
    try {
      const date = new Date(dateStr);
      if (isNaN(date.getTime())) return dateStr;

      const now = new Date();
      const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

      if (diffInSeconds < 60) return 'เมื่อสักครู่';
      if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} นาทีที่แล้ว`;
      if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} ชั่วโมงที่แล้ว`;
      if (diffInSeconds < 172800) return 'เมื่อวานนี้';

      return date.toLocaleDateString('th-TH', {
        day: 'numeric',
        month: 'short',
        year: '2-digit',
      });
    } catch {
      return dateStr;
    }
  };

  // Helper to get stylized icon & badge color based on message content
  const getNotificationVisuals = (item: NotificationItem) => {
    const msg = item.message;
    if (msg.includes('ประเมินราคา') || msg.includes('ราคา')) {
      return {
        icon: <Sparkles className="w-4 h-4 text-emerald-600" />,
        bg: 'bg-emerald-100/80 border border-emerald-200',
        title: 'ประเมินราคาเรียบร้อยแล้ว',
        badgeColor: 'text-emerald-700 bg-emerald-50 border-emerald-200',
      };
    }
    if (msg.includes('นัดหมาย') || msg.includes('เข้ารับ')) {
      return {
        icon: <Calendar className="w-4 h-4 text-amber-600" />,
        bg: 'bg-amber-100/80 border border-amber-200',
        title: 'นัดหมายเข้ารับสินค้า',
        badgeColor: 'text-amber-700 bg-amber-50 border-amber-200',
      };
    }
    if (msg.includes('ยกเลิก')) {
      return {
        icon: <AlertCircle className="w-4 h-4 text-rose-600" />,
        bg: 'bg-rose-100/80 border border-rose-200',
        title: 'ยกเลิกรายการ',
        badgeColor: 'text-rose-700 bg-rose-50 border-rose-200',
      };
    }
    if (msg.includes('ลงขาย') || msg.includes('คำขอ')) {
      return {
        icon: <PackagePlus className="w-4 h-4 text-blue-600" />,
        bg: 'bg-blue-100/80 border border-blue-200',
        title: 'คำขอขายสินค้าใหม่',
        badgeColor: 'text-blue-700 bg-blue-50 border-blue-200',
      };
    }
    return {
      icon: <Bell className="w-4 h-4 text-indigo-600" />,
      bg: 'bg-indigo-100/80 border border-indigo-200',
      title: 'แจ้งเตือนจากระบบ',
      badgeColor: 'text-indigo-700 bg-indigo-50 border-indigo-200',
    };
  };

  return (
    <div className="relative inline-block" ref={dropdownRef}>
      {/* Bell Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`relative p-2 rounded-xl transition duration-200 flex items-center justify-center outline-none ${
          isOpen
            ? 'bg-blue-50 text-blue-600 ring-2 ring-blue-500/30'
            : 'text-slate-600 hover:text-blue-600 hover:bg-slate-100/80'
        }`}
        title="การแจ้งเตือน"
        aria-label="การแจ้งเตือน"
      >
        <Bell
          className={`w-5 h-5 transition-transform duration-200 ${
            unreadCount > 0 ? 'animate-bell-ring text-blue-600' : ''
          }`}
        />

        {/* Unread Badge Counter */}
        {unreadCount > 0 && (
          <>
            <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-red-500 rounded-full animate-ping opacity-75 pointer-events-none" />
            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-gradient-to-r from-red-500 to-rose-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center ring-2 ring-white shadow-sm pointer-events-none">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          </>
        )}
      </button>

      {/* Dropdown Panel */}
      {isOpen && (
        <div className="absolute right-[-70px] sm:right-0 mt-3 w-[330px] sm:w-[390px] bg-white rounded-2xl shadow-2xl border border-slate-200/90 ring-1 ring-slate-900/5 z-50 overflow-hidden divide-y divide-slate-100 animate-in fade-in zoom-in-95 duration-150">
          {/* Header */}
          <div className="p-4 bg-gradient-to-r from-slate-50 via-white to-blue-50/30 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <div className="p-1.5 bg-blue-600 text-white rounded-lg shadow-sm">
                <Bell className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <h3 className="font-bold text-slate-800 text-sm">การแจ้งเตือน</h3>
                  {unreadCount > 0 ? (
                    <span className="text-[11px] font-bold px-2 py-0.5 bg-red-100 text-red-600 rounded-full border border-red-200">
                      {unreadCount} ใหม่
                    </span>
                  ) : (
                    <span className="text-[11px] font-medium px-2 py-0.5 bg-slate-100 text-slate-500 rounded-full">
                      อ่านครบแล้ว
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {isAdmin ? 'สำหรับแอดมินระบบ' : 'สำหรับสมาชิกลงขาย'}
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-1">
              <button
                type="button"
                onClick={handleManualRefresh}
                disabled={isRefreshing || isLoading}
                className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-slate-100 rounded-lg transition"
                title="รีเฟรชข้อมูล"
              >
                <RotateCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-blue-600' : ''}`} />
              </button>

              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllAsRead}
                  className="inline-flex items-center space-x-1 text-xs text-blue-600 hover:text-blue-700 hover:bg-blue-50 px-2 py-1 rounded-lg font-medium transition"
                  title="ทำเครื่องหมายว่าอ่านแล้วทั้งหมด"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">อ่านทั้งหมด</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition"
                title="ปิด"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Filter Tabs */}
          <div className="px-4 py-2 bg-slate-50/70 flex items-center justify-between text-xs border-b border-slate-100">
            <div className="flex space-x-1">
              <button
                type="button"
                onClick={() => setFilter('all')}
                className={`px-2.5 py-1 rounded-lg font-medium transition ${
                  filter === 'all'
                    ? 'bg-white text-blue-600 shadow-sm border border-slate-200/80'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                ทั้งหมด ({notifications.length})
              </button>
              <button
                type="button"
                onClick={() => setFilter('unread')}
                className={`px-2.5 py-1 rounded-lg font-medium transition ${
                  filter === 'unread'
                    ? 'bg-white text-blue-600 shadow-sm border border-slate-200/80'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                ยังไม่อ่าน ({unreadCount})
              </button>
            </div>

            {notifications.length > 0 && (
              <button
                type="button"
                onClick={clearAll}
                className="text-[11px] text-slate-400 hover:text-rose-600 transition flex items-center space-x-0.5"
                title="ล้างทั้งหมด"
              >
                <Trash2 className="w-3 h-3" />
                <span>ล้างทั้งหมด</span>
              </button>
            )}
          </div>

          {/* Notification List */}
          <div className="max-h-[380px] overflow-y-auto divide-y divide-slate-100 overscroll-contain">
            {displayedNotifications.length === 0 ? (
              <div className="py-12 px-6 text-center space-y-3">
                <div className="w-12 h-12 bg-slate-100 text-slate-400 rounded-2xl flex items-center justify-center mx-auto">
                  <BellOff className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-slate-700">ไม่มีการแจ้งเตือน</h4>
                  <p className="text-xs text-slate-500 mt-1 max-w-[240px] mx-auto leading-relaxed">
                    {filter === 'unread'
                      ? 'คุณได้อ่านการแจ้งเตือนทั้งหมดแล้ว'
                      : 'เมื่อมีอัปเดตคำขอขายหรือการนัดหมาย ระบบจะแจ้งเตือนคุณที่นี่'}
                  </p>
                </div>
              </div>
            ) : (
              displayedNotifications.map(item => {
                const isUnread = !readIds.includes(item.notificationId);
                const visual = getNotificationVisuals(item);

                return (
                  <div
                    key={item.notificationId}
                    onClick={() => handleNotificationClick(item)}
                    className={`p-3.5 transition-colors duration-150 cursor-pointer flex items-start space-x-3 group relative ${
                      isUnread
                        ? 'bg-blue-50/40 hover:bg-blue-50/80 border-l-4 border-l-blue-600'
                        : 'bg-white hover:bg-slate-50/90 border-l-4 border-l-transparent'
                    }`}
                  >
                    {/* Visual Icon Badge */}
                    <div className={`p-2 rounded-xl shrink-0 ${visual.bg}`}>
                      {visual.icon}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0 pr-4">
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <span className="text-[11px] font-bold text-slate-800 line-clamp-1">
                          {visual.title}
                        </span>
                        <span className="text-[10px] text-slate-400 shrink-0 flex items-center space-x-0.5">
                          <Clock className="w-2.5 h-2.5" />
                          <span>{formatTimeAgo(item.createdAt)}</span>
                        </span>
                      </div>

                      <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed font-normal">
                        {item.message}
                      </p>

                      <div className="mt-2 flex items-center space-x-2">
                        {item.saleRequest?.requestId && (
                          <span className="text-[10px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200">
                            คำขอ #{item.saleRequest.requestId}
                          </span>
                        )}
                        <span className="text-[11px] font-medium text-blue-600 group-hover:underline inline-flex items-center">
                          เปิดดู <ChevronRight className="w-3 h-3 ml-0.5" />
                        </span>
                      </div>
                    </div>

                    {/* Right side actions */}
                    <div className="flex flex-col items-end justify-between h-full space-y-2 shrink-0">
                      {isUnread && (
                        <span
                          className="w-2 h-2 rounded-full bg-blue-600 shrink-0"
                          title="ยังไม่ได้อ่าน"
                        />
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteNotification(item.notificationId);
                        }}
                        className="opacity-0 group-hover:opacity-100 p-1 text-slate-300 hover:text-rose-600 hover:bg-rose-50 rounded transition"
                        title="ลบการแจ้งเตือนนี้"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer */}
          <div className="p-3 bg-slate-50 flex items-center justify-between text-xs text-slate-600">
            <span className="text-[11px] text-slate-400">
              {displayedNotifications.length} รายการ
            </span>

            {isAdmin ? (
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  router.push('/admin/requests');
                }}
                className="font-medium text-blue-600 hover:text-blue-700 flex items-center space-x-1"
              >
                <span>ดูคำขอทั้งหมด</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  router.push('/member/requests');
                }}
                className="font-medium text-blue-600 hover:text-blue-700 flex items-center space-x-1"
              >
                <span>ดูรายการลงขายของฉัน</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
