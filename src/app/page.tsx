"use client";
import { useEffect, useRef, useState } from "react";
import { WILAYAS } from "@/lib/wilayas";
import { CURRENCIES, CurrencyCode, LANGUAGES, Lang, TRANSLATIONS } from "@/lib/i18n";
import LookbookCarousel, { type LookbookItem } from "@/components/LookbookCarousel";
import Spin360Viewer, { isSpin360VideoUrl } from "@/components/Spin360Viewer";

interface Product {
  id: string;
  name: string;
  category: string;
  price: number;
  description: string;
  sizes: string[];
  colors: string[];
  images: string[];
  in_stock: boolean;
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

interface CartItem {
  productId: string;
  productName: string;
  price: number;
  image: string;
  size: string;
  quantity: number;
}

interface FlyingItem {
  id: number;
  img: string;
  startX: number;
  startY: number;
  dx: number;
  dy: number;
  active: boolean;
}

type FitPreference = "snug" | "true" | "relaxed";

const SIZE_ORDER = ["XXS", "XS", "S", "M", "L", "XL", "2XL", "XXL", "3XL", "XXXL", "4XL"];

function recommendSizeForBody(
  heightCm: number,
  weightKg: number,
  fit: FitPreference,
  availableSizes: string[]
): string {
  const cleanSizes = availableSizes
    .filter((raw) => !raw.startsWith("!"))
    .map((s) => s.trim());
  if (cleanSizes.length === 0) return "";

  const hM = Math.max(1.3, Math.min(2.2, heightCm / 100));
  const bmi = weightKg / (hM * hM);
  let idx = 2;
  if (heightCm < 166 && weightKg < 58) idx = 0;
  else if (heightCm < 173 && weightKg < 68) idx = 1;
  else if (heightCm < 180 && weightKg < 78) idx = 2;
  else if (heightCm < 186 && weightKg < 89) idx = 3;
  else if (heightCm < 192 && weightKg < 102) idx = 4;
  else idx = 5;

  if (bmi >= 29 && idx < 4) idx += 1;
  if (fit === "snug") idx = Math.max(0, idx - 1);
  if (fit === "relaxed") idx = Math.min(5, idx + 1);

  const canonical = ["XS", "S", "M", "L", "XL", "2XL"][idx];
  const exactMatch = cleanSizes.find((s) => s.toUpperCase() === canonical);
  if (exactMatch) return exactMatch;

  const targetRank = SIZE_ORDER.indexOf(canonical);
  let best = cleanSizes[0];
  let bestDist = 999;
  for (const s of cleanSizes) {
    const r = SIZE_ORDER.indexOf(s.toUpperCase());
    if (r >= 0) {
      const dist = Math.abs(r - targetRank);
      if (dist < bestDist) {
        bestDist = dist;
        best = s;
      }
    }
  }
  return best;
}

export default function HomePage() {
  const [lang, setLang] = useState<Lang>("ar");
  const [langOpen, setLangOpen] = useState(false);

  const [currency, setCurrency] = useState<CurrencyCode>("DZD");
  const [currOpen, setCurrOpen] = useState(false);
  const [modalCurrOpen, setModalCurrOpen] = useState(false);
  const [cartCurrOpen, setCartCurrOpen] = useState(false);

  const [products, setProducts] = useState<Product[]>([]);
  const [cfg, setCfg] = useState<SiteConfig>({
    categories: ["تراك سوت", "هوديز", "أطقم"],
    free_shipping_threshold: 0,
    shipping_rates: {},
    epay_enabled: true,
    epay_discount_pct: 5,
    epay_rip: "",
    currency_rates: { DZD: 1, EUR: 0.0068, USD: 0.0074, GBP: 0.0058, SAR: 0.0278 },
    custom_currency_prices: {}
  });
  const [cat, setCat] = useState("ALL");
  const [selected, setSelected] = useState<Product | null>(null);
  const [imgIdx, setImgIdx] = useState(0);
  const [viewMode, setViewMode] = useState<"2d" | "360">("2d");
  const [touchX, setTouchX] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  const [qty, setQty] = useState(1);
  const [pieceSizes, setPieceSizes] = useState<string[]>([""]);
  const [directCheckout, setDirectCheckout] = useState(false);

  const [fitPieceIdx, setFitPieceIdx] = useState<number | null>(null);
  const [fitHeight, setFitHeight] = useState("175");
  const [fitWeight, setFitWeight] = useState("75");
  const [fitPref, setFitPref] = useState<FitPreference>("true");
  const [fitResultMsg, setFitResultMsg] = useState("");

  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [cartPulse, setCartPulse] = useState(false);
  const [flyingItem, setFlyingItem] = useState<FlyingItem | null>(null);
  const cartBtnRef = useRef<HTMLButtonElement | null>(null);
  const [toast, setToast] = useState("");

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [wilaya, setWilaya] = useState("16 - الجزائر");
  const [commune, setCommune] = useState("");
  const [deliveryType, setDeliveryType] = useState<"home" | "desk">("home");
  const [paymentMethod, setPaymentMethod] = useState<"cod" | "epay">("cod");
  const [receiptUrl, setReceiptUrl] = useState("");
  const [uploadingReceipt, setUploadingReceipt] = useState(false);
  const [ripCopied, setRipCopied] = useState(false);
  const [note, setNote] = useState("");
  const [promoCode, setPromoCode] = useState("");
  const [appliedPromo, setAppliedPromo] = useState<{ code: string; pct: number } | null>(null);
  const [checkingPromo, setCheckingPromo] = useState(false);
  const [promoErr, setPromoErr] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [orderDone, setOrderDone] = useState<{ code: string; totalDzd: number } | null>(null);
  const [error, setError] = useState("");

  const [vipEmail, setVipEmail] = useState("");
  const [vipSaving, setVipSaving] = useState(false);
  const [vipJoined, setVipJoined] = useState(false);

  const [limitedMap, setLimitedMap] = useState<Record<string, { enabled: boolean; count: number }>>({});
  const [spin360Map, setSpin360Map] = useState<Record<string, string[]>>({});
  const [lookbook, setLookbook] = useState<LookbookItem[]>([]);
  const [notifyTarget, setNotifyTarget] = useState<Product | null>(null);
  const [notifyEmail, setNotifyEmail] = useState("");
  const [notifySaving, setNotifySaving] = useState(false);
  const [notifyDoneIds, setNotifyDoneIds] = useState<Record<string, boolean>>({});
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [generatingStory, setGeneratingStory] = useState(false);

  useEffect(() => {
    const savedLang = typeof window !== "undefined" ? localStorage.getItem("clothy_lang") : null;
    if (savedLang && LANGUAGES.some((l) => l.code === savedLang)) {
      setLang(savedLang as Lang);
    }
    const savedCart = typeof window !== "undefined" ? localStorage.getItem("clothy_cart") : null;
    if (savedCart) {
      try {
        const parsed = JSON.parse(savedCart);
        if (Array.isArray(parsed)) setCart(parsed);
      } catch {}
    }
    const savedWish = typeof window !== "undefined" ? localStorage.getItem("clothy_wishlist") : null;
    if (savedWish) {
      try {
        const parsedW = JSON.parse(savedWish);
        if (Array.isArray(parsedW)) setWishlistIds(parsedW.filter((id) => typeof id === "string"));
      } catch {}
    }

    const savedCurr = typeof window !== "undefined" ? localStorage.getItem("clothy_curr") : null;
    if (savedCurr && CURRENCIES.some((c) => c.code === savedCurr)) {
      setCurrency(savedCurr as CurrencyCode);
    } else {
      fetch("/api/geo")
        .then((r) => r.json())
        .then((g) => {
          if (g?.currency && CURRENCIES.some((c) => c.code === g.currency)) {
            setCurrency(g.currency as CurrencyCode);
          }
        })
        .catch(() => {});
    }

    Promise.all([
      fetch("/api/products").then((r) => r.json()).catch(() => []),
      fetch("/api/config").then((r) => r.json()).catch(() => null),
      fetch("/api/limited").then((r) => r.json()).catch(() => ({})),
      fetch("/api/spin360").then((r) => r.json()).catch(() => ({})),
      fetch("/api/lookbook").then((r) => r.json()).catch(() => ({ looks: [] }))
    ]).then(([prods, c, lim, sp, lb]) => {
      if (Array.isArray(prods)) {
        setProducts(prods);
        if (typeof window !== "undefined") {
          const params = new URLSearchParams(window.location.search);
          const sharedId = params.get("product");
          if (sharedId) {
            const match = prods.find((x: Product) => x.id === sharedId);
            if (match) {
              setSelected(match);
              setImgIdx(0);
              setViewMode("2d");
              const firstAvail = (match.sizes || []).find((s: string) => !s.startsWith("!")) || "";
              setQty(1);
              setPieceSizes([firstAvail]);
            }
          }
        }
      }
      if (c && Array.isArray(c.categories)) {
        setCfg((prev) => ({ ...prev, ...c }));
      }
      if (lim && typeof lim === "object") {
        setLimitedMap(lim);
      }
      if (sp && typeof sp === "object") {
        setSpin360Map(sp);
      }
      if (lb && Array.isArray(lb.looks)) {
        setLookbook(lb.looks);
      }
      setLoading(false);
    });
  }, []);

  function persistCart(next: CartItem[]) {
    setCart(next);
    if (typeof window !== "undefined") {
      localStorage.setItem("clothy_cart", JSON.stringify(next));
    }
  }

  const t = TRANSLATIONS[lang];
  const curLangObj = LANGUAGES.find((l) => l.code === lang) || LANGUAGES[0];
  const isRtl = curLangObj.dir === "rtl";

  function chooseLang(code: Lang) {
    setLang(code);
    setLangOpen(false);
    if (typeof window !== "undefined") localStorage.setItem("clothy_lang", code);
  }

  async function submitRestockAlert(product: Product, e?: React.FormEvent) {
    if (e) e.preventDefault();
    const cleaned = notifyEmail.trim().toLowerCase();
    if (!cleaned || !cleaned.includes("@") || !cleaned.includes(".")) {
      setToast(lang === "ar" ? "يرجى إدخال بريد إلكتروني صحيح" : "Please enter a valid email");
      setTimeout(() => setToast(""), 2400);
      return;
    }
    setNotifySaving(true);
    try {
      const res = await fetch("/api/restock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: product.id, email: cleaned })
      });
      if (res.ok) {
        setNotifyDoneIds((prev) => ({ ...prev, [product.id]: true }));
        setNotifyEmail("");
        setNotifyTarget(null);
        setToast(
          lang === "ar"
            ? "تم تسجيلك! سنرسل لك إيميلاً فور توفر القطعة ✓"
            : "Subscribed! We'll email you once it's back in stock ✓"
        );
        setTimeout(() => setToast(""), 3200);
      } else {
        setToast(lang === "ar" ? "تعذر التسجيل، حاول مجدداً" : "Could not subscribe, please try again");
        setTimeout(() => setToast(""), 2400);
      }
    } finally {
      setNotifySaving(false);
    }
  }

  function toggleWishlist(productId: string) {
    setWishlistIds((prev) => {
      const exists = prev.includes(productId);
      const next = exists ? prev.filter((id) => id !== productId) : [productId, ...prev];
      if (typeof window !== "undefined") {
        localStorage.setItem("clothy_wishlist", JSON.stringify(next));
      }
      setToast(
        exists
          ? lang === "ar"
            ? "تمت إزالة القطعة من المفضلة"
            : "Removed from favorites"
          : lang === "ar"
          ? "تمت إضافة القطعة إلى المفضلة ♥"
          : "Saved to favorites ♥"
      );
      setTimeout(() => setToast(""), 2000);
      return next;
    });
  }

