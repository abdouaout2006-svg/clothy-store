"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

type Order = {
  id: string;
  order_code: string;
  customer_name: string;
  phone: string;
  wilaya: string;
  commune: string;
  delivery_type: string;
  product_name: string;
  size: string;
  color: string;
  quantity: number;
  total_price: number;
  status: "pending" | "confirmed" | "shipped" | "cancelled";
};

type Product = {
  id: string;
  name: string;
  category: string;
  price: number;
  sizes: string[];
  images: string[];
  in_stock: boolean;
};

export default function AdminPage() {
  const [loggedIn, setLoggedIn] = useState(false);
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<string[]>(["تراك سوت", "هوديز", "أطقم"]);
  const [newCat, setNewCat] = useState("");
  const [uploading, setUploading] = useState(false);
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [category, setCategory] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [imageUrl, setImageUrl] = useState("");

  async function loadAll() {
    const res = await fetch("/api/orders", { cache: "no-store" });
    if (res.ok) {
      setErr("");
      setLoggedIn(true);
      setOrders(await res.json());
      const [pRes, cRes] = await Promise.all([
        fetch("/api/products", { cache: "no-store" }),
        fetch("/api/config", { cache: "no-store" })
      ]);
      if (pRes.ok) setProducts(await pRes.json());
      if (cRes.ok) {
        const cfg = await cRes.json();
        if (Array.isArray(cfg.categories)) {
          setCategories(cfg.categories);
          setCategory(prev => prev || cfg.categories[0] || "");
        }
      }
    } else {
      const d = await res.json().catch(() => ({}));
      if (res.status !== 401) setErr(d.error || "خطأ في الاتصال بقاعدة البيانات");
    }
  }

  useEffect(() => { loadAll(); }, []);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password })
    });
    if (res.ok) {
      await loadAll();
    } else {
      setErr("كلمة المرور غير صحيحة");
    }
  }

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    setLoggedIn(false);
    setPassword("");
  }

  async function saveCategories(nextCats: string[]) {
    setCategories(nextCats);
    await fetch("/api/config", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ categories: nextCats })
    });
  }

  async function uploadFile(file: File): Promise<string> {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const d = await res.json();
      return d.url || "";
    } finally {
      setUploading(false);
    }
  }

  async function updateStatus(id: string, status: string) {
    await fetch("/api/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status })
    });
    loadAll();
  }

  async function addProduct(e: React.FormEvent) {
    e.preventDefault();
    const cat = category.trim() || categories[0] || "عام";
    const imgs = [...images, ...(imageUrl.trim() ? [imageUrl.trim()] : [])];
    await fetch("/api/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name, category: cat, price: Number(price),
        description: "", sizes: ["S", "M", "L", "XL"], colors: ["أسود"],
        images: imgs
      })
    });
    setName(""); setPrice(""); setImages([]); setImageUrl("");
    loadAll();
  }

  async function toggleStock(p: Product) {
    await fetch("/api/products", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: p.id, in_stock: !p.in_stock })
    });
    loadAll();
  }

  async function toggleSize(p: Product, idx: number) {
    const next = [...p.sizes];
    const cur = next[idx];
    next[idx] = cur.startsWith("!") ? cur.slice(1) : `!${cur}`;
    await fetch("/api/products", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: p.id, sizes: next })
    });
    loadAll();
  }

  async function deleteProduct(id: string) {
    await fetch(`/api/products?id=${id}`, { method: "DELETE" });
    loadAll();
  }

  if (!loggedIn) {
    return (
      <div className="min-h-screen bg-[#0B0B0D] text-[#F4EFE6] flex items-center justify-center p-4">
        <form onSubmit={login} className="w-full max-w-sm bg-[#141311] border border-[#28231C] rounded-2xl p-6 space-y-4">
          <div className="flex flex-col items-center gap-2">
            <img src="/logo.webp" alt="C" className="w-10 h-10 object-contain" />
            <h1 className="font-bold text-sm tracking-wide">دخول لوحة الإدارة</h1>
          </div>
          <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="كلمة المرور"
            className="w-full rounded-xl bg-[#1B1916] border border-[#2D2820] px-3 py-2.5 text-xs text-[#F4EFE6]" />
          {err && <p className="text-red-400 text-xs text-center">{err}</p>}
          <button type="submit" className="w-full rounded-xl bg-[#C9A96E] text-[#0B0B0D] py-2.5 text-xs font-bold">دخول</button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0B0B0D] text-[#F4EFE6]">
      <div className="max-w-5xl mx-auto p-4 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#25211B] pb-3">
          <div className="flex items-center gap-2">
            <img src="/logo.webp" alt="C" className="w-7 h-7 object-contain" />
            <h1 className="text-base font-bold">لوحة إدارة CLOTHY STORE</h1>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <Link href="/" className="rounded-full border border-[#2E2922] px-3.5 py-1.5 bg-[#161513] font-semibold">← المتجر</Link>
            <button onClick={logout} className="rounded-full border border-red-800/60 text-red-400 px-3.5 py-1.5 bg-red-950/30 font-semibold">تسجيل الخروج</button>
          </div>
        </div>

        {/* الأقسام */}
        <div className="bg-[#141311] border border-[#26221C] rounded-2xl p-4 space-y-3">
          <h2 className="text-xs font-bold text-[#C9A96E]">الأقسام (بأي لغة)</h2>
          <div className="flex flex-wrap gap-2">
            {categories.map(c => (
              <span key={c} className="inline-flex items-center gap-1.5 bg-[#1D1B18] border border-[#2E2922] rounded-full px-3 py-1 text-xs">
                {c}
                <button type="button" onClick={() => saveCategories(categories.filter(x => x !== c))} className="text-red-400 font-bold">×</button>
              </span>
            ))}
          </div>
          <div className="flex gap-2">
            <input value={newCat} onChange={e => setNewCat(e.target.value)} placeholder="اكتب اسم القسم الجديد (مثال: Jackets)"
              className="flex-1 rounded-xl bg-[#1B1916] border border-[#2D2820] px-3 py-2 text-xs" />
            <button type="button" onClick={() => { if (newCat.trim() && !categories.includes(newCat.trim())) { saveCategories([...categories, newCat.trim()]); setNewCat(""); } }}
              className="rounded-xl bg-[#C9A96E] text-[#0B0B0D] px-4 py-2 text-xs font-bold">+ إضافة</button>
          </div>
        </div>

        {/* إضافة منتج */}
        <form onSubmit={addProduct} className="bg-[#141311] border border-[#26221C] rounded-2xl p-4 space-y-3">
          <h2 className="text-xs font-bold text-[#C9A96E]">إضافة منتج جديد (يمكنك رفع عدة صور)</h2>
          <div className="grid sm:grid-cols-3 gap-2">
            <input required value={name} onChange={e => setName(e.target.value)} placeholder="اسم المنتج" className="rounded-xl bg-[#1B1916] border border-[#2D2820] px-3 py-2 text-xs" />
            <input required type="number" value={price} onChange={e => setPrice(e.target.value)} placeholder="السعر (دج)" className="rounded-xl bg-[#1B1916] border border-[#2D2820] px-3 py-2 text-xs" />
            <select value={category} onChange={e => setCategory(e.target.value)} className="rounded-xl bg-[#1B1916] border border-[#2D2820] px-2 py-2 text-xs">
              {categories.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="rounded-xl border border-[#C9A96E]/50 bg-[#C9A96E]/10 text-[#C9A96E] px-3 py-2 text-xs font-bold cursor-pointer">
              {uploading ? "جاري الرفع..." : "📷 + إضافة صورة من الهاتف"}
              <input type="file" accept="image/*" multiple className="hidden" onChange={async e => {
                const files = Array.from(e.target.files || []);
                for (const f of files) {
                  const u = await uploadFile(f);
                  if (u) setImages(prev => [...prev, u]);
                }
              }} />
            </label>
            <input value={imageUrl} onChange={e => setImageUrl(e.target.value)} placeholder="أو رابط صورة URL" className="flex-1 rounded-xl bg-[#1B1916] border border-[#2D2820] px-3 py-2 text-xs min-w-[140px]" />
          </div>

          {images.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {images.map((im, i) => (
                <div key={i} className="relative w-14 h-16 rounded-xl overflow-hidden border border-[#2E2922]">
                  <img src={im} alt="" className="w-full h-full object-cover" />
                  <button type="button" onClick={() => setImages(images.filter((_, j) => j !== i))}
                    className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-red-600 text-white text-[10px] leading-none">×</button>
                </div>
              ))}
            </div>
          )}

          <button type="submit" disabled={uploading} className="w-full rounded-xl bg-[#C9A96E] text-[#0B0B0D] py-2.5 text-xs font-bold">+ إضافة منتج</button>
        </form>

        {/* المنتجات */}
        {products.length > 0 && (
          <div className="bg-[#141311] border border-[#26221C] rounded-2xl p-4 space-y-3">
            <h2 className="text-xs font-bold text-[#C9A96E]">المنتجات ({products.length}) — اضغط على المقاس لوضع خط أحمر /</h2>
            <div className="grid sm:grid-cols-2 gap-3">
              {products.map(p => (
                <div key={p.id} className="border border-[#26221C] bg-[#191714] rounded-xl p-3 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {p.images?.[0] && <img src={p.images[0]} alt="" className="w-11 h-14 rounded-lg object-cover bg-[#0B0B0D]" />}
                      <div className="truncate">
                        <div className="font-bold truncate">{p.name}</div>
                        <div className="text-[#9C9488]">{p.category} • {p.price.toLocaleString()} دج</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button onClick={() => toggleStock(p)}
                        className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${p.in_stock ? "bg-emerald-950/60 text-emerald-400 border border-emerald-700/50" : "bg-red-600 text-white"}`}>
                        {p.in_stock ? "متوفر" : "SOLD OUT"}
                      </button>
                      <button onClick={() => deleteProduct(p.id)} className="text-red-400 border border-red-900/50 rounded-full px-2.5 py-1 text-[10px]">حذف</button>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-1 border-t border-[#26221C]">
                    {(p.sizes || []).map((s, idx) => {
                      const sold = s.startsWith("!");
                      const lbl = sold ? s.slice(1) : s;
                      return (
                        <button key={idx} type="button" onClick={() => toggleSize(p, idx)}
                          className={`relative px-2.5 py-1 rounded-lg text-[11px] font-semibold border overflow-hidden ${
                            sold ? "border-red-700 bg-red-950/40 text-red-400" : "border-[#2E2922] bg-[#131210] text-[#F4EFE6]"
                          }`}>
                          {lbl}
                          {sold && <span className="pointer-events-none absolute inset-0 flex items-center justify-center"><span className="w-[120%] h-[2px] bg-red-500 rotate-[-28deg]" /></span>}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* الطلبات */}
        <div className="space-y-3">
          <h2 className="text-xs font-bold text-[#C9A96E]">الطلبات ({orders.length})</h2>
          {orders.map(o => (
            <div key={o.id} className={`rounded-2xl border p-4 flex flex-col sm:flex-row justify-between gap-3 ${
              o.status === "confirmed" ? "bg-emerald-950/30 border-emerald-700/50" :
              o.status === "cancelled" ? "bg-red-950/30 border-red-800/50" : "bg-amber-950/25 border-amber-700/40"
            }`}>
              <div className="text-xs space-y-1">
                <div className="font-bold">{o.order_code} — {o.customer_name} ({o.phone})</div>
                <div className="text-[#C7BEB2]">{o.wilaya} / {o.commune} ({o.delivery_type === "home" ? "للمنزل" : "للمكتب"})</div>
                <div className="text-[#C9A96E]">{o.product_name} | {o.size} | {o.total_price.toLocaleString()} دج</div>
              </div>
              <div className="flex items-center gap-2">
                {o.status !== "confirmed" && (
                  <button onClick={() => updateStatus(o.id, "confirmed")} className="rounded-full bg-emerald-600 text-white px-3.5 py-1.5 text-xs font-bold">مصادقة ✓</button>
                )}
                {o.status !== "cancelled" && (
                  <button onClick={() => updateStatus(o.id, "cancelled")} className="rounded-full border border-red-800/60 text-red-400 px-3.5 py-1.5 text-xs font-bold">إلغاء</button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
