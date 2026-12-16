"use client";
import { useEffect, useRef, useState } from "react";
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
  const touchX = useRef<number | null>(null);

  useEffect(() => {
    fetch("/api/products", { cache: "no-store" }).then(r => r.json()).then(d => {
      if (Array.isArray(d)) setProducts(d);
    }).catch(() => {});
    fetch("/api/config", { cache: "no-store" }).then(r => r.json()).then(c => {
      if (Array.isArray(c?.categories)) setCategories(c.categories);
    }).catch(() => {});
  }, []);

  const homeFee = 600;
  const deskFee = 400;
  const filtered = category === "الكل" ? products : products.filter(p => p.category === category);

  function openProduct(p: Product) {
    setSelected(p);
    setActiveImg(0);
    const firstAvail = (p.sizes || []).find(s => !s.startsWith("!")) || "";
    setSize(firstAvail);
    setColor(p.colors?.[0] || "أسود");
    setQty(1);
    setOrderDone(null);
  }

  function stepImg(dir: number) {
    if (!selected?.images?.length) return;
    setActiveImg(i => (i + dir + selected.images.length) % selected.images.length);
  }

  async function handleOrder(e: React.FormEvent) {
    e.preventDefault();
    if (!selected || !selected.in_stock || !size) return;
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
    <div className="min-h-screen flex flex-col bg-[#0B0B0D] text-[#F4EFE6]" style={{ backgroundImage: "radial-gradient(ellipse at top, #1B1712 0%, #0B0B0D 55%)" }}>
      <div className="bg-[#141210] border-b border-[#25211B] text-[#C9A96E] text-[11px] py-1.5 text-center tracking-[0.14em]">
        التوصيل متوفر لـ 58 ولاية • الدفع عند الاستلام
      </div>

      <header className="sticky top-0 z-30 bg-[#0B0B0D]/85 backdrop-blur-xl border-b border-[#24201A]">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-8 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <img src="/logo.webp" alt="C" className="w-8 h-8 object-contain drop-shadow-[0_2px_8px_rgba(201,169,110,0.28)]" />
              <span className="font-semibold text-sm sm:text-base tracking-[0.28em] uppercase text-[#F4EFE6]">CLOTHY STORE</span>
            </div>
          </div>
          <nav className="flex items-center gap-2 overflow-x-auto pb-0.5 no-scrollbar">
            {["الكل", ...categories].map(c => (
              <button key={c} onClick={() => setCategory(c)}
                className={`px-3.5 py-1.5 rounded-full text-xs whitespace-nowrap transition-all duration-300 ${
                  category === c
                    ? "bg-[#C9A96E] text-[#0B0B0D] font-bold shadow-[0_0_16px_rgba(201,169,110,0.25)]"
                    : "bg-[#161513] text-[#A2998D] border border-[#28241E] hover:text-[#F4EFE6] hover:border-[#3D362C]"
                }`}>
                {c}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="max-w-[1400px] mx-auto w-full px-3.5 sm:px-8 py-8 sm:py-12 flex-1">
        {filtered.length === 0 ? (
          <div className="text-center py-24 text-xs text-[#8E867B]">لا توجد منتجات حالياً.</div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-x-3 sm:gap-x-6 gap-y-8 sm:gap-y-12">
            {filtered.map(p => (
              <div key={p.id} onClick={() => openProduct(p)} className="cursor-pointer group">
                <div className="relative aspect-[3/4] rounded-[20px] bg-[#161513] border border-[#26221C] overflow-hidden mb-3 shadow-[0_12px_30px_rgba(0,0,0,0.4)]">
                  {p.images?.[0] && (
                    <img src={p.images[0]} alt={p.name}
                      className={`w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-700 ease-out ${!p.in_stock ? "opacity-55 grayscale-[30%]" : ""}`} />
                  )}
                  {!p.in_stock && (
                    <span className="absolute top-3 right-3 bg-red-600/95 text-white text-[10px] font-bold tracking-[0.16em] px-3 py-1 rounded-full uppercase shadow-lg">
                      SOLD OUT
                    </span>
                  )}
                  {p.images?.length > 1 && (
                    <span className="absolute bottom-2.5 left-2.5 bg-black/65 backdrop-blur-md text-[#F4EFE6] text-[10px] px-2.5 py-0.5 rounded-full border border-white/10">
                      1 / {p.images.length}
                    </span>
                  )}
                </div>
                <div className="px-1 flex justify-between items-baseline gap-2 text-xs sm:text-[13px]">
                  <span className="font-medium text-[#F4EFE6] truncate group-hover:text-[#C9A96E] transition-colors">{p.name}</span>
                  <span className="font-semibold text-[#C9A96E] whitespace-nowrap">{p.price.toLocaleString()} دج</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      <footer className="border-t border-[#221E18] py-8 text-center text-[11px] text-[#7D756B] bg-[#09090B]">
        <div className="flex items-center justify-center gap-2 mb-1.5">
          <img src="/logo.webp" alt="C" className="w-5 h-5 object-contain opacity-85" />
          <span className="font-semibold text-xs tracking-[0.28em] text-[#F4EFE6]">CLOTHY STORE</span>
        </div>
        التوصيل لجميع الولايات • الدفع عند الاستلام
      </footer>

      {selected && (
        <div onClick={() => setSelected(null)} className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-stretch sm:justify-start transition-opacity">
          <div onClick={e => e.stopPropagation()} className="w-full max-w-lg max-h-[92vh] sm:max-h-full bg-[#131210] border-t sm:border-r border-[#29241D] rounded-t-3xl sm:rounded-none sm:rounded-r-3xl shadow-2xl overflow-y-auto flex flex-col">
            <div className="sticky top-0 z-10 bg-[#131210]/95 backdrop-blur-md px-5 py-3.5 border-b border-[#25211B] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <img src="/logo.webp" alt="C" className="w-5 h-5 object-contain" />
                <span className="text-[10px] uppercase tracking-[0.26em] text-[#A2998D]">CLOTHY STORE</span>
              </div>
              <button onClick={() => setSelected(null)} className="w-8 h-8 rounded-full bg-[#1E1C18] hover:bg-[#2A2620] text-[#F4EFE6] text-xs transition-colors">✕</button>
            </div>

            {orderDone ? (
              <div className="text-center p-8 my-auto space-y-4">
                <div className="w-12 h-12 mx-auto rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 flex items-center justify-center text-xl font-bold">✓</div>
                <h3 className="text-lg font-bold text-[#F4EFE6]">تم تسجيل طلبك بنجاح ({orderDone})</h3>
                <p className="text-xs text-[#9C9488]">سنتصل بك قريباً لتأكيد الشحن.</p>
                <button onClick={() => setSelected(null)} className="w-full rounded-xl bg-[#C9A96E] text-[#0B0B0D] py-3 text-xs font-bold">متابعة التسوق</button>
              </div>
            ) : (
              <div>
                {/* Multi-image swipe gallery */}
                <div
                  className="relative aspect-[3/4] max-h-[420px] w-full bg-[#191714] overflow-hidden"
                  onTouchStart={e => { touchX.current = e.touches[0].clientX; }}
                  onTouchEnd={e => {
                    if (touchX.current === null) return;
                    const dx = e.changedTouches[0].clientX - touchX.current;
                    if (Math.abs(dx) > 40) stepImg(dx > 0 ? -1 : 1);
                    touchX.current = null;
                  }}
                >
                  {selected.images?.[activeImg] && (
                    <img src={selected.images[activeImg]} alt={selected.name} className="w-full h-full object-cover transition-all duration-500" />
                  )}
                  {!selected.in_stock && (
                    <span className="absolute top-3 right-3 bg-red-600 text-white text-[11px] font-bold tracking-[0.18em] px-3.5 py-1 rounded-full uppercase shadow-lg">
                      SOLD OUT
                    </span>
                  )}
                  {selected.images?.length > 1 && (
                    <>
                      <button type="button" onClick={() => stepImg(-1)} className="absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/60 backdrop-blur-md text-white text-sm flex items-center justify-center border border-white/15">‹</button>
                      <button type="button" onClick={() => stepImg(1)} className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/60 backdrop-blur-md text-white text-sm flex items-center justify-center border border-white/15">›</button>
                      <div className="absolute bottom-3 inset-x-0 flex justify-center gap-1.5">
                        {selected.images.map((_, i) => (
                          <button key={i} type="button" onClick={() => setActiveImg(i)}
                            className={`h-1.5 rounded-full transition-all ${activeImg === i ? "w-6 bg-[#C9A96E]" : "w-1.5 bg-white/40"}`} />
                        ))}
                      </div>
                    </>
                  )}
                </div>

                {selected.images?.length > 1 && (
                  <div className="flex gap-2 px-5 pt-3 overflow-x-auto">
                    {selected.images.map((im, i) => (
                      <button key={i} type="button" onClick={() => setActiveImg(i)}
                        className={`w-12 h-14 rounded-xl overflow-hidden border-2 flex-shrink-0 transition-all ${activeImg === i ? "border-[#C9A96E]" : "border-transparent opacity-60 hover:opacity-100"}`}>
                        <img src={im} alt="" className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                )}

                <div className="p-5 space-y-5">
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <p className="text-[11px] text-[#8E867B] mb-0.5">{selected.category}</p>
                      <h2 className="text-base font-bold text-[#F4EFE6]">{selected.name}</h2>
                    </div>
                    <span className="text-base font-bold text-[#C9A96E] whitespace-nowrap">{selected.price.toLocaleString()} دج</span>
                  </div>

                  {/* Sizes with red slash for sold-out */}
                  <div>
                    <label className="block text-[11px] text-[#9C9488] mb-2">المقاس</label>
                    <div className="flex flex-wrap gap-2">
                      {(selected.sizes || []).map(raw => {
                        const sold = raw.startsWith("!");
                        const label = sold ? raw.slice(1) : raw;
                        const active = !sold && size === label;
                        return (
                          <button key={raw} type="button" disabled={sold} onClick={() => setSize(label)}
                            className={`relative min-w-[44px] h-10 px-3 rounded-xl text-xs font-semibold border transition-all overflow-hidden ${
                              sold
                                ? "border-red-900/60 bg-red-950/25 text-red-400/70 cursor-not-allowed"
                                : active
                                  ? "bg-[#C9A96E] text-[#0B0B0D] border-[#C9A96E] shadow-md"
                                  : "bg-[#1A1815] text-[#F4EFE6] border-[#2C2822] hover:border-[#C9A96E]/60"
                            }`}>
                            {label}
                            {sold && (
                              <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
                                <span className="w-[120%] h-[2px] bg-red-500 rotate-[-28deg]" />
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {!selected.in_stock ? (
                    <div className="rounded-2xl bg-red-950/40 border border-red-800/60 p-4 text-center text-xs text-red-400 font-bold tracking-wide">
                      SOLD OUT — نفدت الكمية حالياً
                    </div>
                  ) : (
                    <form onSubmit={handleOrder} className="space-y-3 pt-2 border-t border-[#25211B]">
                      <div className="grid grid-cols-2 gap-2">
                        <input required value={customerName} onChange={e => setCustomerName(e.target.value)} placeholder="الاسم الكامل"
                          className="rounded-xl bg-[#1A1815] border border-[#2C2822] px-3 py-2.5 text-xs text-[#F4EFE6] placeholder-[#787066] focus:outline-none focus:border-[#C9A96E]" />
                        <input required type="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="رقم الهاتف"
                          className="rounded-xl bg-[#1A1815] border border-[#2C2822] px-3 py-2.5 text-xs text-[#F4EFE6] placeholder-[#787066] focus:outline-none focus:border-[#C9A96E]" />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <select required value={wilaya} onChange={e => setWilaya(e.target.value)}
                          className="rounded-xl bg-[#1A1815] border border-[#2C2822] px-3 py-2.5 text-xs text-[#F4EFE6] focus:outline-none focus:border-[#C9A96E]">
                          <option value="">اختر الولاية</option>
                          {WILAYAS.map(w => <option key={w} value={w}>{w}</option>)}
                        </select>
                        <input required value={commune} onChange={e => setCommune(e.target.value)} placeholder="البلدية / العنوان"
                          className="rounded-xl bg-[#1A1815] border border-[#2C2822] px-3 py-2.5 text-xs text-[#F4EFE6] placeholder-[#787066] focus:outline-none focus:border-[#C9A96E]" />
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <button type="button" onClick={() => setDeliveryType("home")}
                          className={`rounded-xl py-2.5 border transition-all ${deliveryType === "home" ? "bg-[#C9A96E]/15 border-[#C9A96E] text-[#C9A96E] font-bold" : "bg-[#1A1815] border-[#2C2822] text-[#9C9488]"}`}>
                          للمنزل ({homeFee} دج)
                        </button>
                        <button type="button" onClick={() => setDeliveryType("desk")}
                          className={`rounded-xl py-2.5 border transition-all ${deliveryType === "desk" ? "bg-[#C9A96E]/15 border-[#C9A96E] text-[#C9A96E] font-bold" : "bg-[#1A1815] border-[#2C2822] text-[#9C9488]"}`}>
                          للمكتب ({deskFee} دج)
                        </button>
                      </div>

                      <div className="flex items-center justify-between text-xs pt-1">
                        <span className="text-[#9C9488]">الكمية</span>
                        <div className="flex items-center gap-3 bg-[#1A1815] border border-[#2C2822] rounded-full px-3 py-1">
                          <button type="button" onClick={() => setQty(q => Math.max(1, q - 1))} className="text-sm font-bold">-</button>
                          <span className="font-bold">{qty}</span>
                          <button type="button" onClick={() => setQty(q => q + 1)} className="text-sm font-bold">+</button>
                        </div>
                      </div>

                      <button type="submit" disabled={submitting || !size}
                        className="w-full rounded-2xl bg-[#C9A96E] hover:bg-[#D4B67D] text-[#0B0B0D] py-3.5 text-xs font-bold tracking-wide transition-all shadow-[0_8px_24px_rgba(201,169,110,0.22)]">
                        {submitting ? "جاري إرسال الطلب..." : `تأكيد الطلب • ${(selected.price * qty + (deliveryType === "home" ? homeFee : deskFee)).toLocaleString()} دج`}
                      </button>
                    </form>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
