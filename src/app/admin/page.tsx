"use client";
import { useEffect, useState } from "react";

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

export default function AdminPage() {
  const [loggedIn, setLoggedIn] = useState(false);
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [orders, setOrders] = useState<Order[]>([]);
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [category, setCategory] = useState("تراك سوت");
  const [imageUrl, setImageUrl] = useState("");

  async function loadOrders() {
    const res = await fetch("/api/orders");
    if (res.ok) {
      setErr("");
      setLoggedIn(true);
      setOrders(await res.json());
    } else {
      const d = await res.json().catch(() => ({}));
      if (res.status !== 401) setErr(d.error || "خطأ في الاتصال بقاعدة البيانات");
    }
  }

  useEffect(() => { loadOrders(); }, []);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password })
    });
    if (res.ok) {
      await loadOrders();
    } else {
      setErr("كلمة المرور غير صحيحة");
    }
  }

  async function updateStatus(id: string, status: string) {
    await fetch("/api/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status })
    });
    loadOrders();
  }

  async function addProduct(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name, category, price: Number(price),
        description: "", sizes: ["S", "M", "L", "XL"], colors: ["أسود"],
        images: imageUrl ? [imageUrl] : []
      })
    });
    setName(""); setPrice(""); setImageUrl("");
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
      <h1 className="text-xl font-bold">لوحة إدارة CLOTHY STORE</h1>

      <form onSubmit={addProduct} className="bg-white border p-4 grid sm:grid-cols-4 gap-2">
        <input required value={name} onChange={e => setName(e.target.value)} placeholder="اسم المنتج" className="border px-3 py-2 text-xs" />
        <input required type="number" value={price} onChange={e => setPrice(e.target.value)} placeholder="السعر (دج)" className="border px-3 py-2 text-xs" />
        <select value={category} onChange={e => setCategory(e.target.value)} className="border px-2 py-2 text-xs bg-white">
          <option value="تراك سوت">تراك سوت</option>
          <option value="هوديز">هوديز</option>
          <option value="أطقم">أطقم</option>
        </select>
        <input value={imageUrl} onChange={e => setImageUrl(e.target.value)} placeholder="رابط الصورة (URL)" className="border px-3 py-2 text-xs" />
        <button type="submit" className="sm:col-span-4 bg-black text-white py-2 text-xs font-bold">+ إضافة منتج</button>
      </form>

      <div className="space-y-3">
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
