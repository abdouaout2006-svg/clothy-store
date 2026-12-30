"use client";
import { useEffect, useState } from "react";
import { WILAYAS } from "@/lib/wilayas";
import { CURRENCIES, CurrencyCode } from "@/lib/i18n";
import Spin360Viewer, { isSpin360VideoUrl } from "@/components/Spin360Viewer";
import LookbookAdminPanel from "@/components/LookbookAdminPanel";
import type { LookbookItem } from "@/components/LookbookCarousel";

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
  product_id?: string | null;
  product_name: string;
  size: string;
  color?: string;
  quantity: number;
  shipping_fee?: number;
  total_price: number;
  status: string;
  created_at: string;
}

interface ParsedOrderMeta {
  pay?: "cod" | "epay";
  discPct?: number;
  discAmt?: number;
  promoCode?: string;
  promoDiscPct?: number;
  promoDiscAmt?: number;
  note?: string;
  receipt?: string;
  locationNote?: string;
  stockDeducted?: boolean;
  updatedAt?: string;
  items?: { id: string; name: string; size: string; qty: number; price: number }[];
}

interface VipSubscriber {
  email: string;
  lang: string;
  created_at: string;
}

interface PromoCodeItem {
  code: string;
  influencer: string;
  discount_pct: number;
  unlimited: boolean;
  max_uses: number | null;
  used_count: number;
  total_revenue: number;
  active: boolean;
  created_at: string;
}

interface WilayaRate {
  home: number;
  desk: number;
}

interface SiteConfig {
  categories: string[];
  free_shipping_threshold: number;
  shipping_rates: Record<string, WilayaRate>;
  epay_enabled: boolean;
  epay_discount_pct: number;
  epay_rip: string;
  currency_rates: Record<CurrencyCode, number>;
  custom_currency_prices: Record<string, Partial<Record<CurrencyCode, number>>>;
}

interface FinanceConfig {
  ads_spend: number;
  extra_expenses: number;
  product_costs: Record<string, number>;
  excluded_months?: string[];
  excluded_orders?: string[];
}

