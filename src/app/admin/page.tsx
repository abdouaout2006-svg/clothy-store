"use client";
import { useEffect, useState } from "react";

interface Product {
  id: string;
  name: string;
  category: string;
  price: number;
  description: string;
  sizes: string[];
  images: string[];
  in_stock: boolean;
}

interface Order {
  id: string;
  order_code: string;
  customer_name: string;
  phone: string;
  wilaya: string;
  commune: string;
  delivery_type: string;
  product_name: string;
  size: string;
  quantity: number;
  total_price: number;
  status: string;
  created_at: string;
}

interface SiteConfig {
  categories: string[];
  hero_image: string;
  hero_eyebrow: string;
  hero_title: string;
  hero_subtitle: string;
  hero_cta: string;
  marquee_text: string;
}

const DEFAULT_CFG: SiteConfig = {
  categories: ["تراك سوت", "هوديز", "أطقم"],
  hero_image: "",
  hero_eyebrow: "DROP 01 • WINTER COLLECTION",
  hero_title: "فخامة التفاصيل في كل قطعة",
  hero_subtitle: "تشكيلة حصرية بتصاميم عصرية وجودة عالية — التوصيل لـ 58 ولاية والدفع عند الاستلام",
  hero_cta: "تسوق التشكيلة",
  marquee_text: "توصيل لـ 58 ولاية  •  الدفع عند الاستلام  •  جودة مضمونة  •  CLOTHY STORE"
};

type Tab = "orders" | "products" | "storefront" | "settings";