  function getProductShareUrl(product: Product): string {
    if (typeof window === "undefined") return `https://clothy-store-kappa.vercel.app/?product=${product.id}`;
    return `${window.location.origin}/?product=${encodeURIComponent(product.id)}`;
  }

  async function copyProductShareLink(product: Product) {
    const url = getProductShareUrl(product);
    try {
      await navigator.clipboard.writeText(url);
    } catch {}
    setToast(lang === "ar" ? "تم نسخ رابط المنتج ✓" : "Product link copied ✓");
    setTimeout(() => setToast(""), 2400);
  }

  async function createAndShareStoryCard(product: Product, platformName: string) {
    setGeneratingStory(true);
    const shareUrl = getProductShareUrl(product);
    try {
      await navigator.clipboard?.writeText(shareUrl).catch(() => {});
      const canvas = document.createElement("canvas");
      canvas.width = 1080;
      canvas.height = 1920;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("no canvas");

      // Luxury obsidian gradient background
      const bg = ctx.createRadialGradient(540, 820, 80, 540, 960, 1180);
      bg.addColorStop(0, "#1d1a14");
      bg.addColorStop(0.55, "#0B0B0D");
      bg.addColorStop(1, "#050506");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 1080, 1920);

      // Gold outer border frame
      ctx.strokeStyle = "rgba(201,169,110,0.4)";
      ctx.lineWidth = 4;
      ctx.strokeRect(56, 56, 968, 1808);

      // Header branding
      ctx.fillStyle = "#C9A96E";
      ctx.font = "bold 54px Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillText("CLOTHY STORE", 540, 185);
      ctx.fillStyle = "rgba(244,239,230,0.55)";
      ctx.font = "28px Arial, sans-serif";
      ctx.fillText("LUXURY STREETWEAR", 540, 238);

      // Product photo frame
      const frameX = 110;
      const frameY = 300;
      const frameW = 860;
      const frameH = 1120;
      ctx.fillStyle = "#18181d";
      ctx.fillRect(frameX, frameY, frameW, frameH);

      if (product.images?.[0]) {
        try {
          const pImg = await new Promise<HTMLImageElement>((resolve, reject) => {
            const el = new Image();
            el.crossOrigin = "anonymous";
            el.onload = () => resolve(el);
            el.onerror = () => reject(new Error("img err"));
            el.src = product.images[0];
          });
          const scale = Math.max(frameW / pImg.naturalWidth, frameH / pImg.naturalHeight);
          const dw = pImg.naturalWidth * scale;
          const dh = pImg.naturalHeight * scale;
          ctx.save();
          ctx.beginPath();
          ctx.rect(frameX, frameY, frameW, frameH);
          ctx.clip();
          ctx.drawImage(pImg, frameX + (frameW - dw) / 2, frameY + (frameH - dh) / 2, dw, dh);
          ctx.restore();
        } catch {}
      }

      // Product title + price
      ctx.fillStyle = "#F4EFE6";
      ctx.font = "bold 48px Arial, sans-serif";
      const label = product.name.length > 28 ? product.name.slice(0, 26) + "..." : product.name;
      ctx.fillText(label, 540, 1525);

      ctx.fillStyle = "#C9A96E";
      ctx.font = "bold 56px Arial, sans-serif";
      ctx.fillText(formatMoney(product.price, product.id), 540, 1615);

      ctx.fillStyle = "rgba(244,239,230,0.7)";
      ctx.font = "28px Arial, sans-serif";
      ctx.fillText(shareUrl.replace(/^https?:\/\//, ""), 540, 1735);

      ctx.fillStyle = "#C9A96E";
      ctx.font = "bold 24px Arial, sans-serif";
      ctx.fillText("SHOP NOW", 540, 1795);

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), "image/png", 0.95)
      );

