'use client';

import { useEffect, useRef } from 'react';
import L from 'leaflet';

// Fix Leaflet's default marker icons in Next.js/Webpack
const defaultIcon = L.icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

// ขอบเขตจังหวัดลำพูน (Bounding Box)
const LAMPHUN_BOUNDS = L.latLngBounds(
  L.latLng(17.4500, 98.8800), // Southwest corner (จำกัดไม่ให้ล้นไป อ.หางดง / อ.สันป่าตอง จ.เชียงใหม่)
  L.latLng(18.7300, 99.2500)  // Northeast corner (ครอบคลุม อ.เมืองลำพูน, อ.บ้านธิ)
);

// พิกัดกลางจังหวัดลำพูน (ตัวเมืองลำพูน)
export const LAMPHUN_CENTER = { lat: 18.5744, lng: 99.0087 };

interface InteractiveMapProps {
  latitude: number;
  longitude: number;
  onLocationSelect: (lat: number, lng: number) => void;
}

export default function InteractiveMap({ latitude, longitude, onLocationSelect }: InteractiveMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);

  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        // จำกัดการเลื่อนแผนที่ให้อยู่ในจังหวัดลำพูนเท่านั้น
        maxBounds: LAMPHUN_BOUNDS,
        maxBoundsViscosity: 1.0, // 1.0 = เด้งกลับทันทีเมื่อลากออกนอกขอบ
        minZoom: 10,
      }).setView([latitude, longitude], 13);
      mapInstanceRef.current = map;

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19,
      }).addTo(map);

      const marker = L.marker([latitude, longitude], {
        icon: defaultIcon,
        draggable: true,
      }).addTo(map);
      markerRef.current = marker;

      // Event: Dragging marker — ตรวจสอบว่าอยู่ในลำพูนก่อน
      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        if (LAMPHUN_BOUNDS.contains(pos)) {
          onLocationSelect(pos.lat, pos.lng);
        } else {
          // แจ้งเตือนและดึงหมุดกลับมาไว้ที่ขอบเขตลำพูน
          const clamped = L.latLng(
            Math.max(LAMPHUN_BOUNDS.getSouth(), Math.min(LAMPHUN_BOUNDS.getNorth(), pos.lat)),
            Math.max(LAMPHUN_BOUNDS.getWest(), Math.min(LAMPHUN_BOUNDS.getEast(), pos.lng))
          );
          marker.setLatLng(clamped);
          onLocationSelect(clamped.lat, clamped.lng);

          L.popup()
            .setLatLng(clamped)
            .setContent(
              '<div style="font-size:12px;font-weight:600;color:#dc2626;padding:4px 2px;">⚠️ พิกัดอยู่นอกพื้นที่จังหวัดลำพูน!<br/><span style="font-size:11px;color:#64748b;font-weight:normal;">ระบบได้ปรับหมุดกลับมายังขอบเขตจังหวัดลำพูน</span></div>'
            )
            .openOn(map);
          setTimeout(() => map.closePopup(), 3500);
        }
      });

      // Event: Clicking on map — ตรวจสอบว่าอยู่ในลำพูนก่อนวางหมุด
      map.on('click', (e: L.LeafletMouseEvent) => {
        const { lat, lng } = e.latlng;
        if (LAMPHUN_BOUNDS.contains(L.latLng(lat, lng))) {
          marker.setLatLng([lat, lng]);
          onLocationSelect(lat, lng);
        } else {
          // แสดง popup แจ้งเตือน
          L.popup()
            .setLatLng(e.latlng)
            .setContent(
              '<div style="font-size:12px;font-weight:600;color:#dc2626;padding:4px 2px;">⚠️ จุดที่เลือกอยู่นอกพื้นที่จังหวัดลำพูน!<br/><span style="font-size:11px;color:#64748b;font-weight:normal;">กรุณาเลือกจุดนัดหมายภายในจังหวัดลำพูนเท่านั้น</span></div>'
            )
            .openOn(map);
          setTimeout(() => map.closePopup(), 3500);
        }
      });
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Sync marker and pan when latitude or longitude props change (e.g. from search/typing)
  useEffect(() => {
    if (mapInstanceRef.current && markerRef.current) {
      const currentPos = markerRef.current.getLatLng();
      const dist = Math.abs(currentPos.lat - latitude) + Math.abs(currentPos.lng - longitude);
      if (dist > 0.0001) {
        // ถ้าพิกัดที่รับมาอยู่ในลำพูน ให้ pan ไปที่นั่น
        const target = LAMPHUN_BOUNDS.contains(L.latLng(latitude, longitude))
          ? L.latLng(latitude, longitude)
          : L.latLng(LAMPHUN_CENTER.lat, LAMPHUN_CENTER.lng);

        markerRef.current.setLatLng(target);
        mapInstanceRef.current.setView(target, 13, { animate: true });
      }
    }
  }, [latitude, longitude]);

  return (
    <div
      ref={mapContainerRef}
      className="w-full h-full min-h-[300px] z-10"
      style={{ cursor: 'crosshair' }}
    />
  );
}