const ORDER_STATUSES: { key: string; label: string; badge: string }[] = [
  { key: "pending", label: "قيد الانتظار", badge: "bg-amber-500/15 text-amber-300 border-amber-500/30" },
  { key: "confirmed", label: "تم التأكيد", badge: "bg-sky-500/15 text-sky-300 border-sky-500/30" },
  { key: "shipped", label: "قيد الشحن", badge: "bg-purple-500/15 text-purple-300 border-purple-500/30" },
  { key: "delivered", label: "تم التوصيل", badge: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30" },
  { key: "cancelled", label: "ملغى", badge: "bg-red-500/15 text-red-300 border-red-500/30" }
];

function buildDefaultRates(): Record<string, WilayaRate> {
  const rates: Record<string, WilayaRate> = {};
  for (const w of WILAYAS) rates[w] = { home: 600, desk: 400 };
  return rates;
}

const DEFAULT_CFG: SiteConfig = {
  categories: ["تراك سوت", "هوديز", "أطقم"],
  free_shipping_threshold: 0,
  shipping_rates: buildDefaultRates(),
  epay_enabled: true,
  epay_discount_pct: 5,
  epay_rip: "",
  currency_rates: { DZD: 1, EUR: 0.0068, USD: 0.0074, GBP: 0.0058, SAR: 0.0278 },
  custom_currency_prices: {}
};

const DEFAULT_FINANCE: FinanceConfig = {
  ads_spend: 0,
  extra_expenses: 0,
  product_costs: {},
  excluded_months: [],
  excluded_orders: []
};

function parseOrderMeta(raw?: string): ParsedOrderMeta | null {
  if (!raw || !raw.startsWith("{")) return null;
  try {
    return JSON.parse(raw) as ParsedOrderMeta;
  } catch {
    return null;
  }
}

type Tab = "orders" | "products" | "promos" | "analytics" | "vip" | "storefront" | "settings" | "spin360" | "lookbook";

export default function AdminPage() {
  const [authed, setAuthed] = useState(false);
  const [checking, setChecking] = useState(true);
  const [password, setPassword] = useState("");
  const [loginErr, setLoginErr] = useState("");
  const [tab, setTab] = useState<Tab>("orders");

  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [vipList, setVipList] = useState<VipSubscriber[]>([]);
  const [promos, setPromos] = useState<PromoCodeItem[]>([]);
  const [locationDrafts, setLocationDrafts] = useState<Record<string, string>>({});
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);

  // Promo Code Creation Form State
  const [newPromoCode, setNewPromoCode] = useState("");
  const [newPromoInfluencer, setNewPromoInfluencer] = useState("");
  const [newPromoPct, setNewPromoPct] = useState("10");
  const [newPromoUnlimited, setNewPromoUnlimited] = useState(false);
  const [newPromoMaxUses, setNewPromoMaxUses] = useState("1000");
  const [savingPromo, setSavingPromo] = useState(false);

  // Per-size stock map: productId -> { sizeLabel: qty }
  const [productStock, setProductStock] = useState<Record<string, Record<string, number>>>({});
  const [savingStockId, setSavingStockId] = useState<string | null>(null);
  const [prodDrafts, setProdDrafts] = useState<Record<string, { name: string; price: string; category: string }>>({});
  const [savingProdId, setSavingProdId] = useState<string | null>(null);
  const [limitedMap, setLimitedMap] = useState<Record<string, { enabled: boolean; count: number }>>({});
  const [newLimitedEnabled, setNewLimitedEnabled] = useState(false);
  const [newLimitedCount, setNewLimitedCount] = useState("100");
  const [savingLimitedId, setSavingLimitedId] = useState<string | null>(null);
  const [spin360Map, setSpin360Map] = useState<Record<string, string[]>>({});
  const [uploading360Id, setUploading360Id] = useState<string | null>(null);
  const [lookbook, setLookbook] = useState<LookbookItem[]>([]);
  const [savingLookbook, setSavingLookbook] = useState(false);
  const [uploadingProdImgId, setUploadingProdImgId] = useState<string | null>(null);

  const [cfg, setCfg] = useState<SiteConfig>(DEFAULT_CFG);
  const [finance, setFinance] = useState<FinanceConfig>(DEFAULT_FINANCE);
  const [searchQ, setSearchQ] = useState("");
  const [wilayaQ, setWilayaQ] = useState("");
  const [bulkHome, setBulkHome] = useState("600");
  const [bulkDesk, setBulkDesk] = useState("400");
  const [showAddForm, setShowAddForm] = useState(false);

  const [newCat, setNewCat] = useState("");
  const [savingCfg, setSavingCfg] = useState(false);
  const [savingFin, setSavingFin] = useState(false);
  const [toast, setToast] = useState("");

  const [name, setName] = useState("");
  const [category, setCategory] = useState("تراك سوت");
  const [price, setPrice] = useState("");
  const [costPrice, setCostPrice] = useState("");
  const [sizesStr, setSizesStr] = useState("S, M, L, XL");
  const [desc, setDesc] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [savingProd, setSavingProd] = useState(false);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 2400);
  }

  async function loadAll() {
    const [oRes, pRes, cRes, fRes, vRes, sRes, prRes, limRes, spRes, lbRes] = await Promise.all([
      fetch("/api/orders"),
      fetch("/api/products"),
      fetch("/api/config"),
      fetch("/api/finance"),
      fetch("/api/vip"),
      fetch("/api/stock"),
      fetch("/api/promos"),
      fetch("/api/limited"),
      fetch("/api/spin360"),
      fetch("/api/lookbook")
    ]);
    if (oRes.status === 401) {
      setAuthed(false);
      setChecking(false);
      return;
    }
    setAuthed(true);
    setChecking(false);
    if (oRes.ok) {
      const list: Order[] = await oRes.json();
      setOrders(list);
      const drafts: Record<string, string> = {};
      for (const ord of list) {
        const m = parseOrderMeta(ord.color);
        drafts[ord.id] = m?.locationNote || "";
      }
      setLocationDrafts(drafts);
    }
    if (pRes.ok) {
      const pList: Product[] = await pRes.json();
      setProducts(pList);
      const nextDrafts: Record<string, { name: string; price: string; category: string }> = {};
      for (const item of pList) {
        nextDrafts[item.id] = {
          name: item.name,
          price: String(item.price),
          category: item.category
        };
      }
      setProdDrafts(nextDrafts);
    }
    if (cRes.ok) {
      const c = await cRes.json();
      const merged = { ...DEFAULT_CFG, ...c };
      setCfg(merged);
      if (merged.categories.length) setCategory(merged.categories[0]);
    }
    if (fRes.ok) {
      const f = await fRes.json();
      setFinance({ ...DEFAULT_FINANCE, ...f });
    }
    if (vRes.ok) {
      const v = await vRes.json();
      if (Array.isArray(v)) setVipList(v);
    }
    if (sRes.ok) {
      const s = await sRes.json();
      if (s?.product_stock) setProductStock(s.product_stock);
    }
    if (prRes.ok) {
      const pr = await prRes.json();
      if (Array.isArray(pr?.promos)) setPromos(pr.promos);
    }
    if (limRes.ok) {
      const lm = await limRes.json();
      if (lm && typeof lm === "object") setLimitedMap(lm);
    }
    if (spRes.ok) {
      const sp = await spRes.json();
      if (sp && typeof sp === "object") setSpin360Map(sp);
    }
    if (lbRes.ok) {
      const lb = await lbRes.json();
      if (Array.isArray(lb?.looks)) setLookbook(lb.looks);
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

  async function persistPromos(nextList: PromoCodeItem[], msg = "تم تحديث أكواد الخصم ✓") {
    setSavingPromo(true);
    try {
      const res = await fetch("/api/promos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ promos: nextList })
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data?.promos)) setPromos(data.promos);
        notify(msg);
      }
    } finally {
      setSavingPromo(false);
    }
  }

  async function handleCreatePromo(e: React.FormEvent) {
    e.preventDefault();
    const code = newPromoCode.trim().toUpperCase().replace(/\s+/g, "");
    if (!code) return;
    if (promos.some((p) => p.code === code)) {
      notify("هذا الكود موجود مسبقاً!");
      return;
    }
    const pct = Math.min(90, Math.max(1, Number(newPromoPct) || 10));
    const maxUses = newPromoUnlimited ? null : Math.max(1, Math.floor(Number(newPromoMaxUses) || 100));
    const item: PromoCodeItem = {
      code,
      influencer: newPromoInfluencer.trim(),
      discount_pct: pct,
      unlimited: newPromoUnlimited,
      max_uses: maxUses,
      used_count: 0,
      total_revenue: 0,
      active: true,
      created_at: new Date().toISOString()
    };
    await persistPromos([item, ...promos], `تم تفعيل الكود ${code} بنجاح ✓`);
    setNewPromoCode("");
    setNewPromoInfluencer("");
  }

  async function togglePromoActive(code: string) {
    const next = promos.map((p) => (p.code === code ? { ...p, active: !p.active } : p));
    await persistPromos(next);
  }

  async function deletePromo(code: string) {
    if (!confirm(`هل تريد حذف كود الخصم ${code} نهائياً؟`)) return;
    const next = promos.filter((p) => p.code !== code);
    await persistPromos(next, `تم حذف الكود ${code} ✓`);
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

  async function saveConfig(nextCfg?: SiteConfig) {
    setSavingCfg(true);
    const payload = nextCfg || cfg;
    const res = await fetch("/api/config", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    if (res.ok) {
      setCfg(await res.json());
      notify("تم حفظ الإعدادات ✓");
    }
    setSavingCfg(false);
  }

  async function saveFinance(nextFin?: FinanceConfig) {
    setSavingFin(true);
    const payload = nextFin || finance;
    const res = await fetch("/api/finance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    if (res.ok) {
      setFinance(await res.json());
      notify("تم حفظ بيانات الأرباح ✓");
    }
    setSavingFin(false);
  }

  async function saveProductStock(prod: Product) {
    setSavingStockId(prod.id);
    try {
      const res = await fetch("/api/stock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ product_stock: productStock })
      });
      if (res.ok) {
        const pStock = productStock[prod.id] || {};
        const updatedSizes = (prod.sizes || []).map((raw) => {
          const clean = raw.startsWith("!") ? raw.slice(1) : raw;
          if (typeof pStock[clean] === "number") {
            return pStock[clean] <= 0 ? `!${clean}` : clean;
          }
          return raw;
        });
        const allOut =
          updatedSizes.length > 0 && updatedSizes.every((s) => s.startsWith("!"));
        await fetch("/api/products", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: prod.id,
            sizes: updatedSizes,
            in_stock: allOut ? false : true
          })
        });
        notify("تم حفظ كميات المخزون ✓");
        loadAll();
      }
    } finally {
      setSavingStockId(null);
    }
  }

  async function updateOrderTracking(order: Order, nextStatus?: string) {
    setUpdatingOrderId(order.id);
    try {
      const res = await fetch("/api/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: order.id,
          status: nextStatus || order.status,
          locationNote: locationDrafts[order.id] ?? ""
        })
      });
      if (res.ok) {
        const updated: Order = await res.json();
        setOrders((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
        if (nextStatus === "confirmed") {
          notify("تم تأكيد الطلب وخصم المخزون تلقائياً ✓");
          loadAll();
        } else {
          notify("تم تحديث حالة ومكان الطلب ✓");
        }
      }
    } finally {
      setUpdatingOrderId(null);
    }
  }

  function exportOrdersCsv() {
    const targetOrders = orders.filter((o) => o.status !== "cancelled");
    if (targetOrders.length === 0) {
      notify("لا توجد طلبات للتصدير");
      return;
    }
    const headers = [
      "OrderCode",
      "Status",
      "CustomerName",
      "Phone",
      "Wilaya",
      "Commune",
      "DeliveryType",
      "Product",
      "Size",
      "Quantity",
      "PromoCode",
      "ShippingFee",
      "TotalPrice",
      "CreatedAt"
    ];
    const escapeCsv = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const rows = targetOrders.map((o) => {
      const meta = parseOrderMeta(o.color);
      return [
        o.order_code,
        o.status,
        o.customer_name,
        o.phone,
        o.wilaya,
        o.commune,
        o.delivery_type,
        o.product_name,
        o.size,
        o.quantity,
        meta?.promoCode || "",
        o.shipping_fee ?? 0,
        o.total_price,
        o.created_at
      ]
        .map(escapeCsv)
        .join(",");
    });
    const csvContent = "\uFEFF" + [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `clothy-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify("تم تحميل ملف الطلبات CSV ✓");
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
      const created = await res.json();
      if (costPrice && Number(costPrice) >= 0 && created?.id) {
        const nextFin = {
          ...finance,
          product_costs: { ...finance.product_costs, [created.id]: Number(costPrice) }
        };
        await saveFinance(nextFin);
      }
      if (newLimitedEnabled && created?.id) {
        await fetch("/api/limited", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            productId: created.id,
            enabled: true,
            count: Math.max(0, Math.floor(Number(newLimitedCount) || 0))
          })
        });
      }
      setName("");
      setPrice("");
      setCostPrice("");
      setDesc("");
      setImages([]);
      setNewLimitedEnabled(false);
      setNewLimitedCount("100");
      setShowAddForm(false);
      loadAll();
    }
    setSavingProd(false);
  }

  async function saveLimitedForProduct(productId: string, enabled: boolean, count: number) {
    setSavingLimitedId(productId);
    try {
      const res = await fetch("/api/limited", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId,
          enabled,
          count: Math.max(0, Math.floor(Number(count) || 0))
        })
      });
      if (res.ok) {
        const updated = await res.json();
        setLimitedMap(updated);
        notify(enabled ? "تم تفعيل شارة Limited Edition ✓" : "تم إخفاء شارة Limited Edition");
      }
    } finally {
      setSavingLimitedId(null);
    }
  }

  async function toggleSoldOut(p: Product) {
    const res = await fetch("/api/products", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: p.id, in_stock: !p.in_stock })
    });
    if (res.ok) {
      const updated = await res.json().catch(() => null);
      if (updated?.notified_count && updated.notified_count > 0) {
        notify(`تم إرجاع المنتج وإشعار ${updated.notified_count} زبون بالإيميل ✓`);
      }
    }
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

  async function saveProductDetails(p: Product) {
    const draft = prodDrafts[p.id];
    if (!draft) return;
    const nextPrice = Number(draft.price);
    if (!draft.name.trim() || !Number.isFinite(nextPrice) || nextPrice < 0) {
      notify("يرجى إدخال اسم وسعر صحيحين");
      return;
    }
    setSavingProdId(p.id);
    try {
      const res = await fetch("/api/products", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: p.id,
          name: draft.name.trim(),
          price: Math.round(nextPrice),
          category: draft.category
        })
      });
      if (res.ok) {
        const updated: Product = await res.json();
        setProducts((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
        setProdDrafts((prev) => ({
          ...prev,
          [updated.id]: {
            name: updated.name,
            price: String(updated.price),
            category: updated.category
          }
        }));
        notify("تم تعديل سعر وقسم المنتج بنجاح ✓");
      } else {
        notify("تعذر حفظ التعديلات");
      }
    } finally {
      setSavingProdId(null);
    }
  }

  async function saveLookbook(next: LookbookItem[], message?: string) {
    setSavingLookbook(true);
    try {
      const res = await fetch("/api/lookbook", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ looks: next })
      });
      if (!res.ok) throw new Error("Failed");
      const data = await res.json();
      if (Array.isArray(data?.looks)) setLookbook(data.looks);
      if (message) {
        setToast(message);
        setTimeout(() => setToast(""), 2600);
      }
    } catch {
      alert("تعذّر حفظ المانيكانات، حاول مجدداً.");
    } finally {
      setSavingLookbook(false);
    }
  }

  async function uploadSingleBlobToStorage(blob: Blob, filename: string): Promise<string> {
    const fd = new FormData();
    fd.append("file", blob, filename);
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    if (!res.ok) throw new Error("Upload failed");
    const data = await res.json();
    if (!data?.url) throw new Error("Missing uploaded URL");
    return data.url;
  }

  async function saveSpinFrames(productId: string, frames: string[], msg: string) {
    const res = await fetch("/api/spin360", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId, frames })
    });
    if (res.ok) {
      const updated = await res.json();
      setSpin360Map(updated);
      notify(msg);
    } else {
      notify("تعذر حفظ صور 360°");
    }
  }

  async function handleUpload360Video(productId: string, file: File) {
    if (file.size > 4.4 * 1024 * 1024) {
      notify("حجم الفيديو أكبر من 4.4 MB — يفضّل ضغطه أو قصّه لـ 4–6 ثواني");
      return;
    }
    setUploading360Id(productId);
    try {
      const ext = (file.name.split(".").pop() || "mp4").toLowerCase();
      const url = await uploadSingleBlobToStorage(file, `spin360-${productId}.${ext}`);
      await saveSpinFrames(productId, [url], "تم رفع فيديو 360° بنجاح ✓");
    } catch {
      notify("حدث خطأ أثناء رفع فيديو 360°");
    } finally {
      setUploading360Id(null);
    }
  }

  async function handleUpload360Grid(productId: string, file: File) {
    setUploading360Id(productId);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error("Read error"));
        reader.readAsDataURL(file);
      });
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error("Image load error"));
        el.src = dataUrl;
      });

      const cols = 4;
      const rows = 2;
      const cellW = img.naturalWidth / cols;
      const cellH = img.naturalHeight / rows;
      // Trim 2% inside each cell edge to cleanly eliminate white divider lines
      const padX = cellW * 0.02;
      const padY = cellH * 0.02;

      const uploadedUrls: string[] = [];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const canvas = document.createElement("canvas");
          const outW = 680;
          const outH = Math.round(outW * ((cellH - padY * 2) / (cellW - padX * 2)));
          canvas.width = outW;
          canvas.height = Math.max(400, outH);
          const ctx = canvas.getContext("2d");
          if (!ctx) throw new Error("Canvas unavailable");
          ctx.drawImage(
            img,
            c * cellW + padX,
            r * cellH + padY,
            cellW - padX * 2,
            cellH - padY * 2,
            0,
            0,
            canvas.width,
            canvas.height
          );
          const blob = await new Promise<Blob>((resolve, reject) => {
            canvas.toBlob(
              (b) => (b ? resolve(b) : reject(new Error("Blob conversion failed"))),
              "image/webp",
              0.86
            );
          });
          const idx = r * cols + c;
          const url = await uploadSingleBlobToStorage(blob, `spin360-${productId}-${idx}.webp`);
          uploadedUrls.push(url);
        }
      }

      await saveSpinFrames(productId, uploadedUrls, "تم قصّ الشبكة ورفع 8 زوايا 360° بنجاح ✓");
    } catch {
      notify("حدث خطأ أثناء قص أو رفع صورة 360°");
    } finally {
      setUploading360Id(null);
    }
  }

  async function handleUpload360Individual(productId: string, files: FileList | null) {
    if (!files || files.length === 0) return;
    setUploading360Id(productId);
    try {
      const sorted = Array.from(files);
      const uploadedUrls: string[] = [];
      for (let i = 0; i < sorted.length; i++) {
        const url = await uploadSingleBlobToStorage(sorted[i], sorted[i].name || `angle-${i}.webp`);
        uploadedUrls.push(url);
      }
      await saveSpinFrames(productId, uploadedUrls, `تم رفع ${uploadedUrls.length} صورة 360° بنجاح ✓`);
    } catch {
      notify("حدث خطأ أثناء رفع صور 360°");
    } finally {
      setUploading360Id(null);
    }
  }

  function getOrderMonthKey(iso: string): string {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "unknown";
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    return `${y}-${m}`;
  }

  function formatMonthLabel(monthKey: string): string {
    if (monthKey === "unknown") return "غير محدد";
    const [y, m] = monthKey.split("-");
    const d = new Date(Number(y), Number(m) - 1, 1);
    return d.toLocaleDateString("ar-DZ", { month: "long", year: "numeric" });
  }

  async function toggleExcludeMonth(monthKey: string) {
    const cur = finance.excluded_months || [];
    const nextMonths = cur.includes(monthKey)
      ? cur.filter((x) => x !== monthKey)
      : [...cur, monthKey];
    const nextFin: FinanceConfig = { ...finance, excluded_months: nextMonths };
    setFinance(nextFin);
    await saveFinance(nextFin);
  }

  async function toggleExcludeOrder(orderId: string) {
    const cur = finance.excluded_orders || [];
    const nextOrders = cur.includes(orderId)
      ? cur.filter((x) => x !== orderId)
      : [...cur, orderId];
    const nextFin: FinanceConfig = { ...finance, excluded_orders: nextOrders };
    setFinance(nextFin);
    await saveFinance(nextFin);
  }

  async function addImagesToProduct(p: Product, files: FileList | null) {
    if (!files || files.length === 0) return;
    setUploadingProdImgId(p.id);
    try {
      const addedUrls: string[] = [];
      for (const file of Array.from(files)) {
        const url = await uploadSingleBlobToStorage(file, file.name || `prod-${Date.now()}.jpg`);
        addedUrls.push(url);
      }
      const nextImages = [...(p.images || []), ...addedUrls];
      const res = await fetch("/api/products", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: p.id, images: nextImages })
      });
      if (res.ok) {
        const updated: Product = await res.json();
        setProducts((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
        notify(`تمت إضافة ${addedUrls.length} صورة للمنتج بنجاح ✓`);
      } else {
        notify("تعذر حفظ الصور الجديدة");
      }
    } catch {
      notify("حدث خطأ أثناء رفع الصور");
    } finally {
      setUploadingProdImgId(null);
    }
  }

  async function removeProductImage(p: Product, idx: number) {
    const nextImages = (p.images || []).filter((_, i) => i !== idx);
    setUploadingProdImgId(p.id);
    try {
      const res = await fetch("/api/products", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: p.id, images: nextImages })
      });
      if (res.ok) {
        const updated: Product = await res.json();
        setProducts((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
        notify("تم حذف الصورة ✓");
      }
    } finally {
      setUploadingProdImgId(null);
    }
  }

  async function setProductCoverImage(p: Product, idx: number) {
    if (idx === 0 || !p.images?.[idx]) return;
    const chosen = p.images[idx];
    const nextImages = [chosen, ...p.images.filter((_, i) => i !== idx)];
    setUploadingProdImgId(p.id);
    try {
      const res = await fetch("/api/products", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: p.id, images: nextImages })
      });
      if (res.ok) {
        const updated: Product = await res.json();
        setProducts((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
        notify("تم تعيينها كصورة عرض رئيسية ★");
      }
    } finally {
      setUploadingProdImgId(null);
    }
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
    await saveConfig(updated);
    setNewCat("");
  }

  async function removeCategory(c: string) {
    if (cfg.categories.length <= 1) return;
    const updated = { ...cfg, categories: cfg.categories.filter((x) => x !== c) };
    await saveConfig(updated);
  }

  function applyBulkRates() {
    const h = Math.max(0, Number(bulkHome) || 0);
    const d = Math.max(0, Number(bulkDesk) || 0);
    const nextRates: Record<string, WilayaRate> = {};
    for (const w of WILAYAS) nextRates[w] = { home: h, desk: d };
    setCfg({ ...cfg, shipping_rates: nextRates });
    notify("تم تطبيق السعر الموحد (اضغط حفظ لتثبيته)");
  }

  function waLink(phoneRaw: string, order: Order) {
    let digits = phoneRaw.replace(/\D/g, "");
    if (digits.startsWith("0")) digits = "213" + digits.slice(1);
    const stObj = ORDER_STATUSES.find((s) => s.key === order.status) || ORDER_STATUSES[0];
    const loc = (locationDrafts[order.id] || "").trim();
    const origin =
      typeof window !== "undefined" ? window.location.origin : "https://clothy-store-kappa.vercel.app";
    const trackUrl = `${origin}/track?code=${encodeURIComponent(order.order_code)}`;

    const lines = [
      `مرحباً ${order.customer_name}، معك فريق CLOTHY STORE 🖤`,
      `كود طلبك: *${order.order_code}*`,
      `حالة الطلب الآن: *${stObj.label}*`,
      loc ? `موقع الشحنة: ${loc}` : "",
      `تتبع طلبك مباشرة من هنا:`,
      trackUrl
    ].filter(Boolean);

    return `https://wa.me/${digits}?text=${encodeURIComponent(lines.join("\n"))}`;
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

  const excludedMonthsSet = new Set(finance.excluded_months || []);
  const excludedOrdersSet = new Set(finance.excluded_orders || []);
  const nonCancelledOrders = orders.filter((o) => o.status !== "cancelled");
  const activeOrders = nonCancelledOrders.filter(
    (o) => !excludedMonthsSet.has(getOrderMonthKey(o.created_at)) && !excludedOrdersSet.has(o.id)
  );
  const monthlyGroupsMap: Record<string, Order[]> = {};
  for (const o of nonCancelledOrders) {
    const mk = getOrderMonthKey(o.created_at);
    if (!monthlyGroupsMap[mk]) monthlyGroupsMap[mk] = [];
    monthlyGroupsMap[mk].push(o);
  }
  const monthlyKeys = Object.keys(monthlyGroupsMap).sort((a, b) => b.localeCompare(a));
  const totalSales = activeOrders.reduce((acc, o) => acc + (Number(o.total_price) || 0), 0);
  const totalShippingCollected = activeOrders.reduce((acc, o) => acc + (Number(o.shipping_fee) || 0), 0);

  const salesMap: Record<string, { name: string; qty: number; revenue: number }> = {};
  let totalGoodsCost = 0;

  for (const o of activeOrders) {
    const meta = parseOrderMeta(o.color);
    if (meta?.items && meta.items.length > 0) {
      for (const it of meta.items) {
        const key = it.name;
        if (!salesMap[key]) salesMap[key] = { name: key, qty: 0, revenue: 0 };
        salesMap[key].qty += it.qty || 1;
        salesMap[key].revenue += (it.price || 0) * (it.qty || 1);
        const unitCost = finance.product_costs[it.id] || 0;
        totalGoodsCost += unitCost * (it.qty || 1);
      }
    } else {
      const key = o.product_name;
      if (!salesMap[key]) salesMap[key] = { name: key, qty: 0, revenue: 0 };
      salesMap[key].qty += o.quantity || 1;
      salesMap[key].revenue += Number(o.total_price) || 0;
      if (o.product_id) {
        totalGoodsCost += (finance.product_costs[o.product_id] || 0) * (o.quantity || 1);
      }
    }
  }

  const topProducts = Object.values(salesMap).sort((a, b) => b.qty - a.qty).slice(0, 5);
  const netProfit = totalSales - totalShippingCollected - totalGoodsCost - (finance.ads_spend || 0) - (finance.extra_expenses || 0);

  const prodThumbById: Record<string, string> = {};
  for (const pr of products) {
    if (pr.images?.[0]) prodThumbById[pr.id] = pr.images[0];
  }

  const filteredProds = products.filter((p) =>
    p.name.toLowerCase().includes(searchQ.trim().toLowerCase())
  );
  const filteredWilayas = WILAYAS.filter((w) =>
    w.toLowerCase().includes(wilayaQ.trim().toLowerCase())
  );

  return (
    <div className="min-h-screen bg-[#0B0B0D] text-[#F4EFE6] pb-16">
      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-full bg-[#C9A96E] text-[#0B0B0D] text-xs font-bold shadow-2xl">
          {toast}
        </div>
      )}

      {/* Top Bar — Full Widescreen PC & Mobile */}
      <header className="sticky top-0 z-30 backdrop-blur-xl bg-[#0B0B0D]/90 border-b border-[#C9A96E]/20">
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <img src="/logo.webp" alt="CLOTHY" className="w-7 h-7 sm:w-8 sm:h-8 object-contain" />
            <span className="font-bold tracking-[0.16em] text-sm sm:text-base text-[#C9A96E] font-[family-name:var(--font-serif-lux)]">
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

        {/* 7 Clean Navigation Tabs */}
        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 pb-3 flex gap-2 overflow-x-auto no-scrollbar">
          {[
            { id: "orders", label: `الطلبات (${orders.length})` },
            { id: "products", label: `المنتجات (${products.length})` },
            { id: "promos", label: `أكواد الخصم (${promos.length})` },
            { id: "analytics", label: "الأرباح والتحليلات" },
            { id: "vip", label: `عملاء VIP (${vipList.length})` },
            { id: "storefront", label: "الأقسام" },
            { id: "settings", label: "التوصيل والدفع والعملات" },
            { id: "spin360", label: "360°" },
            { id: "lookbook", label: `المانيكانات (${lookbook.length})` }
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

      <main className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 pt-6 space-y-6">
        {/* TAB 1: ORDERS */}
        {tab === "orders" && (
          <section className="space-y-4">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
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
              <div className="bg-[#121216] border border-white/10 rounded-2xl p-4">
                <p className="text-[11px] text-[#F4EFE6]/55">الطلبات المؤكدة</p>
                <p className="text-2xl font-bold text-sky-300 mt-1 font-[family-name:var(--font-sans-lux)]">
                  {orders.filter((o) => o.status === "confirmed").length}
                </p>
              </div>
              <div className="bg-[#121216] border border-white/10 rounded-2xl p-4 flex items-center justify-center">
                <button
                  type="button"
                  onClick={exportOrdersCsv}
                  className="w-full h-full py-2.5 px-3 rounded-xl bg-[#C9A96E]/15 border border-[#C9A96E]/40 text-[#C9A96E] text-xs font-bold hover:bg-[#C9A96E]/25 transition"
                >
                  📥 تصدير الطلبات (CSV)
                </button>
              </div>
            </div>

            {orders.length === 0 ? (
              <p className="text-sm text-white/40 text-center py-12 bg-[#121216] rounded-3xl border border-white/5">
                لا توجد طلبات بعد
              </p>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {orders.map((o) => {
                  const meta = parseOrderMeta(o.color);
                  const stObj = ORDER_STATUSES.find((s) => s.key === o.status) || ORDER_STATUSES[0];
                  return (
                    <div
                      key={o.id}
                      className="bg-[#121216] border border-white/10 rounded-2xl p-4 sm:p-5 space-y-3 flex flex-col justify-between"
                    >
                      <div className="space-y-3">
                        <div className="flex flex-wrap justify-between items-center gap-2 text-xs">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-bold text-[#C9A96E] font-[family-name:var(--font-sans-lux)]">
                              #{o.order_code}
                            </span>
                            <span className={`px-2.5 py-0.5 rounded-full border text-[10px] font-bold ${stObj.badge}`}>
                              {stObj.label}
                            </span>
                            {meta?.pay === "epay" && (
                              <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold">
                                دفع إلكتروني {meta.discPct ? `(-${meta.discPct}%)` : ""}
                              </span>
                            )}
                            {meta?.promoCode && (
                              <span className="px-2 py-0.5 rounded-full bg-purple-500/15 text-purple-300 border border-purple-500/35 text-[10px] font-bold font-[family-name:var(--font-sans-lux)]">
                                🏷 {meta.promoCode} (-{meta.promoDiscPct}%)
                              </span>
                            )}
                          </div>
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

                        <div className="text-xs text-[#F4EFE6]/85 bg-[#1A1A20] rounded-xl p-2.5 space-y-2">
                          {meta?.items && meta.items.length > 0 ? (
                            meta.items.map((it, i) => {
                              const thumb = prodThumbById[it.id] || "";
                              return (
                                <div key={i} className="flex items-center gap-2.5">
                                  {thumb ? (
                                    <img
                                      src={thumb}
                                      alt={it.name}
                                      className="w-11 h-14 rounded-lg object-cover shrink-0 border border-white/10 bg-[#121216]"
                                    />
                                  ) : (
                                    <div className="w-11 h-14 rounded-lg shrink-0 border border-white/10 bg-[#121216] flex items-center justify-center text-[10px] text-white/30">
                                      —
                                    </div>
                                  )}
                                  <div className="min-w-0 flex-1">
                                    <p dir="auto" className="font-bold truncate text-[#F4EFE6]">
                                      {it.name}
                                    </p>
                                    <p className="text-[11px] text-white/60">
                                      مقاس <span className="text-[#C9A96E] font-bold">{it.size}</span> × {it.qty}
                                    </p>
                                  </div>
                                </div>
                              );
                            })
                          ) : (
                            <div className="flex items-center gap-2.5">
                              {o.product_id && prodThumbById[o.product_id] ? (
                                <img
                                  src={prodThumbById[o.product_id]}
                                  alt={o.product_name}
                                  className="w-11 h-14 rounded-lg object-cover shrink-0 border border-white/10 bg-[#121216]"
                                />
                              ) : null}
                              <div className="min-w-0 flex-1">
                                <p dir="auto" className="font-bold truncate text-[#F4EFE6]">
                                  {o.product_name}
                                </p>
                                <p className="text-[11px] text-white/60">
                                  مقاس <span className="text-[#C9A96E] font-bold">{o.size}</span> • كمية {o.quantity}
                                </p>
                              </div>
                            </div>
                          )}
                        </div>

                        {meta?.note && (
                          <p className="text-xs text-amber-200/90 bg-amber-500/10 border border-amber-500/20 rounded-xl px-3 py-2">
                            ملاحظة الزبون: {meta.note}
                          </p>
                        )}

                        {meta?.receipt && (
                          <a
                            href={meta.receipt}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-block text-xs text-emerald-300 underline"
                          >
                            عرض صورة وصل الدفع الإلكتروني ↗
                          </a>
                        )}
                      </div>

                      <div className="space-y-2.5 pt-2 border-t border-white/5">
                        <div className="flex items-center justify-between">
                          <p className="text-[11px] text-white/50">حالة الطلب:</p>
                          {meta?.stockDeducted && (
                            <span className="text-[10px] text-emerald-400">✓ تم خصم المخزون</span>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {ORDER_STATUSES.map((s) => (
                            <button
                              key={s.key}
                              type="button"
                              disabled={updatingOrderId === o.id}
                              onClick={() => updateOrderTracking(o, s.key)}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition ${
                                o.status === s.key
                                  ? "bg-[#C9A96E] text-[#0B0B0D] border-[#C9A96E]"
                                  : "bg-[#1A1A20] text-white/65 border-white/10 hover:border-[#C9A96E]/40"
                              }`}
                            >
                              {s.label}
                            </button>
                          ))}
                        </div>

                        <div className="flex gap-2 pt-1">
                          <input
                            value={locationDrafts[o.id] ?? ""}
                            onChange={(e) =>
                              setLocationDrafts((prev) => ({ ...prev, [o.id]: e.target.value }))
                            }
                            placeholder="اكتب مكان الشحنة الحالي للزبون..."
                            className="flex-1 rounded-xl bg-[#1A1A20] border border-white/10 px-3 py-2 text-xs text-[#F4EFE6] placeholder:text-white/35 focus:border-[#C9A96E] outline-none"
                          />
                          <button
                            type="button"
                            disabled={updatingOrderId === o.id}
                            onClick={() => updateOrderTracking(o)}
                            className="px-3.5 py-2 rounded-xl bg-[#C9A96E]/20 border border-[#C9A96E]/40 text-[#C9A96E] text-xs font-bold shrink-0"
                          >
                            {updatingOrderId === o.id ? "..." : "حفظ المكان"}
                          </button>
                        </div>

                        <div className="flex gap-2 pt-1">
                          <a
                            href={`tel:${o.phone}`}
                            className="flex-1 text-center py-2.5 rounded-xl bg-white/5 border border-white/10 text-xs font-medium"
                          >
                            اتصال ({o.phone})
                          </a>
                          <a
                            href={waLink(o.phone, o)}
                            target="_blank"
                            rel="noreferrer"
                            className="flex-1 text-center py-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold"
                          >
                            واتساب (الكود + رابط التتبع)
                          </a>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* TAB 2: PRODUCTS + AUTO STOCK + CUSTOM CURRENCY PRICES */}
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
                className="bg-[#121216] border border-[#C9A96E]/25 rounded-3xl p-5 sm:p-6 space-y-3"
              >
                <h2 className="text-sm font-bold text-[#C9A96E]">إضافة منتج جديد</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="اسم المنتج"
                    className="rounded-xl bg-[#1A1A20] border border-white/10 px-3.5 py-2.5 text-sm outline-none focus:border-[#C9A96E]"
                  />
                  <input
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="سعر البيع (دج)"
                    type="number"
                    className="rounded-xl bg-[#1A1A20] border border-white/10 px-3.5 py-2.5 text-sm outline-none focus:border-[#C9A96E]"
                  />
                  <input
                    value={costPrice}
                    onChange={(e) => setCostPrice(e.target.value)}
                    placeholder="سعر التكلفة / الجملة (سري)"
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
                </div>
                <input
                  value={sizesStr}
                  onChange={(e) => setSizesStr(e.target.value)}
                  placeholder="المقاسات (S, M, L, XL)"
                  className="w-full rounded-xl bg-[#1A1A20] border border-white/10 px-3.5 py-2.5 text-sm outline-none"
                />
                <div className="flex flex-wrap items-center gap-3 bg-[#1A1A20] border border-[#C9A96E]/25 rounded-xl px-3.5 py-2.5">
                  <button
                    type="button"
                    onClick={() => setNewLimitedEnabled((v) => !v)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition ${
                      newLimitedEnabled
                        ? "bg-[#C9A96E] text-[#0B0B0D] border-[#C9A96E]"
                        : "bg-red-500/15 text-red-300 border-red-500/35 line-through"
                    }`}
                  >
                    Limited Edition
                  </button>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-white/60">العدد المعروض:</span>
                    <input
                      type="number"
                      min={0}
                      value={newLimitedCount}
                      onChange={(e) => setNewLimitedCount(e.target.value)}
                      placeholder="100"
                      className="w-24 rounded-lg bg-[#121216] border border-white/10 px-2.5 py-1 text-xs text-[#C9A96E] font-bold outline-none focus:border-[#C9A96E]"
                    />
                  </div>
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

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {filteredProds.map((p) => {
                const pStock = productStock[p.id] || {};
                const customPrices = cfg.custom_currency_prices?.[p.id] || {};
                return (
                  <div
                    key={p.id}
                    className="bg-[#121216] border border-white/10 rounded-2xl p-4 sm:p-5 space-y-3"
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
                            {p.in_stock ? "متوفر (اضغط لجعله SOLD OUT)" : "SOLD OUT (اضغط لإعادته)"}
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

                    {/* Inline Product Gallery Manager (Add / Delete / Set Cover Image) */}
                    <div className="bg-[#1A1A20] border border-white/10 rounded-xl p-2.5 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-[#F4EFE6]/80">
                          صور المنتج ({p.images?.length || 0})
                        </span>
                        <label
                          className={`px-3 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition ${
                            uploadingProdImgId === p.id
                              ? "bg-[#C9A96E]/20 text-[#C9A96E] pointer-events-none"
                              : "bg-[#C9A96E] text-[#0B0B0D] hover:bg-[#d8ba82]"
                          }`}
                        >
                          {uploadingProdImgId === p.id ? "جاري الرفع..." : "+ إضافة صور"}
                          <input
                            type="file"
                            accept="image/*"
                            multiple
                            disabled={uploadingProdImgId === p.id}
                            onChange={(e) => {
                              addImagesToProduct(p, e.target.files);
                              e.target.value = "";
                            }}
                            className="hidden"
                          />
                        </label>
                      </div>
                      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-0.5">
                        {(p.images || []).map((imgSrc, imgI) => (
                          <div
                            key={`${p.id}-img-${imgI}`}
                            className={`relative w-14 h-16 rounded-lg overflow-hidden shrink-0 border ${
                              imgI === 0 ? "border-[#C9A96E]" : "border-white/15"
                            }`}
                          >
                            <img src={imgSrc} alt="" className="w-full h-full object-cover" />
                            <button
                              type="button"
                              disabled={uploadingProdImgId === p.id}
                              onClick={() => removeProductImage(p, imgI)}
                              title="حذف الصورة"
                              className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-black/80 text-white text-[9px] flex items-center justify-center hover:bg-red-600"
                            >
                              ✕
                            </button>
                            {imgI === 0 ? (
                              <span className="absolute bottom-0 inset-x-0 bg-[#C9A96E]/90 text-[#0B0B0D] text-[8px] font-extrabold text-center leading-tight py-0.5">
                                غلاف
                              </span>
                            ) : (
                              <button
                                type="button"
                                disabled={uploadingProdImgId === p.id}
                                onClick={() => setProductCoverImage(p, imgI)}
                                title="تعيين كغلاف"
                                className="absolute bottom-0 inset-x-0 bg-black/75 text-[#C9A96E] text-[8px] font-bold text-center leading-tight py-0.5 hover:bg-[#C9A96E] hover:text-[#0B0B0D]"
                              >
                                ★ غلاف
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Limited Edition 1-Tap Toggle + Quantity Badge */}
                    <div className="flex flex-wrap items-center justify-between gap-2 bg-[#1A1A20] border border-[#C9A96E]/25 rounded-xl px-3 py-2">
                      <button
                        type="button"
                        disabled={savingLimitedId === p.id}
                        onClick={() =>
                          saveLimitedForProduct(
                            p.id,
                            !limitedMap[p.id]?.enabled,
                            limitedMap[p.id]?.count ?? 100
                          )
                        }
                        className={`px-3 py-1 rounded-full text-[11px] font-bold border transition ${
                          limitedMap[p.id]?.enabled
                            ? "bg-[#C9A96E] text-[#0B0B0D] border-[#C9A96E]"
                            : "bg-red-500/15 text-red-300 border-red-500/35 line-through"
                        }`}
                      >
                        Limited Edition {limitedMap[p.id]?.enabled ? "ON" : "OFF"}
                      </button>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] text-white/55">العدد:</span>
                        <input
                          type="number"
                          min={0}
                          value={limitedMap[p.id]?.count ?? 100}
                          onChange={(e) => {
                            const nextCount = Math.max(0, Math.floor(Number(e.target.value) || 0));
                            setLimitedMap((prev) => ({
                              ...prev,
                              [p.id]: {
                                enabled: prev[p.id]?.enabled === true,
                                count: nextCount
                              }
                            }));
                          }}
                          className="w-16 rounded-lg bg-[#121216] border border-white/10 px-2 py-1 text-xs text-[#C9A96E] font-bold outline-none focus:border-[#C9A96E]"
                        />
                        <button
                          type="button"
                          disabled={savingLimitedId === p.id}
                          onClick={() =>
                            saveLimitedForProduct(
                              p.id,
                              limitedMap[p.id]?.enabled === true,
                              limitedMap[p.id]?.count ?? 100
                            )
                          }
                          className="px-2.5 py-1 rounded-lg bg-[#C9A96E]/20 text-[#C9A96E] text-[10px] font-bold"
                        >
                          {savingLimitedId === p.id ? "..." : "حفظ"}
                        </button>
                      </div>
                    </div>

                    {/* Inline Edit: Price, Section/Category & Name */}
                    <div className="bg-[#1A1A20] border border-[#C9A96E]/25 rounded-xl p-3 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-[#C9A96E]">تعديل السعر والقسم مباشرة:</span>
                        <button
                          type="button"
                          disabled={savingProdId === p.id}
                          onClick={() => saveProductDetails(p)}
                          className="px-3 py-1 rounded-lg bg-[#C9A96E] text-[#0B0B0D] text-[11px] font-bold disabled:opacity-50"
                        >
                          {savingProdId === p.id ? "..." : "حفظ التعديل"}
                        </button>
                      </div>
                      <input
                        type="text"
                        value={prodDrafts[p.id]?.name ?? p.name}
                        onChange={(e) =>
                          setProdDrafts((prev) => ({
                            ...prev,
                            [p.id]: {
                              name: e.target.value,
                              price: prev[p.id]?.price ?? String(p.price),
                              category: prev[p.id]?.category ?? p.category
                            }
                          }))
                        }
                        placeholder="اسم المنتج"
                        className="w-full rounded-lg bg-[#121216] border border-white/10 px-2.5 py-1.5 text-xs text-[#F4EFE6] outline-none focus:border-[#C9A96E]"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <div className="bg-[#121216] border border-white/10 rounded-lg px-2.5 py-1">
                          <span className="block text-[9px] text-white/45">سعر البيع (دج)</span>
                          <input
                            type="number"
                            min={0}
                            value={prodDrafts[p.id]?.price ?? String(p.price)}
                            onChange={(e) =>
                              setProdDrafts((prev) => ({
                                ...prev,
                                [p.id]: {
                                  name: prev[p.id]?.name ?? p.name,
                                  price: e.target.value,
                                  category: prev[p.id]?.category ?? p.category
                                }
                              }))
                            }
                            className="w-full bg-transparent text-xs text-[#C9A96E] font-bold outline-none"
                          />
                        </div>
                        <div className="bg-[#121216] border border-white/10 rounded-lg px-2 py-1">
                          <span className="block text-[9px] text-white/45">القسم (Section)</span>
                          <select
                            value={prodDrafts[p.id]?.category ?? p.category}
                            onChange={(e) =>
                              setProdDrafts((prev) => ({
                                ...prev,
                                [p.id]: {
                                  name: prev[p.id]?.name ?? p.name,
                                  price: prev[p.id]?.price ?? String(p.price),
                                  category: e.target.value
                                }
                              }))
                            }
                            className="w-full bg-[#121216] text-xs text-[#F4EFE6] font-bold outline-none"
                          >
                            {cfg.categories.map((catOpt) => (
                              <option key={catOpt} value={catOpt} className="bg-[#121216]">
                                {catOpt}
                              </option>
                            ))}
                            {!cfg.categories.includes(p.category) && (
                              <option value={p.category} className="bg-[#121216]">
                                {p.category}
                              </option>
                            )}
                          </select>
                        </div>
                      </div>
                    </div>

                    {/* Secret Product Cost */}
                    <div className="flex items-center gap-2 bg-[#1A1A20] rounded-xl px-3 py-2">
                      <span className="text-[11px] text-white/55 whitespace-nowrap">تكلفة القطعة (سري):</span>
                      <input
                        type="number"
                        value={finance.product_costs[p.id] ?? ""}
                        onChange={(e) => {
                          const val = Number(e.target.value) || 0;
                          setFinance((prev) => ({
                            ...prev,
                            product_costs: { ...prev.product_costs, [p.id]: val }
                          }));
                        }}
                        placeholder="0 دج"
                        className="flex-1 bg-transparent text-xs text-[#C9A96E] font-bold outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => saveFinance()}
                        className="px-3 py-1 rounded-lg bg-[#C9A96E]/15 text-[#C9A96E] text-[11px] font-bold"
                      >
                        حفظ
                      </button>
                    </div>

                    {/* Custom Foreign Currency Prices */}
                    <div className="bg-[#1A1A20] rounded-xl p-2.5 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] text-white/55">أسعار مخصصة بالعملات الأجنبية (اختياري):</span>
                        <button
                          type="button"
                          onClick={() => saveConfig()}
                          className="px-2.5 py-0.5 rounded-lg bg-[#C9A96E]/15 text-[#C9A96E] text-[10px] font-bold"
                        >
                          حفظ الأسعار
                        </button>
                      </div>
                      <div className="grid grid-cols-4 gap-1.5">
                        {CURRENCIES.filter((c) => c.code !== "DZD").map((c) => (
                          <div key={c.code} className="bg-[#121216] rounded-lg px-2 py-1">
                            <span className="block text-[9px] text-white/45">{c.code}</span>
                            <input
                              type="number"
                              step="0.01"
                              value={customPrices[c.code] ?? ""}
                              onChange={(e) => {
                                const val = Number(e.target.value);
                                setCfg((prev) => ({
                                  ...prev,
                                  custom_currency_prices: {
                                    ...prev.custom_currency_prices,
                                    [p.id]: {
                                      ...(prev.custom_currency_prices?.[p.id] || {}),
                                      [c.code]: val > 0 ? val : undefined
                                    }
                                  }
                                }));
                              }}
                              placeholder="تلقائي"
                              className="w-full bg-transparent text-[11px] text-[#C9A96E] font-bold outline-none"
                            />
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Manual Size Toggle + Per-Size Stock Count */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <p className="text-[11px] text-white/45">
                          اضغط المقاس للخط الأحمر اليدوي أو حدد الكمية (تنقص عند تأكيد الطلب):
                        </p>
                        <button
                          type="button"
                          disabled={savingStockId === p.id}
                          onClick={() => saveProductStock(p)}
                          className="px-3 py-1 rounded-lg bg-[#C9A96E]/20 border border-[#C9A96E]/40 text-[#C9A96E] text-[11px] font-bold shrink-0"
                        >
                          {savingStockId === p.id ? "..." : "حفظ المخزون"}
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {(p.sizes || []).map((raw, i) => {
                          const isOut = raw.startsWith("!");
                          const label = isOut ? raw.slice(1) : raw;
                          const stockQty = pStock[label];
                          return (
                            <div
                              key={i}
                              className="flex flex-col items-center gap-1 bg-[#1A1A20] border border-white/10 rounded-xl p-1.5"
                            >
                              <button
                                type="button"
                                onClick={() => toggleSizeStock(p, i)}
                                className={`relative overflow-hidden min-w-[40px] h-8 px-2 rounded-lg text-xs font-bold border ${
                                  isOut
                                    ? "bg-red-500/10 border-red-500/40 text-white/40"
                                    : "bg-[#121216] border-white/15 text-[#F4EFE6]"
                                }`}
                              >
                                {label}
                                {isOut && (
                                  <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
                                    <span className="w-[140%] h-[2px] bg-red-500 -rotate-45 block rounded-full" />
                                  </span>
                                )}
                              </button>
                              <input
                                type="number"
                                min={0}
                                value={typeof stockQty === "number" ? stockQty : ""}
                                onChange={(e) => {
                                  const rawVal = e.target.value;
                                  setProductStock((prev) => {
                                    const curProd = { ...(prev[p.id] || {}) };
                                    if (rawVal === "") {
                                      delete curProd[label];
                                    } else {
                                      curProd[label] = Math.max(0, Number(rawVal) || 0);
                                    }
                                    return { ...prev, [p.id]: curProd };
                                  });
                                }}
                                placeholder="∞"
                                className="w-12 rounded-md bg-[#121216] border border-white/10 text-center text-[11px] text-[#C9A96E] font-bold py-0.5 outline-none"
                              />
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* TAB 3: INFLUENCER PROMO CODES MANAGER (LIMITED & UNLIMITED ∞) */}
        {tab === "promos" && (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Create Promo Code Card */}
            <form
              onSubmit={handleCreatePromo}
              className="lg:col-span-5 bg-[#121216] border border-[#C9A96E]/25 rounded-3xl p-5 sm:p-6 space-y-4 h-fit"
            >
              <div>
                <h2 className="text-sm sm:text-base font-bold text-[#C9A96E]">
                  إضافة كود خصم / مؤثر جديد
                </h2>
                <p className="text-[11px] text-white/50 mt-0.5">
                  اكتب أي كود وحدد نسبة الخصم وعدد الاستخدامات (محدود أو لا نهائي ∞)
                </p>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-[11px] text-white/60 mb-1">كود البرومو (مثلاً: NOUR10)</label>
                  <input
                    value={newPromoCode}
                    onChange={(e) => setNewPromoCode(e.target.value.toUpperCase())}
                    placeholder="NOUR10"
                    dir="ltr"
                    className="w-full rounded-xl bg-[#1A1A20] border border-white/10 px-3.5 py-2.5 text-sm font-bold tracking-wider uppercase text-[#C9A96E] outline-none focus:border-[#C9A96E] font-[family-name:var(--font-sans-lux)]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] text-white/60 mb-1">نسبة الخصم (%)</label>
                    <input
                      type="number"
                      min={1}
                      max={90}
                      value={newPromoPct}
                      onChange={(e) => setNewPromoPct(e.target.value)}
                      className="w-full rounded-xl bg-[#1A1A20] border border-white/10 px-3.5 py-2.5 text-sm font-bold text-[#F4EFE6] outline-none focus:border-[#C9A96E]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-white/60 mb-1">اسم المؤثر / الحملة (اختياري)</label>
                    <input
                      value={newPromoInfluencer}
                      onChange={(e) => setNewPromoInfluencer(e.target.value)}
                      placeholder="مثلاً: نور / كولاب"
                      className="w-full rounded-xl bg-[#1A1A20] border border-white/10 px-3.5 py-2.5 text-sm text-[#F4EFE6] outline-none focus:border-[#C9A96E]"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-[11px] text-white/60">نظام عدد الاستخدامات:</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setNewPromoUnlimited(false)}
                      className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition ${
                        !newPromoUnlimited
                          ? "bg-[#C9A96E] text-[#0B0B0D] border-[#C9A96E]"
                          : "bg-[#1A1A20] text-white/70 border-white/10"
                      }`}
                    >
                      عدد محدود
                    </button>
                    <button
                      type="button"
                      onClick={() => setNewPromoUnlimited(true)}
                      className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition ${
                        newPromoUnlimited
                          ? "bg-[#C9A96E] text-[#0B0B0D] border-[#C9A96E]"
                          : "bg-[#1A1A20] text-white/70 border-white/10"
                      }`}
                    >
                      ∞ لا نهائي (حتى الحذف)
                    </button>
                  </div>

                  {!newPromoUnlimited ? (
                    <div className="pt-1">
                      <label className="block text-[11px] text-white/55 mb-1">
                        الحد الأقصى لعدد الزبائن (مثلاً: 1000)
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={newPromoMaxUses}
                        onChange={(e) => setNewPromoMaxUses(e.target.value)}
                        className="w-full rounded-xl bg-[#1A1A20] border border-white/10 px-3.5 py-2.5 text-sm font-bold text-[#F4EFE6] outline-none focus:border-[#C9A96E]"
                      />
                    </div>
                  ) : (
                    <p className="text-[11px] text-[#C9A96E]/85 bg-[#C9A96E]/10 border border-[#C9A96E]/25 rounded-xl px-3 py-2">
                      ∞ سيبقى هذا الكود مفعّلاً بدون حد أقصى لعدد الطلبات إلى أن تقوم بحذفه أو إيقافه يدوياً.
                    </p>
                  )}
                </div>
              </div>

              <button
                type="submit"
                disabled={savingPromo || !newPromoCode.trim()}
                className="w-full py-3 rounded-full bg-[#C9A96E] text-[#0B0B0D] font-bold text-sm disabled:opacity-50"
              >
                {savingPromo ? "جاري الحفظ..." : "+ إضافة وتفعيل الكود"}
              </button>
            </form>

            {/* Active & Past Promo Codes List */}
            <div className="lg:col-span-7 space-y-3">
              {promos.length === 0 ? (
                <div className="bg-[#121216] border border-white/10 rounded-3xl p-10 text-center space-y-2">
                  <p className="text-sm font-bold text-[#F4EFE6]/70">لا توجد أكواد خصم مضافة بعد</p>
                  <p className="text-xs text-white/45">
                    أضف كوداً من النموذج ليتمكن الزبائن من استخدامه فوراً داخل السلة
                  </p>
                </div>
              ) : (
                promos.map((p) => {
                  const exhausted = !p.unlimited && p.max_uses !== null && p.used_count >= p.max_uses;
                  const isWorking = p.active && !exhausted;
                  return (
                    <div
                      key={p.code}
                      className="bg-[#121216] border border-white/10 rounded-2xl p-4 sm:p-5 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            dir="ltr"
                            className="px-3 py-1 rounded-xl bg-[#C9A96E]/15 border border-[#C9A96E]/40 text-sm font-extrabold tracking-wider text-[#C9A96E] font-[family-name:var(--font-sans-lux)]"
                          >
                            {p.code}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-xs font-bold">
                            -{p.discount_pct}%
                          </span>
                          {p.influencer && (
                            <span className="text-xs text-white/70 font-medium">
                              • {p.influencer}
                            </span>
                          )}
                        </div>

                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            isWorking
                              ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                              : "bg-red-500/15 text-red-300 border border-red-500/30"
                          }`}
                        >
                          {exhausted ? "اكتمل الحد" : p.active ? "شغّال الآن" : "متوقف"}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5 text-xs">
                        <div className="rounded-xl bg-[#1A1A20] px-3 py-2">
                          <span className="block text-[10px] text-white/45">عدد الاستخدامات</span>
                          <span className="font-bold text-[#F4EFE6] font-[family-name:var(--font-sans-lux)]">
                            {p.used_count} / {p.unlimited ? "∞ (لا نهائي)" : p.max_uses}
                          </span>
                        </div>
                        <div className="rounded-xl bg-[#1A1A20] px-3 py-2">
                          <span className="block text-[10px] text-white/45">إجمالي المبيعات عبر الكود</span>
                          <span className="font-bold text-[#C9A96E] font-[family-name:var(--font-sans-lux)]">
                            {Number(p.total_revenue || 0).toLocaleString()} دج
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => togglePromoActive(p.code)}
                          className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition ${
                            p.active
                              ? "bg-amber-500/15 text-amber-300 border-amber-500/30"
                              : "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                          }`}
                        >
                          {p.active ? "إيقاف مؤقت" : "إعادة التفعيل"}
                        </button>
                        <button
                          type="button"
                          onClick={() => deletePromo(p.code)}
                          className="px-3.5 py-1.5 rounded-full bg-red-500/15 text-red-300 border border-red-500/30 text-xs font-bold"
                        >
                          حذف الكود
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>
        )}

        {/* TAB 4: PROFIT CALCULATOR, BEST SELLING & MONTHLY BREAKDOWN */}
        {tab === "analytics" && (
          <div className="space-y-5">
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-[#121216] border border-[#C9A96E]/25 rounded-3xl p-5 sm:p-6 space-y-4">
              <h2 className="text-sm font-bold text-[#C9A96E]">حاسبة الأرباح الصافية</h2>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-2xl bg-[#1A1A20] p-3.5">
                  <p className="text-white/55">إجمالي المبيعات (بدون الملغاة)</p>
                  <p className="text-lg font-bold text-[#F4EFE6] mt-1">{totalSales.toLocaleString()} دج</p>
                </div>
                <div className="rounded-2xl bg-[#1A1A20] p-3.5">
                  <p className="text-white/55">تكلفة البضاعة المباعة</p>
                  <p className="text-lg font-bold text-amber-300 mt-1">-{totalGoodsCost.toLocaleString()} دج</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-white/60 mb-1">مصاريف الإعلانات (Ads - دج)</label>
                  <input
                    type="number"
                    value={finance.ads_spend || ""}
                    onChange={(e) => setFinance({ ...finance, ads_spend: Number(e.target.value) || 0 })}
                    placeholder="0"
                    className="w-full rounded-xl bg-[#1A1A20] border border-white/10 px-3.5 py-2.5 text-sm outline-none focus:border-[#C9A96E]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-white/60 mb-1">مصاريف إضافية (تغليف / مرتجعات - دج)</label>
                  <input
                    type="number"
                    value={finance.extra_expenses || ""}
                    onChange={(e) => setFinance({ ...finance, extra_expenses: Number(e.target.value) || 0 })}
                    placeholder="0"
                    className="w-full rounded-xl bg-[#1A1A20] border border-white/10 px-3.5 py-2.5 text-sm outline-none focus:border-[#C9A96E]"
                  />
                </div>
              </div>

              <div className="rounded-2xl bg-[#1A1A20] border border-[#C9A96E]/30 p-4 flex items-center justify-between">
                <div>
                  <p className="text-xs text-white/60">صافي الربح الحقيقي</p>
                  <p className="text-[10px] text-white/40">(بعد خصم التوصيل وتكلفة القطع والإعلانات)</p>
                </div>
                <p className={`text-2xl font-bold ${netProfit >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                  {netProfit.toLocaleString()} دج
                </p>
              </div>

              <button
                type="button"
                onClick={() => saveFinance()}
                disabled={savingFin}
                className="w-full py-3 rounded-full bg-[#C9A96E] text-[#0B0B0D] font-bold text-sm"
              >
                {savingFin ? "جاري الحفظ..." : "حفظ مصاريف الإعلانات والأرباح"}
              </button>
            </div>

            <div className="bg-[#121216] border border-[#C9A96E]/20 rounded-3xl p-5 sm:p-6 space-y-3">
              <h2 className="text-sm font-bold text-[#C9A96E]">المنتجات الأكثر مبيعاً</h2>
              {topProducts.length === 0 ? (
                <p className="text-xs text-white/45">لا توجد مبيعات كافية للتحليل بعد</p>
              ) : (
                <div className="space-y-2">
                  {topProducts.map((item, i) => (
                    <div
                      key={item.name}
                      className="flex items-center justify-between bg-[#1A1A20] rounded-xl px-3.5 py-2.5 text-xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-6 h-6 rounded-full bg-[#C9A96E]/20 text-[#C9A96E] font-bold flex items-center justify-center shrink-0">
                          {i + 1}
                        </span>
                        <span className="font-bold truncate">{item.name}</span>
                      </div>
                      <span className="text-[#C9A96E] font-bold whitespace-nowrap">
                        {item.qty} قطعة
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Monthly Sales Breakdown with Month & Per-Order Exclude Checkboxes */}
          <section className="bg-[#121216] border border-[#C9A96E]/20 rounded-3xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm sm:text-base font-bold text-[#C9A96E]">
                  مبيعات كل شهر (إخفاء شهر أو قطعة من الحسبة)
                </h2>
                <p className="text-[11px] text-white/50 mt-0.5">
                  أزل علامة الصح من زاوية أي شهر أو من جانب أي طلب لإخفائه مؤقتاً من إجمالي المبيعات وصافي الربح.
                </p>
              </div>
              <span className="text-[11px] text-white/55">
                {monthlyKeys.length} شهر
              </span>
            </div>

            {monthlyKeys.length === 0 ? (
              <p className="text-xs text-white/45 text-center py-6">لا توجد مبيعات مسجلة بعد</p>
            ) : (
              <div className="space-y-4">
                {monthlyKeys.map((mk) => {
                  const mOrders = monthlyGroupsMap[mk] || [];
                  const isMonthExcluded = excludedMonthsSet.has(mk);
                  const monthActiveTotal = mOrders
                    .filter((o) => !excludedOrdersSet.has(o.id))
                    .reduce((acc, o) => acc + (Number(o.total_price) || 0), 0);

                  return (
                    <div
                      key={mk}
                      className={`rounded-2xl border p-4 space-y-3 transition ${
                        isMonthExcluded
                          ? "bg-[#141418]/60 border-white/10 opacity-60"
                          : "bg-[#1A1A20]/80 border-[#C9A96E]/25"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3 pb-2 border-b border-white/10">
                        <label className="flex items-center gap-2.5 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={!isMonthExcluded}
                            onChange={() => toggleExcludeMonth(mk)}
                            className="w-4 h-4 accent-[#C9A96E] rounded cursor-pointer"
                          />
                          <span className="text-sm font-bold text-[#F4EFE6]">
                            {formatMonthLabel(mk)}
                          </span>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/10 text-white/70">
                            {mOrders.length} طلب
                          </span>
                          {isMonthExcluded && (
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-red-500/20 text-red-300 font-bold">
                              مخفي من الحسبة
                            </span>
                          )}
                        </label>
                        <span className="text-sm font-bold text-[#C9A96E] whitespace-nowrap font-[family-name:var(--font-sans-lux)]">
                          {monthActiveTotal.toLocaleString()} دج
                        </span>
                      </div>

                      <div className="space-y-2">
                        {mOrders.map((o) => {
                          const isOrderExcluded = excludedOrdersSet.has(o.id);
                          const effectiveExcluded = isMonthExcluded || isOrderExcluded;
                          return (
                            <div
                              key={o.id}
                              className={`flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs transition ${
                                effectiveExcluded
                                  ? "bg-[#121216]/60 text-white/45 line-through"
                                  : "bg-[#121216] text-[#F4EFE6]"
                              }`}
                            >
                              <label className="flex items-center gap-2.5 min-w-0 cursor-pointer select-none flex-1">
                                <input
                                  type="checkbox"
                                  checked={!isOrderExcluded}
                                  disabled={isMonthExcluded}
                                  onChange={() => toggleExcludeOrder(o.id)}
                                  className="w-4 h-4 accent-[#C9A96E] rounded shrink-0 cursor-pointer disabled:opacity-40"
                                />
                                <div className="min-w-0 flex-1">
                                  <p dir="auto" className="font-bold truncate">
                                    {o.product_name}
                                    {o.quantity > 1 ? ` × ${o.quantity}` : ""}
                                  </p>
                                  <p className="text-[10px] text-white/45 no-underline">
                                    #{o.order_code} • {o.customer_name} •{" "}
                                    {new Date(o.created_at).toLocaleDateString("ar-DZ")}
                                  </p>
                                </div>
                              </label>
                              <span className="text-xs font-bold text-[#C9A96E] whitespace-nowrap font-[family-name:var(--font-sans-lux)]">
                                {Number(o.total_price).toLocaleString()} دج
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
          </div>
        )}

        {/* TAB 5: VIP SUBSCRIBERS */}
        {tab === "vip" && (
          <section className="bg-[#121216] border border-[#C9A96E]/20 rounded-3xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-[#C9A96E]">قائمة عملاء VIP ({vipList.length})</h2>
                <p className="text-[11px] text-white/50 mt-0.5">
                  الزبائن الذين سجلوا بريدهم الإلكتروني لاستقبال جديد المتجر
                </p>
              </div>
              {vipList.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(vipList.map((v) => v.email).join(", "));
                    notify("تم نسخ جميع الإيميلات ✓");
                  }}
                  className="px-3.5 py-2 rounded-xl bg-[#C9A96E]/20 border border-[#C9A96E]/40 text-[#C9A96E] text-xs font-bold"
                >
                  نسخ الكل
                </button>
              )}
            </div>

            {vipList.length === 0 ? (
              <p className="text-xs text-white/45 text-center py-8">لا يوجد مشتركون بعد</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-96 overflow-y-auto">
                {vipList.map((v) => (
                  <div
                    key={v.email}
                    className="flex items-center justify-between bg-[#1A1A20] rounded-xl px-3.5 py-2.5 text-xs"
                  >
                    <span className="font-bold text-[#F4EFE6] truncate" dir="ltr">
                      {v.email}
                    </span>
                    <span className="text-white/45 shrink-0">
                      {new Date(v.created_at).toLocaleDateString("ar-DZ")}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* TAB 6: CATEGORIES */}
        {tab === "storefront" && (
          <section className="bg-[#121216] border border-[#C9A96E]/20 rounded-3xl p-5 sm:p-6 space-y-3">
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
            <div className="flex gap-2 max-w-xl">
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
          </section>
        )}

        {/* TAB 7: DELIVERY, ELECTRONIC PAYMENT & CURRENCIES */}
        {tab === "settings" && (
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="space-y-4">
              <div className="bg-[#121216] border border-[#C9A96E]/20 rounded-3xl p-5 space-y-4">
                <h2 className="text-sm font-bold text-[#C9A96E]">الشحن المجاني والدفع الإلكتروني</h2>

                <div>
                  <label className="block text-[11px] text-white/60 mb-1">
                    الحد الأدنى للشحن المجاني (دج) — اكتب 0 لإلغائه
                  </label>
                  <input
                    type="number"
                    value={cfg.free_shipping_threshold}
                    onChange={(e) =>
                      setCfg({ ...cfg, free_shipping_threshold: Math.max(0, Number(e.target.value) || 0) })
                    }
                    className="w-full rounded-xl bg-[#1A1A20] border border-white/10 px-3.5 py-2.5 text-sm outline-none focus:border-[#C9A96E]"
                  />
                </div>

                <div className="flex items-center justify-between bg-[#1A1A20] rounded-xl px-3.5 py-3">
                  <span className="text-xs font-bold">تفعيل الدفع الإلكتروني (BaridiMob / الذهبية)</span>
                  <button
                    type="button"
                    onClick={() => setCfg({ ...cfg, epay_enabled: !cfg.epay_enabled })}
                    className={`px-3.5 py-1 rounded-full text-xs font-bold ${
                      cfg.epay_enabled ? "bg-emerald-500/20 text-emerald-300" : "bg-white/10 text-white/50"
                    }`}
                  >
                    {cfg.epay_enabled ? "مفعّل" : "معطّل"}
                  </button>
                </div>

                {cfg.epay_enabled && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] text-white/60 mb-1">نسبة الخصم (%)</label>
                      <input
                        type="number"
                        value={cfg.epay_discount_pct}
                        onChange={(e) =>
                          setCfg({ ...cfg, epay_discount_pct: Math.min(90, Math.max(0, Number(e.target.value) || 0)) })
                        }
                        className="w-full rounded-xl bg-[#1A1A20] border border-white/10 px-3.5 py-2.5 text-sm outline-none focus:border-[#C9A96E]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-white/60 mb-1">رقم RIP / CCP للتحويل</label>
                      <input
                        value={cfg.epay_rip}
                        onChange={(e) => setCfg({ ...cfg, epay_rip: e.target.value })}
                        placeholder="0079999900..."
                        className="w-full rounded-xl bg-[#1A1A20] border border-white/10 px-3.5 py-2.5 text-sm outline-none focus:border-[#C9A96E]"
                      />
                    </div>
                  </div>
                )}

                <div className="pt-2 border-t border-white/10 space-y-2.5">
                  <p className="text-xs font-bold text-[#C9A96E]">أسعار صرف العملات (قيمة 1 دج مقابل العملة):</p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {CURRENCIES.filter((c) => c.code !== "DZD").map((c) => (
                      <div key={c.code} className="bg-[#1A1A20] rounded-xl p-2.5">
                        <label className="block text-[10px] text-white/55 mb-1">{c.code} ({c.symbol})</label>
                        <input
                          type="number"
                          step="0.0001"
                          value={cfg.currency_rates?.[c.code] ?? ""}
                          onChange={(e) =>
                            setCfg({
                              ...cfg,
                              currency_rates: {
                                ...cfg.currency_rates,
                                [c.code]: Math.max(0.00001, Number(e.target.value) || 0.0001)
                              }
                            })
                          }
                          className="w-full bg-transparent text-xs font-bold text-[#C9A96E] outline-none"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => saveConfig()}
                  disabled={savingCfg}
                  className="w-full py-3 rounded-full bg-[#C9A96E] text-[#0B0B0D] font-bold text-sm"
                >
                  {savingCfg ? "جاري الحفظ..." : "حفظ إعدادات الدفع والعملات"}
                </button>
              </div>
            </div>

            <div className="bg-[#121216] border border-[#C9A96E]/20 rounded-3xl p-5 space-y-3">
              <h2 className="text-sm font-bold text-[#C9A96E]">أسعار التوصيل لـ 58 ولاية (دج)</h2>

              <div className="bg-[#1A1A20] rounded-2xl p-3 space-y-2">
                <p className="text-[11px] text-white/60">تطبيق سعر موحد للجميع بسرعة:</p>
                <div className="flex gap-2">
                  <input
                    type="number"
                    value={bulkHome}
                    onChange={(e) => setBulkHome(e.target.value)}
                    placeholder="منزل"
                    className="w-24 rounded-xl bg-[#121216] border border-white/10 px-3 py-2 text-xs outline-none"
                  />
                  <input
                    type="number"
                    value={bulkDesk}
                    onChange={(e) => setBulkDesk(e.target.value)}
                    placeholder="مكتب"
                    className="w-24 rounded-xl bg-[#121216] border border-white/10 px-3 py-2 text-xs outline-none"
                  />
                  <button
                    type="button"
                    onClick={applyBulkRates}
                    className="flex-1 rounded-xl bg-[#C9A96E]/20 border border-[#C9A96E]/40 text-[#C9A96E] text-xs font-bold"
                  >
                    تطبيق للكل
                  </button>
                </div>
              </div>

              <input
                value={wilayaQ}
                onChange={(e) => setWilayaQ(e.target.value)}
                placeholder="ابحث عن ولاية..."
                className="w-full rounded-xl bg-[#1A1A20] border border-white/10 px-3.5 py-2.5 text-xs outline-none focus:border-[#C9A96E]"
              />

              <div className="space-y-2 max-h-96 overflow-y-auto">
                {filteredWilayas.map((w) => {
                  const rate = cfg.shipping_rates?.[w] || { home: 600, desk: 400 };
                  return (
                    <div
                      key={w}
                      className="flex items-center justify-between gap-2 bg-[#1A1A20] rounded-xl px-3 py-2 text-xs"
                    >
                      <span className="font-medium truncate flex-1">{w}</span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-[10px] text-white/45">منزل</span>
                        <input
                          type="number"
                          value={rate.home}
                          onChange={(e) =>
                            setCfg({
                              ...cfg,
                              shipping_rates: {
                                ...cfg.shipping_rates,
                                [w]: { ...rate, home: Math.max(0, Number(e.target.value) || 0) }
                              }
                            })
                          }
                          className="w-16 rounded-lg bg-[#121216] border border-white/10 px-2 py-1 text-center text-xs outline-none"
                        />
                        <span className="text-[10px] text-white/45">مكتب</span>
                        <input
                          type="number"
                          value={rate.desk}
                          onChange={(e) =>
                            setCfg({
                              ...cfg,
                              shipping_rates: {
                                ...cfg.shipping_rates,
                                [w]: { ...rate, desk: Math.max(0, Number(e.target.value) || 0) }
                              }
                            })
                          }
                          className="w-16 rounded-lg bg-[#121216] border border-white/10 px-2 py-1 text-center text-xs outline-none"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => saveConfig()}
                disabled={savingCfg}
                className="w-full py-3 rounded-full bg-[#C9A96E] text-[#0B0B0D] font-bold text-sm"
              >
                {savingCfg ? "جاري الحفظ..." : "حفظ أسعار الـ 58 ولاية"}
              </button>
            </div>
          </section>
        )}

        {/* TAB 8: DEDICATED 360° MANAGER (GHOST MANNEQUIN — 4×2 AUTO-SLICE OR INDIVIDUAL FRAMES) */}
        {tab === "spin360" && (
          <section className="space-y-4">
            <div className="bg-[#121216] border border-[#C9A96E]/25 rounded-3xl p-5 sm:p-6">
              <h2 className="text-sm sm:text-base font-bold text-[#C9A96E]">
                إدارة عارض 360° (اللبس بدون مجسم)
              </h2>
              <p className="text-xs text-white/55 mt-1 leading-relaxed">
                ارفع صورة شبكة 4×2 كاملة (مثل 8 زوايا في صورة واحدة) وسيتم قصّها تلقائياً بدون فواصل ورفعها فوراً، أو ارفع الصور المنفردة بالترتيب. أي منتج بدون صور 360° سيبقى يظهر للزبون بحالة Coming Soon.
              </p>
            </div>

            {products.length === 0 ? (
              <p className="text-xs text-white/45 text-center py-10">لا توجد منتجات بعد</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {products.map((p) => {
                  const frames = spin360Map[p.id] || [];
                  const isVid = frames.length >= 1 && isSpin360VideoUrl(frames[0]);
                  const hasSpin = isVid || frames.length >= 2;
                  const busy = uploading360Id === p.id;
                  return (
                    <div
                      key={p.id}
                      className="bg-[#121216] border border-white/10 rounded-2xl p-4 space-y-3 flex flex-col justify-between"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center gap-3">
                          <div className="w-16 h-20 rounded-xl overflow-hidden bg-[#1A1A20] shrink-0 border border-white/10">
                            {p.images?.[0] ? (
                              <img src={p.images[0]} alt={p.name} className="w-full h-full object-cover" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-[10px] text-white/30">
                                —
                              </div>
                            )}
                          </div>
                          <div className="min-w-0 flex-1 space-y-1">
                            <h3 dir="auto" className="text-sm font-bold text-[#F4EFE6] truncate">
                              {p.name}
                            </h3>
                            <span
                              className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                                hasSpin
                                  ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                                  : "bg-white/5 text-white/50 border-white/10"
                              }`}
                            >
                              {isVid ? "فيديو 360° جاهز (MP4)" : hasSpin ? `جاهز 360° (${frames.length} زاوية)` : "Coming Soon"}
                            </span>
                          </div>
                        </div>

                        {hasSpin && (
                          <div className="w-full h-44 rounded-xl overflow-hidden border border-[#C9A96E]/30">
                            <Spin360Viewer frames={frames} name={p.name} compact />
                          </div>
                        )}
                      </div>

                      <div className="space-y-2 pt-1">
                        <label
                          className={`block w-full text-center py-2.5 px-3 rounded-xl text-xs font-bold border transition cursor-pointer ${
                            busy
                              ? "bg-[#C9A96E]/20 border-[#C9A96E]/40 text-[#C9A96E] pointer-events-none"
                              : "bg-[#C9A96E] text-[#0B0B0D] border-[#C9A96E] hover:bg-[#d8ba82]"
                          }`}
                        >
                          {busy ? "جاري الرفع..." : "🎬 رفع فيديو 360° (MP4)"}
                          <input
                            type="file"
                            accept="video/mp4,video/webm,video/quicktime"
                            disabled={busy}
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) handleUpload360Video(p.id, f);
                              e.target.value = "";
                            }}
                            className="hidden"
                          />
                        </label>

                        <label
                          className={`block w-full text-center py-2 px-3 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                            busy
                              ? "bg-[#1A1A20] border-white/10 text-white/40 pointer-events-none"
                              : "bg-[#1A1A20] text-[#C9A96E] border-[#C9A96E]/35 hover:bg-[#C9A96E]/10"
                          }`}
                        >
                          {busy ? "جاري القص والرفع..." : "رفع شبكة 4×2 (قص تلقائي)"}
                          <input
                            type="file"
                            accept="image/*"
                            disabled={busy}
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) handleUpload360Grid(p.id, f);
                              e.target.value = "";
                            }}
                            className="hidden"
                          />
                        </label>

                        <div className="flex items-center gap-2">
                          <label className="flex-1 text-center py-2 px-2 rounded-xl bg-[#1A1A20] border border-white/10 hover:border-[#C9A96E]/40 text-[11px] font-medium text-[#F4EFE6]/85 cursor-pointer transition">
                            رفع صور منفردة
                            <input
                              type="file"
                              accept="image/*"
                              multiple
                              disabled={busy}
                              onChange={(e) => {
                                handleUpload360Individual(p.id, e.target.files);
                                e.target.value = "";
                              }}
                              className="hidden"
                            />
                          </label>
                          {hasSpin && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => saveSpinFrames(p.id, [], "تم حذف صور 360° (العودة إلى Coming Soon)")}
                              className="px-3 py-2 rounded-xl bg-red-500/15 border border-red-500/30 text-red-300 text-[11px] font-bold"
                            >
                              حذف
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}
        {tab === "lookbook" && (
          <LookbookAdminPanel
            looks={lookbook}
            onChangeLooks={setLookbook}
            onSaveLooks={saveLookbook}
            saving={savingLookbook}
            products={products}
            categories={cfg.categories}
            uploadBlob={uploadSingleBlobToStorage}
          />
        )}
      </main>
    </div>
  );
}