export default function AdminPage() {
  const [authed, setAuthed] = useState(false);
  const [checking, setChecking] = useState(true);
  const [password, setPassword] = useState("");
  const [loginErr, setLoginErr] = useState("");
  const [tab, setTab] = useState<Tab>("orders");

  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [cfg, setCfg] = useState<SiteConfig>(DEFAULT_CFG);
  const [searchQ, setSearchQ] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);

  const [newCat, setNewCat] = useState("");
  const [uploadingHero, setUploadingHero] = useState(false);
  const [savingCfg, setSavingCfg] = useState(false);

  const [name, setName] = useState("");
  const [category, setCategory] = useState("تراك سوت");
  const [price, setPrice] = useState("");
  const [sizesStr, setSizesStr] = useState("S, M, L, XL");
  const [desc, setDesc] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [savingProd, setSavingProd] = useState(false);

  async function loadAll() {
    const [oRes, pRes, cRes] = await Promise.all([
      fetch("/api/orders"),
      fetch("/api/products"),
      fetch("/api/config")
    ]);
    if (oRes.status === 401) {
      setAuthed(false);
      setChecking(false);
      return;
    }
    setAuthed(true);
    setChecking(false);
    if (oRes.ok) setOrders(await oRes.json());
    if (pRes.ok) setProducts(await pRes.json());
    if (cRes.ok) {
      const c = await cRes.json();
      const merged = { ...DEFAULT_CFG, ...c };
      setCfg(merged);
      if (merged.categories.length) setCategory(merged.categories[0]);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    setLoginErr("");
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password })
    });
    if (res.ok) {
      setPassword("");
      loadAll();
    } else {
      const d = await res.json().catch(() => ({}));
      setLoginErr(d.error || "كلمة المرور غير صحيحة");
    }
  }

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    setAuthed(false);
  }

  async function handleFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files?.length) return;
    setUploading(true);
    const urls: string[] = [];
    for (const file of Array.from(files)) {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (res.ok && data.url) urls.push(data.url);
    }
    setImages((prev) => [...prev, ...urls]);
    setUploading(false);
    e.target.value = "";
  }

  async function handleHeroUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingHero(true);
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    const data = await res.json();
    if (res.ok && data.url) {
      const updated = { ...cfg, hero_image: data.url };
      setCfg(updated);
      await fetch("/api/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updated)
      });
    }
    setUploadingHero(false);
    e.target.value = "";
  }

  async function saveStorefrontConfig(nextCfg?: SiteConfig) {
    setSavingCfg(true);
    const payload = nextCfg || cfg;
    const res = await fetch("/api/config", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    if (res.ok) setCfg(await res.json());
    setSavingCfg(false);
  }

  async function addProduct(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !price || images.length === 0) return;
    setSavingProd(true);
    const sizes = sizesStr.split(",").map((s) => s.trim()).filter(Boolean);
    const res = await fetch("/api/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: name.trim(),
        category,
        price: Number(price),
        description: desc.trim(),
        sizes,
        colors: ["الافتراضي"],
        images
      })
    });
    if (res.ok) {
      setName("");
      setPrice("");
      setDesc("");
      setImages([]);
      setShowAddForm(false);
      loadAll();
    }
    setSavingProd(false);
  }

  async function toggleSoldOut(p: Product) {
    await fetch("/api/products", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: p.id, in_stock: !p.in_stock })
    });
    loadAll();
  }

  async function toggleSizeStock(p: Product, idx: number) {
    const updated = [...(p.sizes || [])];
    const cur = updated[idx];
    updated[idx] = cur.startsWith("!") ? cur.slice(1) : "!" + cur;
    await fetch("/api/products", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: p.id, sizes: updated })
    });
    loadAll();
  }

  async function deleteProduct(id: string) {
    if (!confirm("هل تريد حذف هذا المنتج نهائياً؟")) return;
    await fetch(`/api/products?id=${id}`, { method: "DELETE" });
    loadAll();
  }

  async function addCategory() {
    const val = newCat.trim();
    if (!val || cfg.categories.includes(val)) return;
    const updated = { ...cfg, categories: [...cfg.categories, val] };
    await saveStorefrontConfig(updated);
    setNewCat("");
  }

  async function removeCategory(c: string) {
    if (cfg.categories.length <= 1) return;
    const updated = { ...cfg, categories: cfg.categories.filter((x) => x !== c) };
    await saveStorefrontConfig(updated);
  }

  function waLink(phoneRaw: string, order: Order) {
    let digits = phoneRaw.replace(/\D/g, "");
    if (digits.startsWith("0")) digits = "213" + digits.slice(1);
    const msg = encodeURIComponent(
      `مرحباً ${order.customer_name}، معك فريق CLOTHY STORE لتأكيد طلبك #${order.order_code} (${order.product_name} - مقاس ${order.size}).`
    );
    return `https://wa.me/${digits}?text=${msg}`;
  }

  if (checking) {
    return (
      <div className="min-h-screen bg-[#0B0B0D] text-[#C9A96E] flex items-center justify-center text-sm">
        جاري التحقق...
      </div>
    );
  }

  if (!authed) {
    return (
      <div className="min-h-screen bg-[#0B0B0D] text-[#F4EFE6] flex items-center justify-center p-4">
        <form
          onSubmit={login}
          className="w-full max-w-sm bg-[#121216] border border-[#C9A96E]/25 rounded-3xl p-7 space-y-5 shadow-2xl"
        >
          <div className="text-center space-y-2">
            <img src="/logo.webp" alt="CLOTHY" className="w-12 h-12 mx-auto" />
            <h1 className="text-xl font-bold tracking-[0.18em] text-[#C9A96E] font-[family-name:var(--font-serif-lux)]">
              CLOTHY ADMIN
            </h1>
            <p className="text-xs text-[#F4EFE6]/55">لوحة إدارة المتجر</p>
          </div>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="كلمة مرور الإدارة"
            className="w-full rounded-xl bg-[#1A1A20] border border-white/10 px-4 py-3 text-sm text-[#F4EFE6] focus:border-[#C9A96E] outline-none"
          />
          {loginErr && <p className="text-xs text-red-400 text-center">{loginErr}</p>}
          <button
            type="submit"
            className="w-full py-3 rounded-full bg-[#C9A96E] text-[#0B0B0D] font-bold text-sm"
          >
            دخول
          </button>
        </form>
      </div>
    );
  }

  const totalSales = orders.reduce((acc, o) => acc + (Number(o.total_price) || 0), 0);
  const filteredProds = products.filter((p) =>
    p.name.toLowerCase().includes(searchQ.trim().toLowerCase())
  );

  return (
    <div className="min-h-screen bg-[#0B0B0D] text-[#F4EFE6] pb-16">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 backdrop-blur-xl bg-[#0B0B0D]/90 border-b border-[#C9A96E]/20">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <img src="/logo.webp" alt="CLOTHY" className="w-7 h-7 object-contain" />
            <span className="font-bold tracking-[0.16em] text-sm text-[#C9A96E] font-[family-name:var(--font-serif-lux)]">
              CLOTHY ADMIN
            </span>
          </div>
          <div className="flex items-center gap-2">
            <a
              href="/"
              className="px-3.5 py-1.5 rounded-full border border-white/15 text-xs text-[#F4EFE6]/80 hover:border-[#C9A96E]"
            >
              ← المتجر
            </a>
            <button
              onClick={logout}
              className="px-3.5 py-1.5 rounded-full bg-red-500/15 text-red-300 border border-red-500/30 text-xs"
            >
              خروج
            </button>
          </div>
        </div>

        {/* 4 Clean Tabs */}
        <div className="max-w-5xl mx-auto px-4 pb-3 flex gap-2 overflow-x-auto no-scrollbar">
          {[
            { id: "orders", label: `الطلبات (${orders.length})` },
            { id: "products", label: `المنتجات (${products.length})` },
            { id: "storefront", label: "الواجهة والأقسام" },
            { id: "settings", label: "التوصيل والدفع" }
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id as Tab)}
              className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition ${
                tab === t.id
                  ? "bg-[#C9A96E] text-[#0B0B0D]"
                  : "bg-[#141418] text-[#F4EFE6]/65 border border-white/10"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 pt-5 space-y-5">
        {/* TAB 1: ORDERS */}
        {tab === "orders" && (
          <section className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-[#121216] border border-[#C9A96E]/20 rounded-2xl p-4">
                <p className="text-[11px] text-[#F4EFE6]/55">إجمالي الطلبات</p>
                <p className="text-2xl font-bold text-[#F4EFE6] mt-1 font-[family-name:var(--font-sans-lux)]">
                  {orders.length}
                </p>
              </div>
              <div className="bg-[#121216] border border-[#C9A96E]/20 rounded-2xl p-4">
                <p className="text-[11px] text-[#F4EFE6]/55">قيمة المبيعات</p>
                <p className="text-xl sm:text-2xl font-bold text-[#C9A96E] mt-1 font-[family-name:var(--font-sans-lux)]">
                  {totalSales.toLocaleString()} <span className="text-xs">دج</span>
                </p>
              </div>
            </div>

            {orders.length === 0 ? (
              <p className="text-sm text-white/40 text-center py-12 bg-[#121216] rounded-3xl border border-white/5">
                لا توجد طلبات بعد
              </p>
            ) : (
              <div className="space-y-3">
                {orders.map((o) => (
                  <div
                    key={o.id}
                    className="bg-[#121216] border border-white/10 rounded-2xl p-4 space-y-2.5"
                  >
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-bold text-[#C9A96E] font-[family-name:var(--font-sans-lux)]">
                        #{o.order_code}
                      </span>
                      <span className="text-white/40">
                        {new Date(o.created_at).toLocaleDateString("ar-DZ")}
                      </span>
                    </div>
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <p className="text-sm font-bold text-[#F4EFE6]">{o.customer_name}</p>
                        <p className="text-xs text-white/60 mt-0.5">
                          {o.wilaya} — {o.commune} ({o.delivery_type === "home" ? "منزل" : "مكتب"})
                        </p>
                      </div>
                      <span className="text-sm font-bold text-[#C9A96E] whitespace-nowrap">
                        {Number(o.total_price).toLocaleString()} دج
                      </span>
                    </div>
                    <p className="text-xs text-[#F4EFE6]/80 bg-[#1A1A20] rounded-xl px-3 py-2">
                      {o.product_name} • مقاس <span className="text-[#C9A96E] font-bold">{o.size}</span> • كمية {o.quantity}
                    </p>
                    <div className="flex gap-2 pt-1">
                      <a
                        href={`tel:${o.phone}`}
                        className="flex-1 text-center py-2 rounded-xl bg-white/5 border border-white/10 text-xs font-medium"
                      >
                        اتصال ({o.phone})
                      </a>
                      <a
                        href={waLink(o.phone, o)}
                        target="_blank"
                        rel="noreferrer"
                        className="flex-1 text-center py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold"
                      >
                        واتساب تأكيد
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* TAB 2: PRODUCTS */}
        {tab === "products" && (
          <section className="space-y-4">
            <div className="flex gap-2">
              <input
                value={searchQ}
                onChange={(e) => setSearchQ(e.target.value)}
                placeholder="ابحث عن منتج..."
                className="flex-1 rounded-full bg-[#121216] border border-white/10 px-4 py-2.5 text-sm outline-none focus:border-[#C9A96E]"
              />
              <button
                onClick={() => setShowAddForm((s) => !s)}
                className="px-5 py-2.5 rounded-full bg-[#C9A96E] text-[#0B0B0D] text-xs font-bold whitespace-nowrap"
              >
                {showAddForm ? "إغلاق" : "+ منتج جديد"}
              </button>
            </div>

            {showAddForm && (
              <form
                onSubmit={addProduct}
                className="bg-[#121216] border border-[#C9A96E]/25 rounded-3xl p-5 space-y-3"
              >
                <h2 className="text-sm font-bold text-[#C9A96E]">إضافة منتج جديد</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="اسم المنتج"
                    className="rounded-xl bg-[#1A1A20] border border-white/10 px-3.5 py-2.5 text-sm outline-none focus:border-[#C9A96E]"
                  />
                  <input
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="السعر (دج)"
                    type="number"
                    className="rounded-xl bg-[#1A1A20] border border-white/10 px-3.5 py-2.5 text-sm outline-none focus:border-[#C9A96E]"
                  />
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="rounded-xl bg-[#1A1A20] border border-white/10 px-3.5 py-2.5 text-sm outline-none"
                  >
                    {cfg.categories.map((c) => (
                      <option key={c} value={c} className="bg-[#121216]">
                        {c}
                      </option>
                    ))}
                  </select>
                  <input
                    value={sizesStr}
                    onChange={(e) => setSizesStr(e.target.value)}
                    placeholder="المقاسات (S, M, L, XL)"
                    className="rounded-xl bg-[#1A1A20] border border-white/10 px-3.5 py-2.5 text-sm outline-none"
                  />
                </div>
                <textarea
                  value={desc}
                  onChange={(e) => setDesc(e.target.value)}
                  placeholder="وصف قصير (اختياري)"
                  rows={2}
                  className="w-full rounded-xl bg-[#1A1A20] border border-white/10 px-3.5 py-2.5 text-sm outline-none"
                />
                <div className="space-y-2">
                  <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#1A1A20] border border-[#C9A96E]/40 text-xs text-[#C9A96E] cursor-pointer">
                    <span>{uploading ? "جاري رفع الصور..." : "+ اختر صور المنتج من الهاتف"}</span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleFiles}
                      className="hidden"
                    />
                  </label>
                  {images.length > 0 && (
                    <div className="flex gap-2 overflow-x-auto pb-1">
                      {images.map((src, i) => (
                        <div key={i} className="relative w-16 h-16 rounded-xl overflow-hidden shrink-0 border border-white/15">
                          <img src={src} alt="" className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => setImages((prev) => prev.filter((_, j) => j !== i))}
                            className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-black/75 text-white text-[10px]"
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <button
                  type="submit"
                  disabled={savingProd || uploading}
                  className="w-full py-3 rounded-full bg-[#C9A96E] text-[#0B0B0D] font-bold text-sm"
                >
                  {savingProd ? "جاري الحفظ..." : "نشر المنتج في المتجر"}
                </button>
              </form>
            )}

            <div className="space-y-3">
              {filteredProds.map((p) => (
                <div
                  key={p.id}
                  className="bg-[#121216] border border-white/10 rounded-2xl p-4 space-y-3"
                >
                  <div className="flex gap-3 items-center">
                    {p.images?.[0] && (
                      <img src={p.images[0]} alt="" className="w-16 h-20 rounded-xl object-cover shrink-0" />
                    )}
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-sm truncate">{p.name}</h3>
                      <p className="text-xs text-[#C9A96E]">
                        {p.price.toLocaleString()} دج • {p.category}
                      </p>
                      <div className="flex flex-wrap gap-2 mt-2">
                        <button
                          onClick={() => toggleSoldOut(p)}
                          className={`px-3 py-1 rounded-full text-[11px] font-bold ${
                            p.in_stock
                              ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                              : "bg-red-600 text-white"
                          }`}
                        >
                          {p.in_stock ? "متوفر" : "SOLD OUT"}
                        </button>
                        <button
                          onClick={() => deleteProduct(p.id)}
                          className="px-3 py-1 rounded-full bg-red-500/10 text-red-400 border border-red-500/20 text-[11px]"
                        >
                          حذف
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Per-Size Red Slash Toggles */}
                  <div>
                    <p className="text-[11px] text-white/45 mb-1.5">
                      اضغط على المقاس لوضع خط أحمر (/) عند نفاده:
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {(p.sizes || []).map((raw, i) => {
                        const isOut = raw.startsWith("!");
                        const label = isOut ? raw.slice(1) : raw;
                        return (
                          <button
                            key={i}
                            onClick={() => toggleSizeStock(p, i)}
                            className={`relative overflow-hidden min-w-[40px] h-9 px-2.5 rounded-lg text-xs font-bold border ${
                              isOut
                                ? "bg-red-500/10 border-red-500/40 text-white/40"
                                : "bg-[#1A1A20] border-white/15 text-[#F4EFE6]"
                            }`}
                          >
                            {label}
                            {isOut && (
                              <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
                                <span className="w-[140%] h-[2px] bg-red-500 -rotate-45 block rounded-full" />
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* TAB 3: STOREFRONT HERO & CATEGORIES */}
        {tab === "storefront" && (
          <section className="space-y-5">
            <div className="bg-[#121216] border border-[#C9A96E]/20 rounded-3xl p-5 space-y-4">
              <h2 className="text-sm font-bold text-[#C9A96E]">واجهة البداية السينمائية (Hero Banner)</h2>

              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#1A1A20] border border-[#C9A96E]/40 text-xs text-[#C9A96E] cursor-pointer">
                  <span>{uploadingHero ? "جاري رفع الصورة..." : "رفع صورة البداية من الهاتف"}</span>
                  <input type="file" accept="image/*" onChange={handleHeroUpload} className="hidden" />
                </label>
                {cfg.hero_image && (
                  <button
                    type="button"
                    onClick={() => saveStorefrontConfig({ ...cfg, hero_image: "" })}
                    className="px-3.5 py-2 rounded-full bg-red-500/15 text-red-300 text-xs"
                  >
                    حذف الصورة (استخدام الخلفية الفخمة)
                  </button>
                )}
              </div>

              {cfg.hero_image && (
                <img
                  src={cfg.hero_image}
                  alt="Hero preview"
                  className="w-full h-44 object-cover rounded-2xl border border-white/10"
                />
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  value={cfg.hero_eyebrow}
                  onChange={(e) => setCfg({ ...cfg, hero_eyebrow: e.target.value })}
                  placeholder="الشعار الصغير (مثال: DROP 01)"
                  className="rounded-xl bg-[#1A1A20] border border-white/10 px-3.5 py-2.5 text-sm outline-none focus:border-[#C9A96E]"
                />
                <input
                  value={cfg.hero_cta}
                  onChange={(e) => setCfg({ ...cfg, hero_cta: e.target.value })}
                  placeholder="نص الزر (مثال: تسوق التشكيلة)"
                  className="rounded-xl bg-[#1A1A20] border border-white/10 px-3.5 py-2.5 text-sm outline-none focus:border-[#C9A96E]"
                />
              </div>

              <input
                value={cfg.hero_title}
                onChange={(e) => setCfg({ ...cfg, hero_title: e.target.value })}
                placeholder="العنوان الرئيسي"
                className="w-full rounded-xl bg-[#1A1A20] border border-white/10 px-3.5 py-2.5 text-sm outline-none focus:border-[#C9A96E]"
              />
              <textarea
                value={cfg.hero_subtitle}
                onChange={(e) => setCfg({ ...cfg, hero_subtitle: e.target.value })}
                placeholder="الوصف تحت العنوان"
                rows={2}
                className="w-full rounded-xl bg-[#1A1A20] border border-white/10 px-3.5 py-2.5 text-sm outline-none focus:border-[#C9A96E]"
              />
              <input
                value={cfg.marquee_text}
                onChange={(e) => setCfg({ ...cfg, marquee_text: e.target.value })}
                placeholder="نص الشريط المتحرك بالأعلى"
                className="w-full rounded-xl bg-[#1A1A20] border border-white/10 px-3.5 py-2.5 text-sm outline-none focus:border-[#C9A96E]"
              />

              <button
                type="button"
                onClick={() => saveStorefrontConfig()}
                disabled={savingCfg}
                className="w-full py-3 rounded-full bg-[#C9A96E] text-[#0B0B0D] font-bold text-sm"
              >
                {savingCfg ? "جاري الحفظ..." : "حفظ إعدادات الواجهة"}
              </button>
            </div>

            <div className="bg-[#121216] border border-[#C9A96E]/20 rounded-3xl p-5 space-y-3">
              <h2 className="text-sm font-bold text-[#C9A96E]">أقسام المتجر (بأي لغة)</h2>
              <div className="flex flex-wrap gap-2">
                {cfg.categories.map((c) => (
                  <span
                    key={c}
                    className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#1A1A20] border border-white/10 text-xs"
                  >
                    {c}
                    <button onClick={() => removeCategory(c)} className="text-red-400">
                      ✕
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  value={newCat}
                  onChange={(e) => setNewCat(e.target.value)}
                  placeholder="اسم القسم الجديد..."
                  className="flex-1 rounded-xl bg-[#1A1A20] border border-white/10 px-3.5 py-2.5 text-sm outline-none focus:border-[#C9A96E]"
                />
                <button
                  onClick={addCategory}
                  className="px-5 py-2.5 rounded-full bg-[#C9A96E] text-[#0B0B0D] text-xs font-bold"
                >
                  إضافة
                </button>
              </div>
            </div>
          </section>
        )}

        {/* TAB 4: DELIVERY & PAYMENT (READY FOR STAGE 2) */}
        {tab === "settings" && (
          <section className="bg-[#121216] border border-[#C9A96E]/20 rounded-3xl p-6 text-center space-y-2.5">
            <img src="/logo.webp" alt="" className="w-10 h-10 mx-auto opacity-80" />
            <h2 className="text-sm font-bold text-[#C9A96E]">إعدادات التوصيل والدفع الإلكتروني (المرحلة 2)</h2>
            <p className="text-xs text-[#F4EFE6]/60 max-w-md mx-auto leading-relaxed">
              هذا القسم مخصص لتحديد أسعار التوصيل لـ 58 ولاية (منزل / مكتب) ونسبة خصم الدفع الإلكتروني (BaridiMob / الذهبية) في المرحلة القادمة.
            </p>
          </section>
        )}
      </main>
    </div>
  );
}
