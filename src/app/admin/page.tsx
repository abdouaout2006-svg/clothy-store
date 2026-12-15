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
  images: string[];
};

export default function AdminPage() {
  const [loggedIn, setLoggedIn] = useState(false);
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<string[]>(["تراك سوت", "هوديز", "أطقم"]);
  const [newCat, setNewCat] = useState("");
  const [bgUrl, setBgUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [category, setCategory] = useState("");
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
        if (typeof cfg.bgUrl === "string") setBgUrl(cfg.bgUrl);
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

  async function saveConfig(nextCats: string[], nextBg: string) {
    setCategories(nextCats);
    setBgUrl(nextBg);
    await fetch("/api/config", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ categories: nextCats, bgUrl: nextBg })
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
    await fetch("/api/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name, category: cat, price: Number(price),
        description: "", sizes: ["S", "M", "L", "XL"], colors: ["أسود"],
        images: imageUrl ? [imageUrl] : []
      })
    });
    setName(""); setPrice(""); setImageUrl("");
    loadAll();
  }

  async function deleteProduct(id: string) {
    await fetch(`/api/products?id=${id}`, { method: "DELETE" });
    loadAll();
  }

  if (!loggedIn) {
    return (
      <form onSubmit={login} className="max-w-sm mx-auto mt-20 bg-white p-6 border space-y-3">
        <h1 className="font-bold text-center">دخول لوحة الإدارة</h1>
        <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="كلمة المرور" className="w-full border px-3 py-2 text-xs" />
        {err && <p className="text-red-600 text-xs text-center">{err}</p>}
        <button type="submit" className="w-full bg-black text-white py-2 text-xs font-bold">دخول</button>
      </form>
    );
  }

  return (
    <div className="max-w-5xl mx-auto p-4 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
        <h1 className="text-lg font-bold">لوحة إدارة CLOTHY STORE</h1>
        <div className="flex items-center gap-2 text-xs">
          <Link href="/" className="border px-3 py-1.5 bg-white font-semibold">← المتجر</Link>
          <button onClick={logout} className="border border-red-300 text-red-600 px-3 py-1.5 bg-white font-semibold">تسجيل الخروج</button>
        </div>
      </div>

      {/* الأقسام */}
      <div className="bg-white border p-4 space-y-3">
        <h2 className="text-xs font-bold">الأقسام (بأي لغة)</h2>
        <div className="flex flex-wrap gap-2">
          {categories.map(c => (
            <span key={c} className="inline-flex items-center gap-1.5 bg-neutral-100 px-2.5 py-1 text-xs">
              {c}
              <button type="button" onClick={() => saveConfig(categories.filter(x => x !== c), bgUrl)} className="text-red-600 font-bold">×</button>
            </span>
          ))}
        </div>
        <div className="flex gap-2">
          <input value={newCat} onChange={e => setNewCat(e.target.value)} placeholder="اكتب اسم القسم الجديد (مثال: Jackets)" className="flex-1 border px-3 py-2 text-xs" />
          <button type="button" onClick={() => { if (newCat.trim() && !categories.includes(newCat.trim())) { saveConfig([...categories, newCat.trim()], bgUrl); setNewCat(""); } }} className="bg-black text-white px-4 py-2 text-xs font-bold">+ إضافة</button>
        </div>
      </div>

      {/* خلفية الموقع */}
      <div className="bg-white border p-4 space-y-2">
        <h2 className="text-xs font-bold">خلفية الموقع الثابتة</h2>
        <div className="flex flex-wrap items-center gap-2">
          <label className="bg-black text-white px-3 py-2 text-xs font-bold cursor-pointer">
            {uploading ? "جاري الرفع..." : "رفع صورة خلفية من الهاتف"}
            <input type="file" accept="image/*" className="hidden" onChange={async e => {
              const f = e.target.files?.[0];
              if (f) { const u = await uploadFile(f); if (u) saveConfig(categories, u); }
            }} />
          </label>
          {bgUrl && (
            <button type="button" onClick={() => saveConfig(categories, "")} className="border border-red-300 text-red-600 px-3 py-2 text-xs">إزالة الخلفية</button>
          )}
        </div>
      </div>

      {/* إضافة منتج */}
      <form onSubmit={addProduct} className="bg-white border p-4 space-y-2">
        <h2 className="text-xs font-bold">إضافة منتج جديد</h2>
        <div className="grid sm:grid-cols-4 gap-2">
          <input required value={name} onChange={e => setName(e.target.value)} placeholder="اسم المنتج" className="border px-3 py-2 text-xs" />
          <input required type="number" value={price} onChange={e => setPrice(e.target.value)} placeholder="السعر (دج)" className="border px-3 py-2 text-xs" />
          <select value={category} onChange={e => setCategory(e.target.value)} className="border px-2 py-2 text-xs bg-white">
            {categories.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <div className="flex gap-1">
            <input value={imageUrl} onChange={e => setImageUrl(e.target.value)} placeholder="رابط الصورة أو ارفعها" className="flex-1 border px-2 py-2 text-xs min-w-0" />
            <label className="border px-2.5 py-2 text-xs bg-neutral-100 cursor-pointer whitespace-nowrap">
              📷
              <input type="file" accept="image/*" className="hidden" onChange={async e => {
                const f = e.target.files?.[0];
                if (f) { const u = await uploadFile(f); if (u) setImageUrl(u); }
              }} />
            </label>
          </div>
        </div>
        <button type="submit" disabled={uploading} className="w-full bg-black text-white py-2 text-xs font-bold">+ إضافة منتج</button>
      </form>

      {/* المنتجات */}
      {products.length > 0 && (
        <div className="bg-white border p-4 space-y-2">
          <h2 className="text-xs font-bold">المنتجات ({products.length})</h2>
          <div className="grid sm:grid-cols-2 gap-2">
            {products.map(p => (
              <div key={p.id} className="border p-2 flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  {p.images?.[0] && <img src={p.images[0]} alt="" className="w-10 h-12 object-cover bg-neutral-100" />}
                  <div className="truncate">
                    <div className="font-bold truncate">{p.name}</div>
                    <div className="text-neutral-500">{p.category} • {p.price.toLocaleString()} دج</div>
                  </div>
                </div>
                <button onClick={() => deleteProduct(p.id)} className="text-red-600 border border-red-200 px-2 py-1 text-[11px]">حذف</button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* الطلبات */}
      <div className="space-y-3">
        <h2 className="text-xs font-bold">الطلبات ({orders.length})</h2>
        {orders.map(o => (
          <div key={o.id} className={`border p-4 flex flex-col sm:flex-row justify-between gap-3 ${
            o.status === "confirmed" ? "bg-emerald-50 border-emerald-400" :
            o.status === "cancelled" ? "bg-red-50 border-red-200" : "bg-amber-50 border-amber-300"
          }`}>
            <div className="text-xs space-y-1">
              <div className="font-bold">{o.order_code} — {o.customer_name} ({o.phone})</div>
              <div>{o.wilaya} / {o.commune} ({o.delivery_type === "home" ? "للمنزل" : "للمكتب"})</div>
              <div>{o.product_name} | {o.size} | {o.total_price.toLocaleString()} دج</div>
            </div>
            <div className="flex items-center gap-2">
              {o.status !== "confirmed" && (
                <button onClick={() => updateStatus(o.id, "confirmed")} className="bg-emerald-600 text-white px-3 py-1.5 text-xs font-bold">مصادقة ✓</button>
              )}
              {o.status !== "cancelled" && (
                <button onClick={() => updateStatus(o.id, "cancelled")} className="bg-white border border-red-300 text-red-600 px-3 py-1.5 text-xs font-bold">إلغاء</button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
