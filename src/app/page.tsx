"use client";
import { useEffect, useState } from "react";
import { WILAYAS } from "@/lib/wilayas";

type Product = {
  id: string;
  name: string;
  category: string;
  price: number;
  description: string;
  sizes: string[];
  colors: string[];
  images: string[];
  in_stock: boolean;
};

export default function StorePage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<string[]>(["تراك سوت", "هوديز", "أطقم"]);
  const [bgUrl, setBgUrl] = useState("");
  const [category, setCategory] = useState("الكل");
  const [selected, setSelected] = useState<Product | null>(null);
  const [activeImg, setActiveImg] = useState(0);
  const [size, setSize] = useState("M");
  const [color, setColor] = useState("");
  const [qty, setQty] = useState(1);
  const [deliveryType, setDeliveryType] = useState<"home" | "desk">("home");
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [wilaya, setWilaya] = useState("");
  const [commune, setCommune] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [orderDone, setOrderDone] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/products", { cache: "no-store" }).then(r => r.json()).then(d => {
      if (Array.isArray(d)) setProducts(d);
    }).catch(() => {});
    fetch("/api/config", { cache: "no-store" }).then(r => r.json()).then(c => {
      if (Array.isArray(c?.categories)) setCategories(c.categories);
      if (typeof c?.bgUrl === "string") setBgUrl(c.bgUrl);
    }).catch(() => {});
  }, []);

  const homeFee = 600;
  const deskFee = 400;
  const filtered = category === "الكل" ? products : products.filter(p => p.category === category);

  function openProduct(p: Product) {
    setSelected(p);
    setActiveImg(0);
    setSize(p.sizes[0] || "M");
    setColor(p.colors[0] || "أسود");
    setQty(1);
    setOrderDone(null);
  }

  async function handleOrder(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;
    setSubmitting(true);
    const shippingFee = deliveryType === "home" ? homeFee : deskFee;
    const totalPrice = selected.price * qty + shippingFee;
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName, phone, wilaya, commune, deliveryType,
          productId: selected.id, productName: selected.name,
          size, color, quantity: qty, shippingFee, totalPrice
        })
      });
      const data = await res.json();
      if (res.ok) {
        setOrderDone(data.order_code || "CS-OK");
        setCustomerName(""); setPhone(""); setWilaya(""); setCommune("");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className={`min-h-screen flex flex-col text-[#111111] relative ${bgUrl ? "bg-transparent" : "bg-white"}`}>
      {bgUrl && (
        <>
          <div className="fixed inset-0 -z-20 bg-cover bg-center bg-no-repeat" style={{ backgroundImage: `url(${bgUrl})` }} />
          <div className="fixed inset-0 -z-10 bg-black/25" />
        </>
      )}
      <div className="bg-[#111111] text-white text-[11px] py-1.5 text-center tracking-[0.12em]">
        التوصيل متوفر لـ 58 ولاية • الدفع عند الاستلام
      </div>

      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-neutral-200/70">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-8 h-14 sm:h-16 flex items-center justify-between gap-4">
          <span className="font-semibold text-sm sm:text-base tracking-[0.26em] uppercase">CLOTHY STORE</span>
          <nav className="flex items-center gap-4 sm:gap-7 text-xs overflow-x-auto">
            {["الكل", ...categories].map(c => (
              <button key={c} onClick={() => setCategory(c)}
                className={`pb-0.5 whitespace-nowrap transition-colors ${category === c ? "font-bold text-black border-b border-black" : "font-medium text-neutral-500 hover:text-black"}`}>
                {c}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="max-w-[1400px] mx-auto w-full px-3 sm:px-8 py-10 flex-1">
        {filtered.length === 0 ? (
          <div className={`text-center py-24 text-xs ${bgUrl ? "bg-white/85 backdrop-blur-sm max-w-sm mx-auto px-6 py-10 text-neutral-700" : "text-neutral-400"}`}>لا توجد منتجات حالياً.</div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-x-2.5 sm:gap-x-5 gap-y-8 sm:gap-y-12">
            {filtered.map(p => (
              <div key={p.id} onClick={() => openProduct(p)} className={`cursor-pointer group ${bgUrl ? "bg-white/92 backdrop-blur-sm p-2 shadow-sm" : ""}`}>
                <div className="relative aspect-[3/4] bg-[#f4f4f2] overflow-hidden mb-2.5">
                  {p.images?.[0] && <img src={p.images[0]} alt={p.name} className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-700 ease-out" />}
                  {!p.in_stock && <span className="absolute top-2.5 right-2.5 bg-black/80 text-white text-[10px] font-semibold px-2 py-0.5">نفد</span>}
                </div>
                <div className="flex justify-between gap-2 text-xs sm:text-[13px]">
                  <span className="font-medium truncate">{p.name}</span>
                  <span className="font-semibold whitespace-nowrap">{p.price.toLocaleString()} دج</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      <footer className={`border-t border-neutral-200/70 py-8 text-center text-[11px] ${bgUrl ? "bg-white/90 backdrop-blur-md text-neutral-600" : "text-neutral-400"}`}>
        <div className="font-semibold text-xs tracking-[0.26em] text-neutral-900 mb-1">CLOTHY STORE</div>
        التوصيل لجميع الولايات • الدفع عند الاستلام
      </footer>

      {selected && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px]">
          <div className="fixed inset-y-0 left-0 w-full max-w-lg bg-white shadow-2xl overflow-y-auto flex flex-col">
            <div className="sticky top-0 z-10 bg-white/95 px-5 py-3.5 border-b border-neutral-100 flex items-center justify-between">
              <span className="text-[10px] uppercase tracking-[0.26em] text-neutral-400">CLOTHY STORE</span>
              <button onClick={() => setSelected(null)} className="w-8 h-8 hover:bg-neutral-100 text-sm">✕</button>
            </div>
            {orderDone ? (
              <div className="text-center p-8 my-auto space-y-4">
                <div className="w-12 h-12 mx-auto rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-xl font-bold">✓</div>
                <h3 className="text-lg font-bold">تم تسجيل طلبك بنجاح ({orderDone})</h3>
                <p className="text-xs text-neutral-500">سنتصل بك قريباً لتأكيد الشحن.</p>
                <button onClick={() => setSelected(null)} className="w-full bg-[#111111] text-white py-3 text-xs font-bold">متابعة التسوق</button>
              </div>
            ) : (
              <div>
                <div className="bg-[#f4f4f2]">
                  <div className="aspect-[3/4] max-h-[420px] overflow-hidden">
                    {selected.images?.[activeImg] && <img src={selected.images[activeImg]} alt={selected.name} className="w-full h-full object-cover" />}
                  </div>
                </div>
                <form onSubmit={handleOrder} className="p-6 space-y-4">
                  <div className="flex justify-between items-start gap-2">
                    <h2 className="text-base font-bold">{selected.name}</h2>
                    <span className="font-bold whitespace-nowrap">{selected.price.toLocaleString()} دج</span>
                  </div>
                  <div className="grid grid-cols-5 gap-1.5">
                    {selected.sizes.map(s => (
                      <button type="button" key={s} onClick={() => setSize(s)}
                        className={`py-2 text-xs font-semibold border ${size === s ? "bg-black text-white border-black" : "border-neutral-300"}`}>
                        {s}
                      </button>
                    ))}
                  </div>
                  <input required value={customerName} onChange={e => setCustomerName(e.target.value)} placeholder="الاسم الكامل" className="w-full border border-neutral-300 px-3 py-2.5 text-xs" />
                  <input required value={phone} onChange={e => setPhone(e.target.value)} placeholder="رقم الهاتف" className="w-full border border-neutral-300 px-3 py-2.5 text-xs text-left" dir="ltr" />
                  <div className="grid grid-cols-2 gap-2">
                    <select required value={wilaya} onChange={e => setWilaya(e.target.value)} className="border border-neutral-300 px-2 py-2.5 text-xs bg-white">
                      <option value="">الولاية</option>
                      {WILAYAS.map(w => <option key={w} value={w}>{w}</option>)}
                    </select>
                    <input required value={commune} onChange={e => setCommune(e.target.value)} placeholder="البلدية" className="border border-neutral-300 px-3 py-2.5 text-xs" />
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <label className="border border-neutral-300 p-2.5 flex justify-between items-center cursor-pointer">
                      <span><input type="radio" checked={deliveryType === "home"} onChange={() => setDeliveryType("home")} /> للمنزل</span>
                      <span className="text-neutral-500">{homeFee} دج</span>
                    </label>
                    <label className="border border-neutral-300 p-2.5 flex justify-between items-center cursor-pointer">
                      <span><input type="radio" checked={deliveryType === "desk"} onChange={() => setDeliveryType("desk")} /> للمكتب</span>
                      <span className="text-neutral-500">{deskFee} دج</span>
                    </label>
                  </div>
                  <button disabled={submitting} type="submit" className="w-full bg-[#111111] text-white py-3.5 text-xs font-bold">
                    {submitting ? "جاري الإرسال..." : `تأكيد الطلب (${(selected.price * qty + (deliveryType === "home" ? homeFee : deskFee)).toLocaleString()} دج)`}
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
