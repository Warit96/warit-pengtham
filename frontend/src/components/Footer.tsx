export default function Footer() {
  return (
    <footer className="bg-slate-900 text-slate-400 py-10 mt-20 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <h3 className="text-white text-lg font-bold mb-3">ระบบรับซื้อของเก่า </h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              ศูนย์กลางบริการรับซื้อและบริหารจัดการสินค้ามือสองแบบครบวงจร มีมาตรฐานราคารับซื้อกลาง โปร่งใส ตรวจสอบได้
            </p>
          </div>
          <div>
            <h4 className="text-white text-sm font-semibold mb-3">หมวดหมู่เปิดรับซื้อ</h4>
            <ul className="space-y-2 text-sm">
              <li>• เฟอร์นิเจอร์ (โต๊ะ, เก้าอี้, เตียง, โซฟา)</li>
              <li>• เครื่องใช้ไฟฟ้า (ตู้เย็น, ทีวี, แอร์, เครื่องซักผ้า)</li>
              <li>• เบ็ดเตล็ด (อุปกรณ์ไอที, เครื่องมือ, นาฬิกา)</li>
            </ul>
          </div>
          <div>
            <h4 className="text-white text-sm font-semibold mb-3"></h4>
            <p className="text-sm text-slate-400"></p>
            <p className="text-sm text-slate-400"></p>
          </div>
        </div>
        <div className="mt-8 pt-6 border-t border-slate-800 text-center text-xs text-slate-500">
          
        </div>
      </div>
    </footer>
  );
}
