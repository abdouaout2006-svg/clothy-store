"use client";
import { useEffect, useState } from "react";
import { WILAYAS } from "@/lib/wilayas";
import { LANGUAGES, Lang, TRANSLATIONS } from "@/lib/i18n";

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

interface SiteConfig {
  categories: string[];
}

export default function HomePage() {
  const [lang, setLang] = useState<Lang>("ar");
  const [langOpen, setLangOpen] = useState(false);

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<string[]>(["تراك سوت", "هوديز", "أطقم"]);
  const [cat, setCat] = useState("ALL");
  const [selected, setSelected] = useState<Product | null>(null);
  const [imgIdx, setImgIdx] = useState(0);
  const [touchX, setTouchX] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  const [size, setSize] = useState("");
  const [qty, setQty] = useState(1);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [wilaya, setWilaya] = useState("16 - الجزائر");
  const [commune, setCommune] = useState("");
  const [deliveryType, setDeliveryType] = useState<"home" | "desk">("home");
  const [submitting, setSubmitting] = useState(false);
  const [orderDone, setOrderDone] = useState<{ code: string; total: number } | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const saved = typeof window !== "undefined" ? localStorage.getItem("clothy_lang") : null;
    if (saved && LANGUAGES.some((l) => l.code === saved)) {
      setLang(saved as Lang);
    }
    Promise.all([
      fetch("/api/products").then((r) => r.json()).catch(() => []),
      fetch("/api/config").then((r) => r.json()).catch(() => ({ categories: ["تراك سوت", "هوديز", "أطقم"] }))
    ]).then(([prods, c]: [Product[], SiteConfig]) => {
      if (Array.isArray(prods)) setProducts(prods);
      if (c && Array.isArray(c.categories) && c.categories.length) setCategories(c.categories);
      setLoading(false);
    });
  }, []);

  const t = TRANSLATIONS[lang];
  const curLangObj = LANGUAGES.find((l) => l.code === lang) || LANGUAGES[0];
  const isRtl = curLangObj.dir === "rtl";

  function chooseLang(code: Lang) {
    setLang(code);
    setLangOpen(false);
    if (typeof window !== "undefined") localStorage.setItem("clothy_lang", code);
  }

  const filtered = cat === "ALL" ? products : products.filter((p) => p.category === cat);

  function openProduct(p: Product) {
    setSelected(p);
    setImgIdx(0);
    const firstAvail = (p.sizes || []).find((s) => !s.startsWith("!")) || "";
    setSize(firstAvail);
    setQty(1);
    setOrderDone(null);
    setError("");
  }

  async function submitOrder(e: React.FormEvent) {
    e.preventDefault();
    if (!selected || !selected.in_stock) return;
    if (!size) return setError(t.errSize);
    if (!name.trim() || !phone.trim() || !commune.trim()) return setError(t.errFields);
    setError("");
    setSubmitting(true);
    try {
      const total = selected.price * qty;
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: name.trim(),
          phone: phone.trim(),
          wilaya,
          commune: commune.trim(),
          deliveryType,
          productId: selected.id,
          productName: selected.name,
          size,
          color: "الافتراضي",
          quantity: qty,
          shippingFee: 0,
          totalPrice: total
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error");
      setOrderDone({ code: data.order_code, total });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Error");
    } finally {
      setSubmitting(false);
    }
  }

  const imgs = selected?.images?.length ? selected.images : [];

  return (
    <div dir={curLangObj.dir} className="min-h-screen bg-[#0B0B0D] text-[#F4EFE6]">
      {/* Global Luxury Marquee */}
      <div className="bg-[#121216] border-b border-[#C9A96E]/15 overflow-hidden py-2" dir="ltr">
        <div className="animate-marquee text-[11px] font-medium tracking-wider text-[#C9A96E]/90 whitespace-nowrap">
          <span className="mx-7">{t.marquee}</span>
          <span className="mx-7">{t.marquee}</span>
          <span className="mx-7">{t.marquee}</span>
          <span className="mx-7">{t.marquee}</span>
        </div>
      </div>

      {/* Sticky Glass Header with Top-Right Language Switcher */}
      <header className="sticky top-0 z-30 backdrop-blur-xl bg-[#0B0B0D]/85 border-b border-[#C9A96E]/20">
        <div className="max-w-5xl mx-auto px-4 py-3 grid grid-cols-3 items-center">
          {/* Left slot */}
          <div className="flex items-center">
            <span className="text-[10px] tracking-[0.22em] text-[#C9A96E]/75 font-bold uppercase font-[family-name:var(--font-sans-lux)] hidden sm:inline">
              EST. 2026
            </span>
          </div>

          {/* Centered Bold Brand */}
          <a href="#" className="flex items-center justify-center gap-2 whitespace-nowrap" dir="ltr">
            <img
              src="/logo.webp"
              alt="C"
              className="w-8 h-8 object-contain drop-shadow-[0_0_12px_rgba(201,169,110,0.45)]"
            />
            <span className="text-sm sm:text-lg font-extrabold tracking-[0.2em] text-[#F4EFE6] uppercase font-[family-name:var(--font-sans-lux)]">
              CLOTHY STORE
            </span>
          </a>

          {/* Top-Right Language Switcher Box */}
          <div className="relative flex justify-end">
            <button
              type="button"
              onClick={() => setLangOpen((o) => !o)}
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
                  } z-50 w-44 rounded-2xl bg-[#141418]/95 backdrop-blur-xl border border-[#C9A96E]/30 shadow-2xl p-1.5 space-y-0.5`}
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
      </header>

      {/* Pure Typographic & Animated [C]LOTHY STORE Hero (No Hero Photo) */}
      <section className="relative min-h-[58vh] sm:min-h-[64vh] flex items-center justify-center overflow-hidden border-b border-white/5 px-5 py-16">
        {/* Radial Luxury Glow */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_rgba(201,169,110,0.14)_0%,_rgba(11,11,13,1)_70%)] pointer-events-none" />

        {/* Subtle Faint Watermark Logo in Background */}
        <img
          src="/logo.webp"
          alt=""
          aria-hidden="true"
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-72 sm:w-96 opacity-[0.045] pointer-events-none select-none"
        />

        <div className="relative z-10 max-w-4xl mx-auto text-center space-y-6">
          {/* Animated [C]LOTHY STORE Swoosh Lockup */}
          <div className="space-y-2" dir="ltr">
            <div className="animate-swoosh-left flex items-center justify-center">
              <img
                src="/logo.webp"
                alt="C"
                className="w-12 h-12 sm:w-16 sm:h-16 object-contain -mr-1 sm:-mr-1.5 drop-shadow-[0_0_24px_rgba(201,169,110,0.5)]"
              />
              <span className="text-4xl sm:text-6xl font-extrabold tracking-[0.18em] text-[#F4EFE6] uppercase font-[family-name:var(--font-sans-lux)]">
                LOTHY
              </span>
            </div>
            <div className="animate-swoosh-right">
              <span className="inline-block text-xs sm:text-sm font-bold tracking-[0.52em] text-[#C9A96E] uppercase font-[family-name:var(--font-sans-lux)]">
                STORE
              </span>
            </div>
          </div>

          <div className="animate-appear-void space-y-3 pt-2">
            <h1 className="text-2xl sm:text-4xl font-bold text-[#F4EFE6]/95 leading-snug">
              {t.heroTitle}
            </h1>
            <p className="text-xs sm:text-sm text-[#F4EFE6]/60 max-w-md mx-auto leading-relaxed">
              {t.heroSubtitle}
            </p>
            <div className="pt-3">
              <a
                href="#collection"
                className="inline-flex items-center gap-2.5 px-8 py-3.5 rounded-full bg-[#C9A96E] text-[#0B0B0D] text-xs sm:text-sm font-bold tracking-wide shadow-[0_12px_32px_rgba(201,169,110,0.28)] hover:bg-[#d8ba82] active:scale-[0.98] transition"
              >
                <span>{t.heroCta}</span>
                <span aria-hidden="true">↓</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Collection Section */}
      <main id="collection" className="max-w-5xl mx-auto px-4 pt-8 pb-14">
        {/* Category Pills */}
        <div className="flex items-center justify-between gap-3 mb-6">
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
            <button
              onClick={() => setCat("ALL")}
              className={`px-5 py-2 rounded-full text-xs font-medium whitespace-nowrap transition-all duration-300 ${
                cat === "ALL"
                  ? "bg-[#C9A96E] text-[#0B0B0D] shadow-[0_0_20px_rgba(201,169,110,0.25)]"
                  : "bg-[#141418] text-[#F4EFE6]/70 border border-white/10 hover:border-[#C9A96E]/40"
              }`}
            >
              {t.all}
            </button>
            {categories.map((c) => (
              <button
                key={c}
                onClick={() => setCat(c)}
                className={`px-5 py-2 rounded-full text-xs font-medium whitespace-nowrap transition-all duration-300 ${
                  cat === c
                    ? "bg-[#C9A96E] text-[#0B0B0D] shadow-[0_0_20px_rgba(201,169,110,0.25)]"
                    : "bg-[#141418] text-[#F4EFE6]/70 border border-white/10 hover:border-[#C9A96E]/40"
                }`}
              >
                {c}
              </button>
            ))}
          </div>
          <span className="text-[11px] text-[#F4EFE6]/40 whitespace-nowrap font-[family-name:var(--font-sans-lux)]">
            {filtered.length} {t.pieces}
          </span>
        </div>

        {/* Lookbook Asymmetric Grid */}
        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-x-3.5 gap-y-7">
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
          <div className="grid grid-cols-2 md:grid-cols-3 gap-x-3.5 gap-y-8">
            {filtered.map((p, idx) => {
              const isFeatured = idx % 3 === 2;
              return (
                <button
                  key={p.id}
                  onClick={() => openProduct(p)}
                  className={`group text-start focus:outline-none animate-fade-up ${
                    isFeatured ? "col-span-2 md:col-span-1" : "col-span-1"
                  }`}
                >
                  <div
                    className={`relative overflow-hidden rounded-2xl bg-[#141418] ${
                      isFeatured ? "aspect-[16/10] md:aspect-[3/4]" : "aspect-[3/4]"
                    }`}
                  >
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

                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-60 group-hover:opacity-40 transition" />

                    {isFeatured && p.in_stock && (
                      <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-[#0B0B0D]/75 backdrop-blur-md border border-[#C9A96E]/35 text-[9px] tracking-[0.16em] text-[#C9A96E] uppercase font-[family-name:var(--font-sans-lux)]">
                        {t.featured}
                      </span>
                    )}

                    {!p.in_stock && (
                      <span className="absolute top-3 right-3 px-3 py-1 rounded-full bg-red-600/95 text-white text-[10px] font-bold tracking-wider uppercase shadow-lg">
                        SOLD OUT
                      </span>
                    )}

                    {p.images?.length > 1 && (
                      <span className="absolute bottom-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-black/60 backdrop-blur-md text-[10px] text-[#F4EFE6]/90 font-[family-name:var(--font-sans-lux)]">
                        1 / {p.images.length}
                      </span>
                    )}
                  </div>

                  <div className="pt-2.5 px-0.5 flex items-baseline justify-between gap-2">
                    <h2 className="text-sm font-medium text-[#F4EFE6] truncate group-hover:text-[#C9A96E] transition">
                      {p.name}
                    </h2>
                    <p className="text-sm font-bold text-[#C9A96E] whitespace-nowrap font-[family-name:var(--font-sans-lux)]">
                      {p.price.toLocaleString()} <span className="text-[11px] font-normal">{t.currency}</span>
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Trust Strip */}
        <section className="mt-14 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-2xl bg-[#121216] border border-white/5 p-4 flex items-center gap-3.5">
            <span className="w-10 h-10 rounded-full bg-[#C9A96E]/10 border border-[#C9A96E]/25 flex items-center justify-center text-[#C9A96E] text-sm font-bold shrink-0">
              58
            </span>
            <div>
              <p className="text-xs font-bold text-[#F4EFE6]">{t.trust1Title}</p>
              <p className="text-[11px] text-[#F4EFE6]/55 mt-0.5">{t.trust1Sub}</p>
            </div>
          </div>
          <div className="rounded-2xl bg-[#121216] border border-white/5 p-4 flex items-center gap-3.5">
            <span className="w-10 h-10 rounded-full bg-[#C9A96E]/10 border border-[#C9A96E]/25 flex items-center justify-center text-[#C9A96E] text-sm shrink-0">
              ✓
            </span>
            <div>
              <p className="text-xs font-bold text-[#F4EFE6]">{t.trust2Title}</p>
              <p className="text-[11px] text-[#F4EFE6]/55 mt-0.5">{t.trust2Sub}</p>
            </div>
          </div>
          <div className="rounded-2xl bg-[#121216] border border-white/5 p-4 flex items-center gap-3.5">
            <span className="w-10 h-10 rounded-full bg-[#C9A96E]/10 border border-[#C9A96E]/25 flex items-center justify-center text-[#C9A96E] text-sm shrink-0">
              ★
            </span>
            <div>
              <p className="text-xs font-bold text-[#F4EFE6]">{t.trust3Title}</p>
              <p className="text-[11px] text-[#F4EFE6]/55 mt-0.5">{t.trust3Sub}</p>
            </div>
          </div>
        </section>
      </main>

      {/* Luxury Footer */}
      <footer className="border-t border-[#C9A96E]/15 py-9 text-center">
        <img src="/logo.webp" alt="CLOTHY" className="w-8 h-8 mx-auto opacity-85 mb-2.5" />
        <p className="text-xs tracking-[0.22em] text-[#C9A96E] uppercase font-bold font-[family-name:var(--font-sans-lux)]">
          CLOTHY STORE
        </p>
        <p className="text-[11px] text-[#F4EFE6]/45 mt-1">{t.footerSub}</p>
      </footer>

      {/* Zara-Inspired Product Drawer & Gallery */}
      {selected && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setSelected(null)}
        >
          <div
            className="bg-[#121216] border border-[#C9A96E]/20 w-full sm:max-w-lg sm:rounded-3xl rounded-t-3xl max-h-[93vh] overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Swipeable Gallery */}
            <div
              className="relative aspect-[3/4] sm:aspect-[4/3] bg-[#0B0B0D] overflow-hidden sm:rounded-t-3xl rounded-t-3xl"
              onTouchStart={(e) => setTouchX(e.touches[0].clientX)}
              onTouchEnd={(e) => {
                if (touchX === null || imgs.length < 2) return;
                const diff = e.changedTouches[0].clientX - touchX;
                if (diff > 40) setImgIdx((i) => (i - 1 + imgs.length) % imgs.length);
                else if (diff < -40) setImgIdx((i) => (i + 1) % imgs.length);
                setTouchX(null);
              }}
            >
              {imgs[imgIdx] ? (
                <img src={imgs[imgIdx]} alt={selected.name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-white/30">{t.noImage}</div>
              )}

              <button
                onClick={() => setSelected(null)}
                className="absolute top-3.5 left-3.5 w-9 h-9 rounded-full bg-black/65 backdrop-blur-md text-white flex items-center justify-center text-sm hover:bg-black"
              >
                ✕
              </button>

              {!selected.in_stock && (
                <span className="absolute top-3.5 right-3.5 px-3.5 py-1 rounded-full bg-red-600 text-white text-xs font-bold tracking-wider uppercase">
                  SOLD OUT
                </span>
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
            </div>

            {imgs.length > 1 && (
              <div className="flex gap-2 px-5 pt-3 overflow-x-auto no-scrollbar">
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

            <div className="p-5 space-y-4">
              <div className="flex justify-between items-start gap-3">
                <div>
                  <span className="text-[10px] tracking-[0.18em] text-[#C9A96E] uppercase font-[family-name:var(--font-sans-lux)]">
                    {selected.category}
                  </span>
                  <h2 className="text-xl font-bold text-[#F4EFE6] mt-0.5">{selected.name}</h2>
                </div>
                <span className="text-lg font-bold text-[#C9A96E] whitespace-nowrap font-[family-name:var(--font-sans-lux)]">
                  {selected.price.toLocaleString()} {t.currency}
                </span>
              </div>

              {selected.description && (
                <p className="text-xs text-[#F4EFE6]/65 leading-relaxed">{selected.description}</p>
              )}

              {!selected.in_stock ? (
                <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/30 text-center">
                  <p className="text-sm font-bold text-red-400">{t.soldOutMsg}</p>
                </div>
              ) : orderDone ? (
                <div className="p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-center space-y-2">
                  <div className="text-emerald-400 text-lg font-bold">{t.orderSuccess}</div>
                  <p className="text-sm text-[#F4EFE6]/80">
                    {t.orderCode}: <span className="font-bold text-[#C9A96E]">{orderDone.code}</span>
                  </p>
                  <p className="text-xs text-[#F4EFE6]/55">
                    {t.totalCod}: {orderDone.total.toLocaleString()} {t.currency}
                  </p>
                  <button
                    onClick={() => setSelected(null)}
                    className="mt-2 px-6 py-2.5 rounded-full bg-[#C9A96E] text-[#0B0B0D] text-xs font-bold"
                  >
                    {t.backToStore}
                  </button>
                </div>
              ) : (
                <form onSubmit={submitOrder} className="space-y-4">
                  <div>
                    <label className="block text-xs text-[#F4EFE6]/65 mb-2">{t.chooseSize}</label>
                    <div className="flex flex-wrap gap-2">
                      {(selected.sizes || []).map((raw) => {
                        const isOut = raw.startsWith("!");
                        const label = isOut ? raw.slice(1) : raw;
                        const active = !isOut && size === label;
                        return (
                          <button
                            type="button"
                            key={raw}
                            disabled={isOut}
                            onClick={() => !isOut && setSize(label)}
                            className={`relative overflow-hidden min-w-[48px] h-11 px-3.5 rounded-xl text-xs font-bold border transition ${
                              isOut
                                ? "bg-red-500/5 border-red-500/30 text-white/30 cursor-not-allowed"
                                : active
                                ? "bg-[#C9A96E] text-[#0B0B0D] border-[#C9A96E] shadow-[0_0_14px_rgba(201,169,110,0.3)]"
                                : "bg-[#1A1A20] text-[#F4EFE6] border-white/10 hover:border-[#C9A96E]/50"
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
                  </div>

                  <div className="flex items-center justify-between bg-[#1A1A20] border border-white/10 rounded-xl px-4 py-2.5">
                    <span className="text-xs text-[#F4EFE6]/70">{t.qty}</span>
                    <div className="flex items-center gap-4">
                      <button
                        type="button"
                        onClick={() => setQty((q) => Math.max(1, q - 1))}
                        className="w-7 h-7 rounded-full bg-white/10 text-sm font-bold"
                      >
                        -
                      </button>
                      <span className="text-sm font-bold">{qty}</span>
                      <button
                        type="button"
                        onClick={() => setQty((q) => q + 1)}
                        className="w-7 h-7 rounded-full bg-white/10 text-sm font-bold"
                      >
                        +
                      </button>
                    </div>
                  </div>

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
                      className={`py-2.5 rounded-xl text-xs font-medium border transition ${
                        deliveryType === "home"
                          ? "border-[#C9A96E] bg-[#C9A96E]/15 text-[#C9A96E]"
                          : "border-white/10 text-white/60"
                      }`}
                    >
                      {t.homeDelivery}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeliveryType("desk")}
                      className={`py-2.5 rounded-xl text-xs font-medium border transition ${
                        deliveryType === "desk"
                          ? "border-[#C9A96E] bg-[#C9A96E]/15 text-[#C9A96E]"
                          : "border-white/10 text-white/60"
                      }`}
                    >
                      {t.deskDelivery}
                    </button>
                  </div>

                  {error && <p className="text-xs text-red-400 text-center">{error}</p>}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3.5 rounded-full bg-[#C9A96E] text-[#0B0B0D] font-bold text-sm shadow-[0_8px_28px_rgba(201,169,110,0.3)] hover:bg-[#d8ba82] transition disabled:opacity-50"
                  >
                    {submitting
                      ? t.submitting
                      : `${t.confirmOrder} — ${(selected.price * qty).toLocaleString()} ${t.currency}`}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