      if (blob) {
        const file = new File([blob], `clothy-story-${product.id}.png`, { type: "image/png" });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: product.name,
            text: `${product.name} — ${shareUrl}`
          });
          setToast(lang === "ar" ? "تم تجهيز بطاقة الستوري ونسخ الرابط ✓" : "Story card ready & link copied ✓");
          setTimeout(() => setToast(""), 2800);
          return;
        }
        const dlUrl = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = dlUrl;
        a.download = `clothy-story-${product.id}.png`;
        a.click();
        URL.revokeObjectURL(dlUrl);
      }

      setToast(
        lang === "ar"
          ? `تم حفظ بطاقة ستوري ${platformName} ونسخ الرابط ✓`
          : `${platformName} Story card saved & link copied ✓`
      );
      setTimeout(() => setToast(""), 3200);
    } catch {
      setToast(lang === "ar" ? "تم نسخ رابط المنتج ✓" : "Product link copied ✓");
      setTimeout(() => setToast(""), 2400);
    } finally {
      setGeneratingStory(false);
    }
  }

  function chooseCurrency(code: CurrencyCode) {
    setCurrency(code);
    setCurrOpen(false);
    setModalCurrOpen(false);
    setCartCurrOpen(false);
    if (typeof window !== "undefined") localStorage.setItem("clothy_curr", code);
  }

  function getUnitDisplayAmount(dzdAmount: number, productId?: string): number {
    if (currency === "DZD") return Math.round(dzdAmount);
    if (productId) {
      const custom = cfg.custom_currency_prices?.[productId]?.[currency];
      if (typeof custom === "number" && custom > 0) return custom;
    }
    const rate = cfg.currency_rates?.[currency] || 1;
    return Number((dzdAmount * rate).toFixed(2));
  }

  function formatMoney(dzdAmount: number, productId?: string): string {
    const val = getUnitDisplayAmount(dzdAmount, productId);
    if (currency === "DZD") {
      return `${Math.round(val).toLocaleString()} ${t.currency}`;
    }
    const sym = CURRENCIES.find((c) => c.code === currency)?.symbol || currency;
    return `${val.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${sym}`;
  }

  const filtered = cat === "ALL" ? products : products.filter((p) => p.category === cat);

  function openProduct(p: Product) {
    setSelected(p);
    setModalCurrOpen(false);
    setShareOpen(false);
    setImgIdx(0);
    setViewMode("2d");
    const firstAvail = (p.sizes || []).find((s) => !s.startsWith("!")) || "";
    setQty(1);
    setPieceSizes([firstAvail]);
    setFitPieceIdx(null);
    setFitResultMsg("");
    setDirectCheckout(false);
    setOrderDone(null);
    setError("");
  }

  function updateQtyWithPieces(nextQty: number) {
    const clamped = Math.max(1, Math.min(10, nextQty));
    setQty(clamped);
    const defaultSize =
      pieceSizes[0] || (selected?.sizes || []).find((s) => !s.startsWith("!")) || "";
    setPieceSizes((prev) => {
      if (clamped > prev.length) {
        return [...prev, ...Array(clamped - prev.length).fill(defaultSize)];
      }
      return prev.slice(0, clamped);
    });
  }

  function setPieceSizeAt(index: number, label: string) {
    setPieceSizes((prev) => prev.map((s, idx) => (idx === index ? label : s)));
  }

  function runFitRecommendation() {
    if (!selected || fitPieceIdx === null) return;
    const h = Number(fitHeight) || 175;
    const w = Number(fitWeight) || 75;
    const rec = recommendSizeForBody(h, w, fitPref, selected.sizes || []);
    if (rec) {
      setPieceSizeAt(fitPieceIdx, rec);
      setFitResultMsg(t.recommendedSizeMsg.replace("{size}", rec));
    }
  }

  function buildSelectedItemsForOrder(): CartItem[] {
    if (!selected) return [];
    const grouped: Record<string, number> = {};
    for (const sz of pieceSizes) {
      grouped[sz] = (grouped[sz] || 0) + 1;
    }
    return Object.entries(grouped).map(([sz, count]) => ({
      productId: selected.id,
      productName: selected.name,
      price: selected.price,
      image: selected.images?.[0] || "",
      size: sz,
      quantity: count
    }));
  }

  function handleAddToCart(e?: React.MouseEvent<HTMLButtonElement>) {
    if (!selected || !selected.in_stock) return;
    if (pieceSizes.some((s) => !s)) return setError(t.errSize);
    setError("");

    const thumb = selected.images?.[imgIdx] || selected.images?.[0] || "/logo.webp";
    const btnRect = e?.currentTarget?.getBoundingClientRect();
    const cartRect = cartBtnRef.current?.getBoundingClientRect();
    if (btnRect && cartRect) {
      const startX = btnRect.left + btnRect.width / 2 - 24;
      const startY = btnRect.top + btnRect.height / 2 - 24;
      const targetX = cartRect.left + cartRect.width / 2 - 24;
      const targetY = cartRect.top + cartRect.height / 2 - 24;
      const flyId = Date.now();
      setFlyingItem({
        id: flyId,
        img: thumb,
        startX,
        startY,
        dx: targetX - startX,
        dy: targetY - startY,
        active: false
      });
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setFlyingItem((prev) => (prev && prev.id === flyId ? { ...prev, active: true } : prev));
        });
      });
      setTimeout(() => {
        setCartPulse(true);
        setTimeout(() => setCartPulse(false), 650);
        setFlyingItem((prev) => (prev && prev.id === flyId ? null : prev));
      }, 620);
    } else {
      setCartPulse(true);
      setTimeout(() => setCartPulse(false), 650);
    }

    const toAdd = buildSelectedItemsForOrder();
    const next = [...cart];
    for (const item of toAdd) {
      const existingIdx = next.findIndex(
        (c) => c.productId === item.productId && c.size === item.size
      );
      if (existingIdx >= 0) {
        next[existingIdx] = {
          ...next[existingIdx],
          quantity: next[existingIdx].quantity + item.quantity
        };
      } else {
        next.push(item);
      }
    }
    persistCart(next);
    setSelected(null);
    setToast(t.addedToCart);
    setTimeout(() => setToast(""), 2400);
  }

  function updateCartQty(idx: number, delta: number) {
    const next = [...cart];
    const q = next[idx].quantity + delta;
    if (q <= 0) next.splice(idx, 1);
    else next[idx] = { ...next[idx], quantity: q };
    persistCart(next);
  }

  function getShippingFee(subtotal: number, w: string, type: "home" | "desk"): number {
    if (cfg.free_shipping_threshold > 0 && subtotal >= cfg.free_shipping_threshold) {
      return 0;
    }
    const rate = cfg.shipping_rates?.[w];
    if (!rate) return type === "home" ? 600 : 400;
    return type === "home" ? rate.home : rate.desk;
  }

  function computeTotals(subtotal: number) {
    const shipping = getShippingFee(subtotal, wilaya, deliveryType);
    const discPct = paymentMethod === "epay" && cfg.epay_enabled ? cfg.epay_discount_pct : 0;
    const discountAmount = Math.round((subtotal * discPct) / 100);
    const promoPct = appliedPromo ? appliedPromo.pct : 0;
    const promoAmount = Math.round((subtotal * promoPct) / 100);
    const finalTotal = Math.max(0, subtotal - discountAmount - promoAmount + shipping);
    return { shipping, discPct, discountAmount, promoPct, promoAmount, finalTotal };
  }

  async function handleReceiptUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingReceipt(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload-receipt", { method: "POST", body: fd });
      const data = await res.json();
      if (res.ok && data.url) setReceiptUrl(data.url);
    } finally {
      setUploadingReceipt(false);
      e.target.value = "";
    }
  }

  function copyRip() {
    if (!cfg.epay_rip) return;
    navigator.clipboard?.writeText(cfg.epay_rip);
    setRipCopied(true);
    setTimeout(() => setRipCopied(false), 2000);
  }

  async function handleApplyPromo() {
    const clean = promoCode.trim().toUpperCase();
    if (!clean) return;
    setCheckingPromo(true);
    setPromoErr("");
    try {
      const res = await fetch(`/api/promos?code=${encodeURIComponent(clean)}`);
      const data = await res.json();
      if (res.ok && data?.valid && typeof data.discount_pct === "number") {
        setAppliedPromo({ code: data.code, pct: data.discount_pct });
        setPromoCode(data.code);
      } else {
        setAppliedPromo(null);
        setPromoErr(t.promoInvalid);
      }
    } catch {
      setPromoErr(t.promoInvalid);
    } finally {
      setCheckingPromo(false);
    }
  }

  function removePromo() {
    setAppliedPromo(null);
    setPromoCode("");
    setPromoErr("");
  }

  async function handleVipSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!vipEmail.trim()) return;
    setVipSaving(true);
    try {
      const res = await fetch("/api/vip", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: vipEmail.trim(), lang })
      });
      if (res.ok) {
        setVipJoined(true);
        setVipEmail("");
      }
    } finally {
      setVipSaving(false);
    }
  }

  async function submitOrder(
    e: React.FormEvent,
    items: CartItem[],
    isCartOrder: boolean
  ) {
    e.preventDefault();
    if (items.length === 0) return;
    if (!name.trim() || !phone.trim() || !commune.trim()) return setError(t.errFields);
    setError("");
    setSubmitting(true);
    try {
      const subtotal = items.reduce((s, it) => s + it.price * it.quantity, 0);
      const { shipping, discPct, discountAmount, finalTotal } = computeTotals(subtotal);
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: name.trim(),
          phone: phone.trim(),
          wilaya,
          commune: commune.trim(),
          deliveryType,
          paymentMethod,
          discountPct: discPct,
          discountAmount,
          promoCode: appliedPromo?.code || "",
          receiptUrl,
          note: note.trim(),
          shippingFee: shipping,
          totalPrice: finalTotal,
          items: items.map((it) => ({
            productId: it.productId,
            productName: it.productName,
            size: it.size,
            quantity: it.quantity,
            price: it.price
          }))
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error");
      setOrderDone({ code: data.order_code, totalDzd: finalTotal });
      setNote("");
      setReceiptUrl("");
      setPromoCode("");
      setAppliedPromo(null);
      setPromoErr("");
      if (isCartOrder) persistCart([]);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error");
    } finally {
      setSubmitting(false);
    }
  }

  function renderCheckoutForm(items: CartItem[], isCartOrder: boolean) {
    const subtotal = items.reduce((s, it) => s + it.price * it.quantity, 0);
    const { shipping, discPct, discountAmount, promoPct, promoAmount, finalTotal } =
      computeTotals(subtotal);
    const homeFee = getShippingFee(subtotal, wilaya, "home");
    const deskFee = getShippingFee(subtotal, wilaya, "desk");

    return (
      <form onSubmit={(e) => submitOrder(e, items, isCartOrder)} className="space-y-3.5 pt-2">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t.fullName}
            className="w-full rounded-xl bg-[#1A1A20] border border-white/10 px-3.5 py-3 text-sm text-[#F4EFE6] placeholder:text-white/35 focus:border-[#C9A96E] outline-none"
          />
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder={t.phone}
            type="tel"
            className="w-full rounded-xl bg-[#1A1A20] border border-white/10 px-3.5 py-3 text-sm text-[#F4EFE6] placeholder:text-white/35 focus:border-[#C9A96E] outline-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <select
            value={wilaya}
            onChange={(e) => setWilaya(e.target.value)}
            className="w-full rounded-xl bg-[#1A1A20] border border-white/10 px-3.5 py-3 text-sm text-[#F4EFE6] focus:border-[#C9A96E] outline-none"
          >
            {WILAYAS.map((w) => (
              <option key={w} value={w} className="bg-[#121216]">
                {w}
              </option>
            ))}
          </select>
          <input
            value={commune}
            onChange={(e) => setCommune(e.target.value)}
            placeholder={t.commune}
            className="w-full rounded-xl bg-[#1A1A20] border border-white/10 px-3.5 py-3 text-sm text-[#F4EFE6] placeholder:text-white/35 focus:border-[#C9A96E] outline-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => setDeliveryType("home")}
            className={`py-2.5 px-2 rounded-xl text-xs font-medium border transition ${
              deliveryType === "home"
                ? "border-[#C9A96E] bg-[#C9A96E]/15 text-[#C9A96E]"
                : "border-white/10 text-white/60"
            }`}
          >
            {t.homeDelivery} ({homeFee === 0 ? t.free : formatMoney(homeFee)})
          </button>
          <button
            type="button"
            onClick={() => setDeliveryType("desk")}
            className={`py-2.5 px-2 rounded-xl text-xs font-medium border transition ${
              deliveryType === "desk"
                ? "border-[#C9A96E] bg-[#C9A96E]/15 text-[#C9A96E]"
                : "border-white/10 text-white/60"
            }`}
          >
            {t.deskDelivery} ({deskFee === 0 ? t.free : formatMoney(deskFee)})
          </button>
        </div>

        {cfg.epay_enabled && (
          <div className="space-y-2">
            <label className="block text-xs text-[#F4EFE6]/65">{t.paymentMethod}</label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setPaymentMethod("cod")}
                className={`py-2.5 px-2 rounded-xl text-xs font-medium border transition ${
                  paymentMethod === "cod"
                    ? "border-[#C9A96E] bg-[#C9A96E]/15 text-[#C9A96E]"
                    : "border-white/10 text-white/60"
                }`}
              >
                {t.payCod}
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod("epay")}
                className={`py-2.5 px-2 rounded-xl text-xs font-medium border transition flex items-center justify-center gap-1.5 ${
                  paymentMethod === "epay"
                    ? "border-[#C9A96E] bg-[#C9A96E]/15 text-[#C9A96E]"
                    : "border-white/10 text-white/60"
                }`}
              >
                <span>{t.payEpay}</span>
                {cfg.epay_discount_pct > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">
                    -{cfg.epay_discount_pct}%
                  </span>
                )}
              </button>
            </div>

            {paymentMethod === "epay" && (
              <div className="rounded-2xl bg-[#1A1A20] border border-[#C9A96E]/30 p-3.5 space-y-2.5 text-xs">
                {cfg.epay_rip && (
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] text-[#F4EFE6]/60">{t.ripLabel}</p>
                      <p className="font-bold text-[#C9A96E] truncate font-[family-name:var(--font-sans-lux)]">
                        {cfg.epay_rip}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={copyRip}
                      className="px-3 py-1.5 rounded-lg bg-[#C9A96E]/15 border border-[#C9A96E]/30 text-[#C9A96E] font-bold shrink-0"
                    >
                      {ripCopied ? t.copied : t.copyRip}
                    </button>
                  </div>
                )}
                <label className="flex items-center justify-center gap-2 py-2 px-3 rounded-xl border border-dashed border-[#C9A96E]/40 text-[#C9A96E] cursor-pointer hover:bg-[#C9A96E]/5">
                  <span>
                    {uploadingReceipt
                      ? t.uploadingReceipt
                      : receiptUrl
                      ? t.receiptUploaded
                      : t.uploadReceipt}
                  </span>
                  <input type="file" accept="image/*" onChange={handleReceiptUpload} className="hidden" />
                </label>
              </div>
            )}
          </div>
        )}

        {/* Active Influencer Promo Code Input */}
        <div className="space-y-1.5">
          {appliedPromo ? (
            <div className="flex items-center justify-between rounded-xl bg-emerald-500/10 border border-emerald-500/35 px-3.5 py-2.5 text-xs">
              <span className="font-bold text-emerald-300">
                ✓ {appliedPromo.code} — {t.promoApplied.replace("{pct}", String(appliedPromo.pct))}
              </span>
              <button
                type="button"
                onClick={removePromo}
                className="text-[11px] text-white/60 hover:text-red-300 underline"
              >
                {t.promoRemove}
              </button>
            </div>
          ) : (
            <div className="flex gap-2">
              <input
                value={promoCode}
                onChange={(e) => {
                  setPromoCode(e.target.value.toUpperCase());
                  if (promoErr) setPromoErr("");
                }}
                placeholder={t.promoPlaceholder}
                dir="ltr"
                className="flex-1 rounded-xl bg-[#1A1A20] border border-white/10 px-3.5 py-2.5 text-xs tracking-wider uppercase text-[#F4EFE6] placeholder:text-white/35 focus:border-[#C9A96E] outline-none font-[family-name:var(--font-sans-lux)]"
              />
              <button
                type="button"
                disabled={checkingPromo || !promoCode.trim()}
                onClick={handleApplyPromo}
                className="px-4 py-2.5 rounded-xl bg-[#1A1A20] border border-[#C9A96E]/40 text-[#C9A96E] text-xs font-bold hover:bg-[#C9A96E]/15 transition shrink-0 disabled:opacity-45"
              >
                {checkingPromo ? "..." : t.promoApply}
              </button>
            </div>
          )}
          {promoErr && <p className="text-[11px] text-red-400 px-1">{promoErr}</p>}
        </div>

        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder={t.notePlaceholder}
          rows={2}
          className="w-full rounded-xl bg-[#1A1A20] border border-white/10 px-3.5 py-2.5 text-sm text-[#F4EFE6] placeholder:text-white/35 focus:border-[#C9A96E] outline-none"
        />

        <div className="rounded-2xl bg-[#1A1A20] border border-white/10 p-3.5 space-y-1.5 text-xs">
          <div className="flex justify-between text-[#F4EFE6]/70">
            <span>{t.subtotal}</span>
            <span>{formatMoney(subtotal)}</span>
          </div>
          <div className="flex justify-between text-[#F4EFE6]/70">
            <span>{t.shippingFee}</span>
            <span className={shipping === 0 ? "text-emerald-400 font-bold" : ""}>
              {shipping === 0 ? t.free : formatMoney(shipping)}
            </span>
          </div>
          {discountAmount > 0 && (
            <div className="flex justify-between text-emerald-400">
              <span>{t.epayDiscount} (-{discPct}%)</span>
              <span>-{formatMoney(discountAmount)}</span>
            </div>
          )}
          {promoAmount > 0 && appliedPromo && (
            <div className="flex justify-between text-emerald-400">
              <span>{t.promoDiscount} ({appliedPromo.code} -{promoPct}%)</span>
              <span>-{formatMoney(promoAmount)}</span>
            </div>
          )}
          <div className="flex justify-between pt-1.5 border-t border-white/10 text-sm font-bold text-[#C9A96E]">
            <span>{t.finalTotal}</span>
            <span>{formatMoney(finalTotal)}</span>
          </div>
        </div>

        {error && <p className="text-xs text-red-400 text-center">{error}</p>}

        <button
          type="submit"
          disabled={submitting || uploadingReceipt}
          className="w-full py-3.5 rounded-full bg-[#C9A96E] text-[#0B0B0D] font-bold text-sm shadow-[0_8px_28px_rgba(201,169,110,0.3)] hover:bg-[#d8ba82] transition disabled:opacity-50"
        >
          {submitting ? t.submitting : `${t.confirmOrder} — ${formatMoney(finalTotal)}`}
        </button>
      </form>
    );
  }

  const imgs = selected?.images?.length ? selected.images : [];
  const cartCount = cart.reduce((s, it) => s + it.quantity, 0);
  const cartSubtotal = cart.reduce((s, it) => s + it.price * it.quantity, 0);
  const freeThreshold = cfg.free_shipping_threshold || 0;
  const remainingForFree = Math.max(0, freeThreshold - cartSubtotal);
  const freeProgress = freeThreshold > 0 ? Math.min(100, Math.round((cartSubtotal / freeThreshold) * 100)) : 0;

  return (
    <div dir={curLangObj.dir} className="min-h-screen bg-[#0B0B0D] text-[#F4EFE6]">
      {flyingItem && (
        <div
          style={{
            position: "fixed",
            left: flyingItem.startX,
            top: flyingItem.startY,
            width: 48,
            height: 48,
            zIndex: 90,
            pointerEvents: "none",
            transform: flyingItem.active
              ? `translate(${flyingItem.dx}px, ${flyingItem.dy}px) scale(0.28)`
              : "translate(0px, 0px) scale(1.05)",
            opacity: flyingItem.active ? 0.2 : 1,
            transition: "transform 0.6s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.6s ease"
          }}
          className="rounded-full overflow-hidden border-2 border-[#C9A96E] shadow-[0_0_24px_rgba(201,169,110,0.85)] bg-[#141418]"
        >
          <img src={flyingItem.img} alt="" className="w-full h-full object-cover" />
        </div>
      )}

      {wishlistOpen && (
        <div
          className="fixed inset-0 z-[70] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setWishlistOpen(false)}
        >
          <div
            className="w-full max-w-md max-h-[82vh] overflow-y-auto rounded-3xl bg-[#121216] border border-[#C9A96E]/35 p-5 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#C9A96E]">
                ♥ {lang === "ar" ? "المفضلة" : "Favorites"} ({wishlistIds.length})
              </h3>
              <button
                type="button"
                onClick={() => setWishlistOpen(false)}
                className="w-7 h-7 rounded-full bg-white/10 text-white/80 text-xs flex items-center justify-center"
              >
                ✕
              </button>
            </div>

            {wishlistIds.length === 0 ? (
              <p className="text-xs text-white/50 text-center py-8">
                {lang === "ar"
                  ? "لا توجد قطع في المفضلة بعد — افتح أي قطعة واضغط على القلب لحفظها هنا."
                  : "No saved pieces yet — open any piece and tap the heart icon."}
              </p>
            ) : (
              <div className="space-y-2.5">
                {products
                  .filter((p) => wishlistIds.includes(p.id))
                  .map((p) => (
                    <div
                      key={p.id}
                      onClick={() => {
                        setWishlistOpen(false);
                        openProduct(p);
                      }}
                      className="flex items-center gap-3 p-2.5 rounded-2xl bg-[#1A1A20] border border-white/10 hover:border-[#C9A96E]/45 cursor-pointer transition"
                    >
                      {p.images?.[0] && (
                        <img
                          src={p.images[0]}
                          alt={p.name}
                          className="w-12 h-14 rounded-xl object-cover shrink-0"
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <p dir="auto" className="text-xs font-bold text-[#F4EFE6] truncate">
                          {p.name}
                        </p>
                        <p className="text-xs font-bold text-[#C9A96E] mt-0.5 font-[family-name:var(--font-sans-lux)]">
                          {formatMoney(p.price, p.id)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleWishlist(p.id);
                        }}
                        className="w-7 h-7 rounded-full bg-white/5 hover:bg-red-500/20 text-white/60 hover:text-red-300 text-xs flex items-center justify-center shrink-0"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>
      )}

      {notifyTarget && (
        <div
          className="fixed inset-0 z-[70] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setNotifyTarget(null)}
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-[#121216] border border-[#C9A96E]/35 p-5 space-y-3.5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[10px] tracking-[0.18em] text-[#C9A96E] uppercase font-[family-name:var(--font-sans-lux)]">
                  Notify Me
                </p>
                <h3 dir="auto" className="text-sm font-bold text-[#F4EFE6] mt-0.5">
                  {notifyTarget.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setNotifyTarget(null)}
                className="w-7 h-7 rounded-full bg-white/10 text-white/80 text-xs flex items-center justify-center"
              >
                ✕
              </button>
            </div>
            <p className="text-xs text-[#F4EFE6]/65 leading-relaxed">
              {lang === "ar"
                ? "اكتب بريدك الإلكتروني وسنرسل لك إشعاراً فور عودة هذه القطعة للمتوفر."
                : "Leave your email and we'll notify you as soon as this piece is back in stock."}
            </p>
            <form onSubmit={(e) => submitRestockAlert(notifyTarget, e)} className="space-y-2.5">
              <input
                type="email"
                required
                value={notifyEmail}
                onChange={(e) => setNotifyEmail(e.target.value)}
                placeholder="email@example.com"
                dir="ltr"
                className="w-full rounded-xl bg-[#1A1A20] border border-white/15 px-3.5 py-2.5 text-sm text-[#F4EFE6] placeholder:text-white/35 focus:border-[#C9A96E] outline-none"
              />
              <button
                type="submit"
                disabled={notifySaving}
                className="w-full py-2.5 rounded-full bg-[#C9A96E] text-[#0B0B0D] text-xs font-bold disabled:opacity-60"
              >
                {notifySaving
                  ? "..."
                  : lang === "ar"
                  ? "أعلمني فور التوفر"
                  : "Notify Me When Available"}
              </button>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] px-5 py-2.5 rounded-full bg-[#C9A96E] text-[#0B0B0D] text-xs font-bold shadow-2xl animate-fade-up">
          {toast}
        </div>
      )}

      <div className="bg-[#121216] border-b border-[#C9A96E]/15 overflow-hidden py-2" dir="ltr">
        <div className="animate-marquee text-[11px] font-medium tracking-wider text-[#C9A96E]/90 whitespace-nowrap">
          <span className="mx-7">{t.marquee}</span>
          <span className="mx-7">{t.marquee}</span>
          <span className="mx-7">{t.marquee}</span>
          <span className="mx-7">{t.marquee}</span>
        </div>
      </div>

      {/* Sticky Glass Header */}
      <header className="sticky top-0 z-30 backdrop-blur-md bg-[#0B0B0D]/90 border-b border-[#C9A96E]/20">
        {/* Mobile-Only Compact 2-Row Header (zero overlap between brand C and currency/lang pills) */}
        <div className="sm:hidden px-3.5 pt-2.5 pb-2 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <a href="#" className="flex items-center gap-1.5 whitespace-nowrap shrink-0" dir="ltr">
              <img
                src="/logo.webp"
                alt="C"
                className="w-7 h-7 object-contain drop-shadow-[0_0_10px_rgba(201,169,110,0.45)]"
              />
              <span className="text-sm font-semibold tracking-[0.18em] text-[#F4EFE6] uppercase font-[family-name:var(--font-serif-lux)]">
                CLOTHY STORE
              </span>
            </a>

            <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setWishlistOpen(true)}
              aria-label="Favorites"
              className="relative inline-flex items-center gap-1 px-2 py-1.5 rounded-xl bg-[#141418] border border-white/15 text-xs text-[#C9A96E] shrink-0"
            >
              <span>{wishlistIds.length > 0 ? "♥" : "♡"}</span>
              {wishlistIds.length > 0 && (
                <span className="text-[10px] font-bold font-[family-name:var(--font-sans-lux)]">
                  {wishlistIds.length}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                setOrderDone(null);
                setError("");
                setCartOpen(true);
              }}
              className={`relative inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#141418] border text-xs font-bold text-[#C9A96E] shrink-0 transition-all duration-300 ${
                cartPulse
                  ? "scale-110 border-[#C9A96E] bg-[#C9A96E]/25"
                  : "border-[#C9A96E]/35"
              }`}
            >
              <span aria-hidden="true">🛍</span>
              {cartCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-[#C9A96E] text-[#0B0B0D] text-[10px] font-extrabold font-[family-name:var(--font-sans-lux)]">
                  {cartCount}
                </span>
              )}
            </button>
            </div>
          </div>

          <div className="flex items-center justify-center gap-2">
            <a
              href="/track"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#141418] border border-white/10 text-[10px] font-medium text-[#F4EFE6]/80 whitespace-nowrap"
            >
              <span>📦</span>
              <span>{t.trackOrderNav}</span>
            </a>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setCurrOpen((o) => !o);
                  setLangOpen(false);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#141418] border border-white/15 text-[10px] font-bold text-[#F4EFE6]/85 font-[family-name:var(--font-sans-lux)]"
              >
                <span>{currency}</span>
                <span className="text-[8px] opacity-75">▾</span>
              </button>
              {currOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setCurrOpen(false)} />
                  <div className="absolute top-8 left-1/2 -translate-x-1/2 z-50 w-40 rounded-2xl bg-[#141418]/98 backdrop-blur-md border border-[#C9A96E]/30 shadow-2xl p-1.5 space-y-0.5">
                    {CURRENCIES.map((c) => (
                      <button
                        key={c.code}
                        type="button"
                        onClick={() => chooseCurrency(c.code)}
                        className={`w-full flex items-center justify-between px-3 py-1.5 rounded-xl text-xs font-medium transition ${
                          currency === c.code
                            ? "bg-[#C9A96E] text-[#0B0B0D] font-bold"
                            : "text-[#F4EFE6]/80 hover:bg-white/5"
                        }`}
                      >
                        <span>{c.code}</span>
                        <span className="text-[10px] opacity-75">{c.symbol}</span>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setLangOpen((o) => !o);
                  setCurrOpen(false);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#141418] border border-[#C9A96E]/35 text-[10px] font-bold text-[#C9A96E] font-[family-name:var(--font-sans-lux)]"
              >
                <span aria-hidden="true">🌐</span>
                <span>{curLangObj.short}</span>
                <span className="text-[8px] opacity-75">▾</span>
              </button>
              {langOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setLangOpen(false)} />
                  <div className="absolute top-8 left-1/2 -translate-x-1/2 z-50 w-40 rounded-2xl bg-[#141418]/98 backdrop-blur-md border border-[#C9A96E]/30 shadow-2xl p-1.5 space-y-0.5">
                    {LANGUAGES.map((item) => (
                      <button
                        key={item.code}
                        type="button"
                        onClick={() => chooseLang(item.code)}
                        className={`w-full flex items-center justify-between px-3 py-1.5 rounded-xl text-xs font-medium transition ${
                          lang === item.code
                            ? "bg-[#C9A96E] text-[#0B0B0D] font-bold"
                            : "text-[#F4EFE6]/80 hover:bg-white/5"
                        }`}
                      >
                        <span>{item.label}</span>
                        <span className="text-[10px] opacity-70 font-[family-name:var(--font-sans-lux)]">
                          {item.short}
                        </span>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Desktop Header — 100% Unchanged */}
        <div className="hidden sm:grid w-full max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 py-3.5 grid-cols-3 items-center">
          <div className="flex items-center gap-2.5">
            <button
              ref={cartBtnRef}
              type="button"
              onClick={() => {
                setOrderDone(null);
                setError("");
                setCartOpen(true);
              }}
              className={`relative inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#141418] border text-xs font-bold text-[#C9A96E] hover:bg-[#C9A96E]/15 transition-all duration-300 ${
                cartPulse
                  ? "scale-125 border-[#C9A96E] bg-[#C9A96E]/25 shadow-[0_0_22px_rgba(201,169,110,0.85)]"
                  : "border-[#C9A96E]/35"
              }`}
            >
              <span aria-hidden="true">🛍</span>
              {cartCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-[#C9A96E] text-[#0B0B0D] text-[10px] font-extrabold font-[family-name:var(--font-sans-lux)]">
                  {cartCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setWishlistOpen(true)}
              aria-label="Favorites"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#141418] border border-white/15 text-xs font-bold text-[#C9A96E] hover:border-[#C9A96E]/45 transition"
            >
              <span>{wishlistIds.length > 0 ? "♥" : "♡"}</span>
              {wishlistIds.length > 0 && (
                <span className="text-[11px] font-[family-name:var(--font-sans-lux)]">
                  {wishlistIds.length}
                </span>
              )}
            </button>

            <a
              href="/track"
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#141418] border border-white/10 text-xs font-medium text-[#F4EFE6]/80 hover:border-[#C9A96E]/40 hover:text-[#C9A96E] transition"
            >
              <span>📦</span>
              <span>{t.trackOrderNav}</span>
            </a>
          </div>

          <a href="#" className="flex items-center justify-center gap-2.5 whitespace-nowrap" dir="ltr">
            <img
              src="/logo.webp"
              alt="C"
              className="w-8 h-8 sm:w-9 sm:h-9 object-contain drop-shadow-[0_0_12px_rgba(201,169,110,0.45)]"
            />
            <span className="text-base sm:text-xl lg:text-2xl font-semibold tracking-[0.22em] text-[#F4EFE6] uppercase font-[family-name:var(--font-serif-lux)]">
              CLOTHY STORE
            </span>
          </a>

          <div className="flex items-center justify-end gap-2">
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setCurrOpen((o) => !o);
                  setLangOpen(false);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#141418] border border-white/15 text-[11px] font-bold text-[#F4EFE6]/85 hover:border-[#C9A96E]/40 hover:text-[#C9A96E] transition font-[family-name:var(--font-sans-lux)]"
              >
                <span>{currency}</span>
                <span className="text-[9px] opacity-75">▾</span>
              </button>

              {currOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setCurrOpen(false)} />
                  <div
                    className={`absolute top-11 ${
                      isRtl ? "left-0" : "right-0"
                    } z-50 w-44 rounded-2xl bg-[#141418]/95 backdrop-blur-md border border-[#C9A96E]/30 shadow-2xl p-1.5 space-y-0.5`}
                  >
                    {CURRENCIES.map((c) => (
                      <button
                        key={c.code}
                        type="button"
                        onClick={() => chooseCurrency(c.code)}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition ${
                          currency === c.code
                            ? "bg-[#C9A96E] text-[#0B0B0D] font-bold"
                            : "text-[#F4EFE6]/80 hover:bg-white/5"
                        }`}
                      >
                        <span>{c.code}</span>
                        <span className="text-[10px] opacity-75">{c.symbol}</span>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setLangOpen((o) => !o);
                  setCurrOpen(false);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#141418] border border-[#C9A96E]/35 text-[11px] font-bold text-[#C9A96E] hover:bg-[#C9A96E]/15 transition font-[family-name:var(--font-sans-lux)]"
              >
                <span aria-hidden="true">🌐</span>
                <span>{curLangObj.short}</span>
                <span className="text-[9px] opacity-75">▾</span>
              </button>

              {langOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setLangOpen(false)} />
                  <div
                    className={`absolute top-11 ${
                      isRtl ? "left-0" : "right-0"
                    } z-50 w-44 rounded-2xl bg-[#141418]/95 backdrop-blur-md border border-[#C9A96E]/30 shadow-2xl p-1.5 space-y-0.5`}
                  >
                    {LANGUAGES.map((item) => (
                      <button
                        key={item.code}
                        type="button"
                        onClick={() => chooseLang(item.code)}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition ${
                          lang === item.code
                            ? "bg-[#C9A96E] text-[#0B0B0D] font-bold"
                            : "text-[#F4EFE6]/80 hover:bg-white/5"
                        }`}
                      >
                        <span>{item.label}</span>
                        <span className="text-[10px] opacity-70 font-[family-name:var(--font-sans-lux)]">
                          {item.short}
                        </span>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Luxury Editorial Hero + 4 Seasonal Glass Mannequins Showcase */}
      <section className="relative flex flex-col items-center justify-center overflow-hidden border-b border-white/5 px-4 pt-12 pb-8 sm:pt-16 sm:pb-10">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_rgba(201,169,110,0.14)_0%,_rgba(11,11,13,1)_70%)] pointer-events-none" />
        <img
          src="/logo.webp"
          alt=""
          aria-hidden="true"
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-72 sm:w-96 lg:w-[460px] opacity-[0.045] pointer-events-none select-none"
        />

        <div className="relative z-10 w-full max-w-5xl mx-auto text-center space-y-5">
          <div className="space-y-1.5" dir="ltr">
            <div className="animate-swoosh-left flex items-center justify-center">
              <img
                src="/logo.webp"
                alt="C"
                className="w-12 h-12 sm:w-16 sm:h-16 lg:w-20 lg:h-20 object-contain -mr-1 sm:-mr-1.5 drop-shadow-[0_0_24px_rgba(201,169,110,0.5)]"
              />
              <span className="text-5xl sm:text-7xl lg:text-8xl font-semibold tracking-[0.22em] text-[#F4EFE6] uppercase font-[family-name:var(--font-serif-lux)]">
                LOTHY
              </span>
            </div>
            <div className="animate-swoosh-right">
              <span className="inline-block text-xs sm:text-sm lg:text-base font-semibold tracking-[0.58em] text-[#C9A96E] uppercase font-[family-name:var(--font-serif-lux)]">
                STORE
              </span>
            </div>
          </div>

          <div className="animate-appear-void space-y-3 pt-1">
            <h1 className="text-2xl sm:text-4xl lg:text-5xl font-bold text-[#F4EFE6]/95 leading-snug">
              {t.heroTitle}
            </h1>
            <p className="text-xs sm:text-sm lg:text-base text-[#F4EFE6]/60 max-w-lg mx-auto leading-relaxed">
              {t.heroSubtitle}
            </p>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <a
                href="#collection"
                className="inline-flex items-center gap-2.5 px-7 py-3 rounded-full bg-[#C9A96E] text-[#0B0B0D] text-xs sm:text-sm font-bold tracking-wide shadow-[0_12px_32px_rgba(201,169,110,0.28)] hover:bg-[#d8ba82] active:scale-[0.98] transition"
              >
                <span>{t.heroCta}</span>
                <span aria-hidden="true">↓</span>
              </a>
              <a
                href="/track"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#141418]/90 border border-[#C9A96E]/35 text-[#C9A96E] text-xs sm:text-sm font-bold hover:bg-[#C9A96E]/15 transition"
              >
                <span>📦</span>
                <span>{t.trackOrderNav}</span>
              </a>
            </div>

            {/* Interactive Lookbook Carousel (Try the Look) */}
            <LookbookCarousel
              looks={lookbook}
              products={products}
              formatMoney={formatMoney}
              onOpenProduct={(p) => openProduct(p as Product)}
              isRtl={isRtl}
            />
          </div>
        </div>
      </section>

      {/* Full-Width Widescreen Collection Section (Shifted cleanly below the 4 Seasonal Mannequins) */}
      <main id="collection" className="w-full max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 pt-11 pb-16">
        <div className="flex items-center justify-between gap-3 mb-7">
          <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
            <button
              onClick={() => setCat("ALL")}
              className={`px-5 py-2 rounded-full text-xs sm:text-sm font-medium whitespace-nowrap transition-all duration-300 ${
                cat === "ALL"
                  ? "bg-[#C9A96E] text-[#0B0B0D] shadow-[0_0_20px_rgba(201,169,110,0.25)]"
                  : "bg-[#141418] text-[#F4EFE6]/70 border border-white/10 hover:border-[#C9A96E]/40"
              }`}
            >
              {t.all}
            </button>
            {cfg.categories.map((c) => (
              <button
                key={c}
                onClick={() => setCat(c)}
                className={`px-5 py-2 rounded-full text-xs sm:text-sm font-medium whitespace-nowrap transition-all duration-300 ${
                  cat === c
                    ? "bg-[#C9A96E] text-[#0B0B0D] shadow-[0_0_20px_rgba(201,169,110,0.25)]"
                    : "bg-[#141418] text-[#F4EFE6]/70 border border-white/10 hover:border-[#C9A96E]/40"
                }`}
              >
                {c}
              </button>
            ))}
          </div>
          <span className="text-xs text-[#F4EFE6]/45 whitespace-nowrap font-[family-name:var(--font-sans-lux)]">
            {filtered.length} {t.pieces}
          </span>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 lg:gap-x-6 gap-y-8">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="space-y-2.5 animate-pulse">
                <div className="aspect-[3/4] rounded-2xl bg-[#141418]" />
                <div className="h-3.5 w-2/3 rounded bg-[#141418]" />
                <div className="h-3 w-1/3 rounded bg-[#141418]" />
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20 rounded-3xl border border-white/5 bg-[#121216]/60">
            <img src="/logo.webp" alt="" className="w-12 h-12 mx-auto opacity-30 mb-3" />
            <p className="text-sm text-[#F4EFE6]/50">{t.emptyCat}</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-3.5 sm:gap-x-5 lg:gap-x-6 gap-y-8 lg:gap-y-10">
            {filtered.map((p, idx) => {
              const isFeatured = idx % 3 === 2;
              const lim = limitedMap[p.id];
              const isLimited = lim?.enabled === true;
              return (
                <div
                  key={p.id}
                  onClick={() => openProduct(p)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") openProduct(p);
                  }}
                  className="group text-start focus:outline-none animate-fade-up col-span-1 cursor-pointer"
                >
                  <div className="relative overflow-hidden rounded-2xl bg-[#141418] aspect-[3/4]">
                    {p.images?.[0] ? (
                      <img
                        src={p.images[0]}
                        alt={p.name}
                        className={`w-full h-full object-cover transition duration-700 group-hover:scale-105 ${
                          !p.in_stock ? "opacity-45 grayscale-[35%]" : ""
                        }`}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-white/20 text-xs">
                        {t.noImage}
                      </div>
                    )}

                    <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent opacity-60 group-hover:opacity-40 transition" />

                    {isLimited && (
                      <span
                        dir="ltr"
                        className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-[#0B0B0D]/80 backdrop-blur-md border border-[#C9A96E]/60 text-[9px] font-bold tracking-[0.12em] text-[#C9A96E] uppercase font-[family-name:var(--font-sans-lux)] shadow-lg"
                      >
                        LIMITED{lim.count > 0 ? ` • ${lim.count}` : ""}
                      </span>
                    )}

                    {isFeatured && p.in_stock && !isLimited && (
                      <span className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-full bg-[#0B0B0D]/75 backdrop-blur-md border border-[#C9A96E]/35 text-[9px] tracking-[0.14em] text-[#C9A96E] uppercase font-[family-name:var(--font-sans-lux)]">
                        {t.featured}
                      </span>
                    )}

                    {!p.in_stock && (
                      <>
                        <span className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-full bg-red-600/95 text-white text-[9px] sm:text-[10px] font-bold tracking-wider uppercase shadow-lg">
                          SOLD OUT
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setNotifyEmail("");
                            setNotifyTarget(p);
                          }}
                          className="absolute bottom-2.5 inset-x-2.5 py-1.5 px-2.5 rounded-full bg-[#0B0B0D]/88 hover:bg-[#C9A96E] hover:text-[#0B0B0D] border border-[#C9A96E]/60 text-[#C9A96E] text-[10px] sm:text-[11px] font-bold backdrop-blur-md transition shadow-lg"
                        >
                          {notifyDoneIds[p.id]
                            ? lang === "ar"
                              ? "✓ سيتم إشعارك"
                              : "✓ Notified"
                            : lang === "ar"
                            ? "أعلمني عند التوفر"
                            : "Notify Me"}
                        </button>
                      </>
                    )}

                    {p.in_stock && p.images?.length > 1 && (
                      <span className="absolute bottom-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-black/60 backdrop-blur-md text-[10px] text-[#F4EFE6]/90 font-[family-name:var(--font-sans-lux)]">
                        1 / {p.images.length}
                      </span>
                    )}
                  </div>

                  <div className="pt-2.5 sm:pt-3 px-0.5 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-0.5 sm:gap-2">
                    <h2
                      dir="auto"
                      className="text-xs sm:text-base font-medium text-[#F4EFE6] truncate group-hover:text-[#C9A96E] transition"
                    >
                      {p.name}
                    </h2>
                    <p
                      onClick={(e) => {
                        e.stopPropagation();
                        setCurrOpen((o) => !o);
                      }}
                      className="text-xs sm:text-base font-bold text-[#C9A96E] whitespace-nowrap font-[family-name:var(--font-sans-lux)] hover:underline"
                    >
                      {formatMoney(p.price, p.id)}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <section className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-2xl bg-[#121216] border border-white/5 p-5 flex items-center gap-4">
            <span className="w-11 h-11 rounded-full bg-[#C9A96E]/10 border border-[#C9A96E]/25 flex items-center justify-center text-[#C9A96E] text-base font-bold shrink-0">
              ⚡
            </span>
            <div>
              <p className="text-xs sm:text-sm font-bold text-[#F4EFE6]">{t.trust1Title}</p>
              <p className="text-[11px] sm:text-xs text-[#F4EFE6]/55 mt-0.5">{t.trust1Sub}</p>
            </div>
          </div>
          <div className="rounded-2xl bg-[#121216] border border-white/5 p-5 flex items-center gap-4">
            <span className="w-11 h-11 rounded-full bg-[#C9A96E]/10 border border-[#C9A96E]/25 flex items-center justify-center text-[#C9A96E] text-base shrink-0">
              ✓
            </span>
            <div>
              <p className="text-xs sm:text-sm font-bold text-[#F4EFE6]">{t.trust2Title}</p>
              <p className="text-[11px] sm:text-xs text-[#F4EFE6]/55 mt-0.5">
                {t.trust2Sub}
                {cfg.epay_enabled && cfg.epay_discount_pct > 0 ? ` (-${cfg.epay_discount_pct}%)` : ""}
              </p>
            </div>
          </div>
          <div className="rounded-2xl bg-[#121216] border border-white/5 p-5 flex items-center gap-4">
            <span className="w-11 h-11 rounded-full bg-[#C9A96E]/10 border border-[#C9A96E]/25 flex items-center justify-center text-[#C9A96E] text-base shrink-0">
              ★
            </span>
            <div>
              <p className="text-xs sm:text-sm font-bold text-[#F4EFE6]">{t.trust3Title}</p>
              <p className="text-[11px] sm:text-xs text-[#F4EFE6]/55 mt-0.5">{t.trust3Sub}</p>
            </div>
          </div>
        </section>

        <section className="mt-10 rounded-3xl bg-gradient-to-br from-[#15151B] via-[#121216] to-[#17140E] border border-[#C9A96E]/25 p-6 sm:p-10 text-center space-y-3">
          <span className="inline-block px-3 py-0.5 rounded-full bg-[#C9A96E]/15 text-[#C9A96E] text-[10px] tracking-[0.2em] uppercase font-[family-name:var(--font-sans-lux)]">
            VIP ACCESS
          </span>
          <h2 className="text-lg sm:text-2xl font-bold text-[#F4EFE6]">{t.vipTitle}</h2>
          <p className="text-xs sm:text-sm text-[#F4EFE6]/60 max-w-lg mx-auto leading-relaxed">
            {t.vipSubtitle}
          </p>
          {vipJoined ? (
            <p className="text-xs sm:text-sm font-bold text-emerald-400 pt-1">{t.vipSuccess}</p>
          ) : (
            <form
              onSubmit={handleVipSubmit}
              className="max-w-md mx-auto pt-2 flex flex-col sm:flex-row gap-2"
            >
              <input
                type="email"
                value={vipEmail}
                onChange={(e) => setVipEmail(e.target.value)}
                placeholder={t.vipPlaceholder}
                dir="ltr"
                className="flex-1 rounded-full bg-[#0B0B0D]/80 border border-white/15 px-4 py-3 text-xs text-[#F4EFE6] placeholder:text-white/35 focus:border-[#C9A96E] outline-none"
              />
              <button
                type="submit"
                disabled={vipSaving}
                className="px-6 py-3 rounded-full bg-[#C9A96E] text-[#0B0B0D] text-xs font-bold hover:bg-[#d8ba82] transition disabled:opacity-50"
              >
                {t.vipBtn}
              </button>
            </form>
          )}
        </section>
      </main>

      <footer className="border-t border-[#C9A96E]/15 py-9 text-center space-y-2">
        <img src="/logo.webp" alt="CLOTHY" className="w-8 h-8 mx-auto opacity-85" />
        <p className="text-sm tracking-[0.24em] text-[#C9A96E] uppercase font-semibold font-[family-name:var(--font-serif-lux)]">
          CLOTHY STORE
        </p>
        <p className="text-[11px] text-[#F4EFE6]/45">{t.footerSub}</p>
        <div className="pt-1">
          <a
            href="/track"
            className="inline-block text-xs text-[#C9A96E]/85 hover:text-[#C9A96E] underline underline-offset-4"
          >
            📦 {t.trackOrderNav}
          </a>
        </div>
      </footer>

      {/* Product Showcase Modal — 2D Gallery + 360° Empty Studio Tab + Per-Piece Size Selector */}
      {selected && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end lg:items-center justify-center p-0 lg:p-6"
          onClick={() => setSelected(null)}
        >
          <div
            className="bg-[#121216] border border-[#C9A96E]/25 w-full lg:max-w-5xl lg:rounded-3xl rounded-t-3xl max-h-[94vh] overflow-y-auto shadow-2xl lg:grid lg:grid-cols-12"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Left/Top Gallery Column with 2D / 360° Switcher */}
            <div className="lg:col-span-6 lg:border-e lg:border-white/10 lg:flex lg:flex-col lg:justify-between bg-[#0B0B0D]">
              <div
                className="relative aspect-[3/4] sm:aspect-[4/3] lg:aspect-[4/5] bg-[#0B0B0D] overflow-hidden rounded-t-3xl lg:rounded-tr-none lg:rounded-tl-3xl"
                onTouchStart={(e) => setTouchX(e.touches[0].clientX)}
                onTouchEnd={(e) => {
                  if (viewMode !== "2d" || touchX === null || imgs.length < 2) return;
                  const diff = e.changedTouches[0].clientX - touchX;
                  if (diff > 40) setImgIdx((i) => (i - 1 + imgs.length) % imgs.length);
                  else if (diff < -40) setImgIdx((i) => (i + 1) % imgs.length);
                  setTouchX(null);
                }}
              >
                {viewMode === "2d" ? (
                  <>
                    {imgs[imgIdx] ? (
                      <img src={imgs[imgIdx]} alt={selected.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-white/30">{t.noImage}</div>
                    )}

                    {imgs.length > 1 && (
                      <>
                        <button
                          type="button"
                          onClick={() => setImgIdx((i) => (i - 1 + imgs.length) % imgs.length)}
                          className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/55 text-white flex items-center justify-center"
                        >
                          ‹
                        </button>
                        <button
                          type="button"
                          onClick={() => setImgIdx((i) => (i + 1) % imgs.length)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/55 text-white flex items-center justify-center"
                        >
                          ›
                        </button>
                        <div className="absolute bottom-3 inset-x-0 flex justify-center gap-1.5">
                          {imgs.map((_, i) => (
                            <button
                              key={i}
                              type="button"
                              onClick={() => setImgIdx(i)}
                              className={`h-1.5 rounded-full transition-all ${
                                i === imgIdx ? "w-6 bg-[#C9A96E]" : "w-1.5 bg-white/45"
                              }`}
                            />
                          ))}
                        </div>
                      </>
                    )}
                  </>
                ) : (spin360Map[selected.id]?.length >= 2 || isSpin360VideoUrl(spin360Map[selected.id]?.[0])) ? (
                  <Spin360Viewer
                    frames={spin360Map[selected.id]}
                    name={selected.name}
                    isRtl={isRtl}
                  />
                ) : (
                  /* Empty Luxury 360° Studio Stage (Coming Soon) */
                  <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center relative bg-[radial-gradient(circle_at_center,_rgba(201,169,110,0.16)_0%,_rgba(11,11,13,1)_72%)]">
                    <div className="relative w-44 h-44 sm:w-52 sm:h-52 flex items-center justify-center">
                      {/* Rotating Golden Orbital Ring */}
                      <div className="animate-orbit-slow absolute inset-0 rounded-full border border-dashed border-[#C9A96E]/45" />
                      <div className="absolute inset-4 rounded-full border border-[#C9A96E]/20" />

                      {/* Empty Translucent Glass Pedestal Silhouette */}
                      <div className="flex flex-col items-center justify-center space-y-2">
                        <div className="w-12 h-12 rounded-full bg-[#C9A96E]/10 border border-[#C9A96E]/35 flex items-center justify-center text-sm font-bold text-[#C9A96E] font-[family-name:var(--font-sans-lux)]">
                          360°
                        </div>
                        <div className="w-24 h-1.5 rounded-full bg-gradient-to-r from-transparent via-[#C9A96E]/60 to-transparent" />
                      </div>
                    </div>

                    <p className="mt-4 text-xs sm:text-sm font-bold text-[#C9A96E] tracking-wide">
                      {t.studio360Title}
                    </p>
                    <p className="mt-1 text-[11px] text-[#F4EFE6]/55 max-w-xs">
                      {t.studio360Sub}
                    </p>
                  </div>
                )}

                {/* Close Button */}
                <button
                  onClick={() => setSelected(null)}
                  className="absolute top-3.5 left-3.5 z-10 w-9 h-9 rounded-full bg-black/65 backdrop-blur-md text-white flex items-center justify-center text-sm hover:bg-black"
                >
                  ✕
                </button>

                {/* 2D Photos / 360° Switcher Pill Right Next to Gallery */}
                <div
                  dir="ltr"
                  className="absolute top-3.5 left-1/2 -translate-x-1/2 z-10 inline-flex items-center rounded-full bg-black/70 backdrop-blur-md border border-[#C9A96E]/35 p-0.5"
                >
                  <button
                    type="button"
                    onClick={() => setViewMode("2d")}
                    className={`px-3 py-1 rounded-full text-[11px] font-bold transition ${
                      viewMode === "2d"
                        ? "bg-[#C9A96E] text-[#0B0B0D]"
                        : "text-[#F4EFE6]/75 hover:text-white"
                    }`}
                  >
                    {t.viewPhotos}
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("360")}
                    className={`px-3 py-1 rounded-full text-[11px] font-bold transition flex items-center gap-1 font-[family-name:var(--font-sans-lux)] ${
                      viewMode === "360"
                        ? "bg-[#C9A96E] text-[#0B0B0D]"
                        : "text-[#C9A96E] hover:text-white"
                    }`}
                  >
                    <span>↻</span>
                    <span>{t.view360}</span>
                  </button>
                </div>

                {!selected.in_stock && (
                  <span className="absolute top-3.5 right-3.5 z-10 px-3.5 py-1 rounded-full bg-red-600 text-white text-xs font-bold tracking-wider uppercase">
                    SOLD OUT
                  </span>
                )}
              </div>

              {viewMode === "2d" && imgs.length > 1 && (
                <div className="flex gap-2 px-5 py-3 overflow-x-auto no-scrollbar bg-[#121216]">
                  {imgs.map((src, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setImgIdx(i)}
                      className={`w-14 h-16 rounded-xl overflow-hidden shrink-0 border-2 transition ${
                        i === imgIdx ? "border-[#C9A96E]" : "border-transparent opacity-55"
                      }`}
                    >
                      <img src={src} alt="" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}

              {/* Subtle Inside-Product Action Bar: Heart Wishlist + Share Link / Story */}
              <div className="flex items-center justify-between gap-2 px-5 py-2.5 bg-[#121216] border-t border-white/5">
                <button
                  type="button"
                  onClick={() => toggleWishlist(selected.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold border transition ${
                    wishlistIds.includes(selected.id)
                      ? "bg-[#C9A96E]/20 border-[#C9A96E] text-[#C9A96E]"
                      : "bg-[#1A1A20] border-white/10 text-[#F4EFE6]/80 hover:border-[#C9A96E]/45 hover:text-[#C9A96E]"
                  }`}
                >
                  <span className="text-sm leading-none">
                    {wishlistIds.includes(selected.id) ? "♥" : "♡"}
                  </span>
                  <span>
                    {wishlistIds.includes(selected.id)
                      ? lang === "ar"
                        ? "في المفضلة"
                        : "Saved"
                      : lang === "ar"
                      ? "المفضلة"
                      : "Favorite"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setShareOpen((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#1A1A20] border border-white/10 hover:border-[#C9A96E]/45 text-xs font-bold text-[#F4EFE6]/85 hover:text-[#C9A96E] transition"
                >
                  <span>↗</span>
                  <span>{lang === "ar" ? "مشاركة" : "Share"}</span>
                </button>
              </div>

              {shareOpen && (
                <div className="px-5 pb-3.5 bg-[#121216] space-y-2 border-t border-white/5 pt-2.5">
                  <p className="text-[10px] text-white/50">
                    {lang === "ar"
                      ? "مشاركة فورية أو تصميم بطاقة ستوري (9:16) جاهزة مع الرابط:"
                      : "Share directly or generate a ready-to-post 9:16 Story card:"}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      disabled={generatingStory}
                      onClick={() => createAndShareStoryCard(selected, "Instagram")}
                      className="px-3 py-1.5 rounded-full bg-gradient-to-r from-pink-500/20 to-amber-500/20 border border-pink-500/40 text-[11px] font-bold text-pink-200 disabled:opacity-50"
                    >
                      Instagram Story
                    </button>
                    <button
                      type="button"
                      disabled={generatingStory}
                      onClick={() => createAndShareStoryCard(selected, "TikTok")}
                      className="px-3 py-1.5 rounded-full bg-white/10 border border-white/20 text-[11px] font-bold text-white disabled:opacity-50"
                    >
                      TikTok Story
                    </button>
                    <button
                      type="button"
                      disabled={generatingStory}
                      onClick={() => createAndShareStoryCard(selected, "Snapchat")}
                      className="px-3 py-1.5 rounded-full bg-yellow-400/15 border border-yellow-400/40 text-[11px] font-bold text-yellow-200 disabled:opacity-50"
                    >
                      Snapchat
                    </button>
                    <a
                      href={`https://wa.me/?text=${encodeURIComponent(
                        `${selected.name} — ${formatMoney(selected.price, selected.id)}
${getProductShareUrl(selected)}`
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-[11px] font-bold text-emerald-300"
                    >
                      WhatsApp
                    </a>
                    <a
                      href={`https://t.me/share/url?url=${encodeURIComponent(
                        getProductShareUrl(selected)
                      )}&text=${encodeURIComponent(selected.name)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-1.5 rounded-full bg-sky-500/15 border border-sky-500/35 text-[11px] font-bold text-sky-300"
                    >
                      Telegram
                    </a>
                    <a
                      href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
                        getProductShareUrl(selected)
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-1.5 rounded-full bg-blue-500/15 border border-blue-500/35 text-[11px] font-bold text-blue-300"
                    >
                      Facebook
                    </a>
                    <button
                      type="button"
                      onClick={() => copyProductShareLink(selected)}
                      className="px-3 py-1.5 rounded-full bg-[#C9A96E]/20 border border-[#C9A96E]/50 text-[11px] font-bold text-[#C9A96E]"
                    >
                      {lang === "ar" ? "نسخ الرابط" : "Copy Link"}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Right/Bottom Details & Per-Piece Size Selector Column */}
            <div className="lg:col-span-6 p-5 sm:p-6 lg:p-8 space-y-4 lg:overflow-y-auto lg:max-h-[94vh]">
              <div className="flex justify-between items-start gap-3">
                <div>
                  <span className="text-[10px] tracking-[0.18em] text-[#C9A96E] uppercase font-[family-name:var(--font-sans-lux)]">
                    {selected.category}
                  </span>
                  <div className="flex flex-wrap items-center gap-2 mt-0.5">
                    <h2 dir="auto" className="text-xl lg:text-2xl font-bold text-[#F4EFE6]">{selected.name}</h2>
                    {limitedMap[selected.id]?.enabled && (
                      <span
                        dir="ltr"
                        className="px-2.5 py-0.5 rounded-full bg-[#C9A96E]/15 border border-[#C9A96E]/55 text-[10px] font-bold tracking-[0.12em] text-[#C9A96E] uppercase font-[family-name:var(--font-sans-lux)]"
                      >
                        LIMITED EDITION
                        {limitedMap[selected.id].count > 0 ? ` • ${limitedMap[selected.id].count}` : ""}
                      </span>
                    )}
                  </div>
                </div>
                <div className="relative shrink-0">
                  <button
                    type="button"
                    onClick={() => setModalCurrOpen((o) => !o)}
                    aria-label="Change currency"
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-[#1A1A20] border border-[#C9A96E]/40 hover:border-[#C9A96E] hover:bg-[#C9A96E]/10 transition cursor-pointer font-[family-name:var(--font-sans-lux)]"
                  >
                    <span className="text-base sm:text-lg lg:text-xl font-bold text-[#C9A96E] whitespace-nowrap">
                      {formatMoney(selected.price, selected.id)}
                    </span>
                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-lg bg-[#C9A96E]/15 text-[10px] font-extrabold text-[#C9A96E]">
                      <span>{currency}</span>
                      <span>▾</span>
                    </span>
                  </button>

                  {modalCurrOpen && (
                    <>
                      <div className="fixed inset-0 z-40" onClick={() => setModalCurrOpen(false)} />
                      <div
                        className={`absolute top-12 ${
                          isRtl ? "left-0" : "right-0"
                        } z-50 w-44 rounded-2xl bg-[#141418]/98 backdrop-blur-md border border-[#C9A96E]/35 shadow-2xl p-1.5 space-y-0.5`}
                      >
                        {CURRENCIES.map((c) => (
                          <button
                            key={c.code}
                            type="button"
                            onClick={() => chooseCurrency(c.code)}
                            className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition ${
                              currency === c.code
                                ? "bg-[#C9A96E] text-[#0B0B0D] font-bold"
                                : "text-[#F4EFE6]/85 hover:bg-white/5"
                            }`}
                          >
                            <span>{c.code}</span>
                            <span className="text-[10px] opacity-75">{c.symbol}</span>
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              </div>

              {selected.description && (
                <p className="text-xs sm:text-sm text-[#F4EFE6]/65 leading-relaxed">{selected.description}</p>
              )}

              {!selected.in_stock ? (
                <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/30 space-y-3 text-center">
                  <p className="text-sm font-bold text-red-400">{t.soldOutMsg}</p>
                  {notifyDoneIds[selected.id] ? (
                    <p className="text-xs font-bold text-emerald-400">
                      {lang === "ar"
                        ? "✓ تم تسجيل بريدك — سنرسل لك إيميلاً فور توفر القطعة"
                        : "✓ You're on the list — we'll email you once it's back!"}
                    </p>
                  ) : (
                    <form
                      onSubmit={(e) => submitRestockAlert(selected, e)}
                      className="flex flex-col sm:flex-row gap-2 pt-1"
                    >
                      <input
                        type="email"
                        required
                        value={notifyEmail}
                        onChange={(e) => setNotifyEmail(e.target.value)}
                        placeholder={lang === "ar" ? "أدخل بريدك الإلكتروني..." : "Enter your email..."}
                        dir="ltr"
                        className="flex-1 rounded-xl bg-[#1A1A20] border border-white/15 px-3.5 py-2.5 text-xs text-[#F4EFE6] placeholder:text-white/40 focus:border-[#C9A96E] outline-none"
                      />
                      <button
                        type="submit"
                        disabled={notifySaving}
                        className="px-4 py-2.5 rounded-xl bg-[#C9A96E] text-[#0B0B0D] text-xs font-bold whitespace-nowrap disabled:opacity-60"
                      >
                        {notifySaving
                          ? "..."
                          : lang === "ar"
                          ? "أعلمني عند التوفر"
                          : "Notify Me"}
                      </button>
                    </form>
                  )}
                </div>
              ) : orderDone ? (
                <div className="p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-center space-y-2.5">
                  <div className="text-emerald-400 text-lg font-bold">{t.orderSuccess}</div>
                  <p className="text-sm text-[#F4EFE6]/80">
                    {t.orderCode}: <span className="font-bold text-[#C9A96E]">{orderDone.code}</span>
                  </p>
                  <p className="text-xs text-[#F4EFE6]/55">
                    {t.totalCod}: {formatMoney(orderDone.totalDzd)}
                  </p>
                  <div className="flex flex-wrap justify-center gap-2 pt-1">
                    <a
                      href={`/track?code=${encodeURIComponent(orderDone.code)}`}
                      className="px-5 py-2.5 rounded-full bg-[#1A1A20] border border-[#C9A96E]/45 text-[#C9A96E] text-xs font-bold"
                    >
                      📦 {t.trackOrderNav}
                    </a>
                    <button
                      onClick={() => setSelected(null)}
                      className="px-5 py-2.5 rounded-full bg-[#C9A96E] text-[#0B0B0D] text-xs font-bold"
                    >
                      {t.backToStore}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Quantity Selector */}
                  <div className="flex items-center justify-between bg-[#1A1A20] border border-white/10 rounded-xl px-4 py-2.5">
                    <span className="text-xs text-[#F4EFE6]/70">{t.qty}</span>
                    <div className="flex items-center gap-4">
                      <button
                        type="button"
                        onClick={() => updateQtyWithPieces(qty - 1)}
                        className="w-7 h-7 rounded-full bg-white/10 text-sm font-bold"
                      >
                        -
                      </button>
                      <span className="text-sm font-bold">{qty}</span>
                      <button
                        type="button"
                        onClick={() => updateQtyWithPieces(qty + 1)}
                        className="w-7 h-7 rounded-full bg-white/10 text-sm font-bold"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {/* Per-Piece Size Rows + Height/Weight/Fit Recommender */}
                  <div className="space-y-3">
                    {pieceSizes.map((chosenSize, pIdx) => (
                      <div
                        key={pIdx}
                        className="rounded-2xl bg-[#1A1A20]/75 border border-white/10 p-3 space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <label className="text-xs font-bold text-[#F4EFE6]/80">
                            {qty > 1
                              ? t.pieceSizeLabel.replace("{n}", String(pIdx + 1))
                              : t.chooseSize}
                          </label>
                          <button
                            type="button"
                            onClick={() => {
                              setFitPieceIdx(fitPieceIdx === pIdx ? null : pIdx);
                              setFitResultMsg("");
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#C9A96E]/15 border border-[#C9A96E]/35 text-[11px] font-bold text-[#C9A96E] hover:bg-[#C9A96E]/25 transition"
                          >
                            <span>📏</span>
                            <span>{t.fitFinderBtn}</span>
                          </button>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          {(selected.sizes || []).map((raw) => {
                            const isOut = raw.startsWith("!");
                            const label = isOut ? raw.slice(1) : raw;
                            const active = !isOut && chosenSize === label;
                            return (
                              <button
                                type="button"
                                key={raw}
                                disabled={isOut}
                                onClick={() => !isOut && setPieceSizeAt(pIdx, label)}
                                className={`relative overflow-hidden min-w-[46px] h-10 px-3 rounded-xl text-xs font-bold border transition ${
                                  isOut
                                    ? "bg-red-500/5 border-red-500/30 text-white/30 cursor-not-allowed"
                                    : active
                                    ? "bg-[#C9A96E] text-[#0B0B0D] border-[#C9A96E] shadow-[0_0_14px_rgba(201,169,110,0.3)]"
                                    : "bg-[#121216] text-[#F4EFE6] border-white/10 hover:border-[#C9A96E]/50"
                                }`}
                              >
                                {label}
                                {isOut && (
                                  <span
                                    aria-hidden="true"
                                    className="pointer-events-none absolute inset-0 flex items-center justify-center"
                                  >
                                    <span className="w-[140%] h-[2px] bg-red-500 -rotate-45 block rounded-full shadow-[0_0_6px_rgba(239,68,68,0.8)]" />
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>

                        {fitPieceIdx === pIdx && (
                          <div className="mt-2 rounded-2xl bg-[#121216] border border-[#C9A96E]/35 p-3.5 space-y-3 animate-fade-up">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-[#C9A96E]">{t.fitFinderTitle}</span>
                              <button
                                type="button"
                                onClick={() => setFitPieceIdx(null)}
                                className="text-xs text-white/45 hover:text-white"
                              >
                                ✕
                              </button>
                            </div>

                            <div className="grid grid-cols-2 gap-2.5">
                              <div>
                                <label className="block text-[10px] text-white/55 mb-1">{t.heightLabel}</label>
                                <input
                                  type="number"
                                  value={fitHeight}
                                  onChange={(e) => setFitHeight(e.target.value)}
                                  min={130}
                                  max={220}
                                  className="w-full rounded-xl bg-[#1A1A20] border border-white/15 px-3 py-2 text-xs font-bold text-[#F4EFE6] outline-none focus:border-[#C9A96E]"
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] text-white/55 mb-1">{t.weightLabel}</label>
                                <input
                                  type="number"
                                  value={fitWeight}
                                  onChange={(e) => setFitWeight(e.target.value)}
                                  min={35}
                                  max={180}
                                  className="w-full rounded-xl bg-[#1A1A20] border border-white/15 px-3 py-2 text-xs font-bold text-[#F4EFE6] outline-none focus:border-[#C9A96E]"
                                />
                              </div>
                            </div>

                            <div className="space-y-1.5">
                              <p className="text-[10px] text-white/55">{t.fitPrefLabel}</p>
                              <div className="grid grid-cols-3 gap-1.5">
                                {[
                                  { id: "snug", label: t.fitSnug },
                                  { id: "true", label: t.fitTrue },
                                  { id: "relaxed", label: t.fitRelaxed }
                                ].map((opt) => (
                                  <button
                                    key={opt.id}
                                    type="button"
                                    onClick={() => setFitPref(opt.id as FitPreference)}
                                    className={`py-2 px-1.5 rounded-xl text-[11px] font-bold border transition ${
                                      fitPref === opt.id
                                        ? "bg-[#C9A96E] text-[#0B0B0D] border-[#C9A96E]"
                                        : "bg-[#1A1A20] text-white/70 border-white/10"
                                    }`}
                                  >
                                    {opt.label}
                                  </button>
                                ))}
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={runFitRecommendation}
                              className="w-full py-2.5 rounded-xl bg-[#C9A96E]/20 border border-[#C9A96E]/45 text-[#C9A96E] text-xs font-bold hover:bg-[#C9A96E]/30 transition"
                            >
                              {t.findMySizeBtn}
                            </button>

                            {fitResultMsg && (
                              <p className="text-xs font-bold text-emerald-400 text-center">
                                ✓ {fitResultMsg}
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  {!directCheckout ? (
                    <div className="space-y-2.5 pt-1">
                      {error && <p className="text-xs text-red-400 text-center">{error}</p>}
                      <button
                        type="button"
                        onClick={() => {
                          if (pieceSizes.some((s) => !s)) return setError(t.errSize);
                          setError("");
                          setDirectCheckout(true);
                        }}
                        className="w-full py-3.5 rounded-full bg-[#C9A96E] text-[#0B0B0D] font-bold text-sm shadow-[0_8px_28px_rgba(201,169,110,0.3)] hover:bg-[#d8ba82] transition"
                      >
                        {t.buyNow}
                      </button>
                      <button
                        type="button"
                        onClick={handleAddToCart}
                        className="w-full py-3.5 rounded-full bg-[#1A1A20] border border-[#C9A96E]/45 text-[#C9A96E] font-bold text-xs hover:bg-[#C9A96E]/10 transition"
                      >
                        🛍 {t.addToCart}
                      </button>
                    </div>
                  ) : (
                    renderCheckoutForm(buildSelectedItemsForOrder(), false)
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Cart & Checkout Drawer */}
      {cartOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setCartOpen(false)}
        >
          <div
            className="bg-[#121216] border border-[#C9A96E]/25 w-full sm:max-w-xl lg:max-w-2xl sm:rounded-3xl rounded-t-3xl max-h-[92vh] overflow-y-auto p-5 sm:p-7 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3 gap-2">
              <h2 className="text-base sm:text-lg font-bold text-[#C9A96E]">🛍 {t.cartTitle} ({cartCount})</h2>
              <div className="flex items-center gap-2">
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setCartCurrOpen((o) => !o)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#1A1A20] border border-[#C9A96E]/35 text-[11px] font-bold text-[#C9A96E] hover:bg-[#C9A96E]/15 transition font-[family-name:var(--font-sans-lux)]"
                  >
                    <span>{currency}</span>
                    <span className="text-[9px] opacity-80">▾</span>
                  </button>
                  {cartCurrOpen && (
                    <>
                      <div className="fixed inset-0 z-40" onClick={() => setCartCurrOpen(false)} />
                      <div
                        className={`absolute top-10 ${
                          isRtl ? "left-0" : "right-0"
                        } z-50 w-40 rounded-2xl bg-[#141418]/98 backdrop-blur-md border border-[#C9A96E]/35 shadow-2xl p-1.5 space-y-0.5`}
                      >
                        {CURRENCIES.map((c) => (
                          <button
                            key={c.code}
                            type="button"
                            onClick={() => chooseCurrency(c.code)}
                            className={`w-full flex items-center justify-between px-3 py-1.5 rounded-xl text-xs font-medium transition ${
                              currency === c.code
                                ? "bg-[#C9A96E] text-[#0B0B0D] font-bold"
                                : "text-[#F4EFE6]/85 hover:bg-white/5"
                            }`}
                          >
                            <span>{c.code}</span>
                            <span className="text-[10px] opacity-75">{c.symbol}</span>
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCartCurrOpen(false);
                    setCartOpen(false);
                  }}
                  className="w-8 h-8 rounded-full bg-white/10 text-white text-xs flex items-center justify-center"
                >
                  ✕
                </button>
              </div>
            </div>

            {orderDone ? (
              <div className="p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-center space-y-2.5">
                <div className="text-emerald-400 text-lg font-bold">{t.orderSuccess}</div>
                <p className="text-sm text-[#F4EFE6]/80">
                  {t.orderCode}: <span className="font-bold text-[#C9A96E]">{orderDone.code}</span>
                </p>
                <p className="text-xs text-[#F4EFE6]/55">
                  {t.totalCod}: {formatMoney(orderDone.totalDzd)}
                </p>
                <div className="flex flex-wrap justify-center gap-2 pt-1">
                  <a
                    href={`/track?code=${encodeURIComponent(orderDone.code)}`}
                    className="px-5 py-2.5 rounded-full bg-[#1A1A20] border border-[#C9A96E]/45 text-[#C9A96E] text-xs font-bold"
                  >
                    📦 {t.trackOrderNav}
                  </a>
                  <button
                    onClick={() => setCartOpen(false)}
                    className="px-5 py-2.5 rounded-full bg-[#C9A96E] text-[#0B0B0D] text-xs font-bold"
                  >
                    {t.backToStore}
                  </button>
                </div>
              </div>
            ) : cart.length === 0 ? (
              <div className="text-center py-12 space-y-3">
                <p className="text-sm text-[#F4EFE6]/50">{t.cartEmpty}</p>
                <button
                  type="button"
                  onClick={() => setCartOpen(false)}
                  className="px-6 py-2.5 rounded-full bg-[#C9A96E] text-[#0B0B0D] text-xs font-bold"
                >
                  {t.backToStore}
                </button>
              </div>
            ) : (
              <>
                {freeThreshold > 0 && (
                  <div className="rounded-2xl bg-[#1A1A20] border border-[#C9A96E]/25 p-3 space-y-2">
                    <p className="text-xs text-center font-medium text-[#F4EFE6]/90">
                      {remainingForFree === 0
                        ? `🎉 ${t.freeShipUnlocked}`
                        : t.freeShipAway.replace("{amount}", formatMoney(remainingForFree))}
                    </p>
                    <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full bg-[#C9A96E] transition-all duration-500"
                        style={{ width: `${freeProgress}%` }}
                      />
                    </div>
                  </div>
                )}

                <div className="space-y-2.5 max-h-60 overflow-y-auto">
                  {cart.map((it, idx) => (
                    <div
                      key={`${it.productId}-${it.size}`}
                      className="flex items-center gap-3 bg-[#1A1A20] border border-white/10 rounded-2xl p-2.5"
                    >
                      {it.image && (
                        <img src={it.image} alt="" className="w-12 h-14 rounded-xl object-cover shrink-0" />
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-xs sm:text-sm font-bold truncate">{it.productName}</p>
                        <p className="text-[11px] sm:text-xs text-[#C9A96E]">
                          {it.size} • {formatMoney(it.price * it.quantity, it.productId)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => updateCartQty(idx, -1)}
                          className="w-6 h-6 rounded-full bg-white/10 text-xs font-bold"
                        >
                          -
                        </button>
                        <span className="text-xs font-bold">{it.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(idx, 1)}
                          className="w-6 h-6 rounded-full bg-white/10 text-xs font-bold"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {renderCheckoutForm(cart, true)}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
