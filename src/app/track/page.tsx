"use client";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { LANGUAGES, Lang, TRANSLATIONS } from "@/lib/i18n";

interface TrackResult {
  order_code: string;
  customer_first_name: string;
  wilaya: string;
  commune: string;
  delivery_type: string;
  product_name: string;
  size: string;
  quantity: number;
  shipping_fee: number;
  total_price: number;
  status: string;
  location_note: string;
  updated_at: string;
  created_at: string;
  items: { id: string; name: string; size: string; qty: number; price: number }[];
}

function TrackContent() {
  const searchParams = useSearchParams();
  const [lang, setLang] = useState<Lang>("ar");
  const [codeInput, setCodeInput] = useState("");
  const [searching, setSearching] = useState(false);
  const [result, setResult] = useState<TrackResult | null>(null);
  const [notFound, setNotFound] = useState(false);

  async function lookup(raw: string) {
    const cleaned = raw.trim();
    if (!cleaned) return;
    setSearching(true);
    setNotFound(false);
    setResult(null);
    try {
      const res = await fetch(`/api/track?code=${encodeURIComponent(cleaned)}`);
      if (!res.ok) {
        setNotFound(true);
      } else {
        const data = await res.json();
        setResult(data);
      }
    } catch {
      setNotFound(true);
    } finally {
      setSearching(false);
    }
  }

  useEffect(() => {
    const savedLang = typeof window !== "undefined" ? localStorage.getItem("clothy_lang") : null;
    if (savedLang && LANGUAGES.some((l) => l.code === savedLang)) {
      setLang(savedLang as Lang);
    }
    const qCode = searchParams.get("code");
    if (qCode) {
      setCodeInput(qCode);
      lookup(qCode);
    }
  }, [searchParams]);

  const t = TRANSLATIONS[lang];
  const curLangObj = LANGUAGES.find((l) => l.code === lang) || LANGUAGES[0];

  const steps = [
    { key: "pending", label: t.trackStepPending },
    { key: "confirmed", label: t.trackStepConfirmed },
    { key: "shipped", label: t.trackStepShipped },
    { key: "delivered", label: t.trackStepDelivered }
  ];

  const statusOrder: Record<string, number> = {
    pending: 0,
    confirmed: 1,
    shipped: 2,
    delivered: 3
  };
  const currentIdx = result && result.status in statusOrder ? statusOrder[result.status] : 0;
  const progressPct = result?.status === "cancelled" ? 0 : Math.round((currentIdx / 3) * 100);

  return (
    <div dir={curLangObj.dir} className="min-h-screen bg-[#0B0B0D] text-[#F4EFE6] flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-30 backdrop-blur-xl bg-[#0B0B0D]/85 border-b border-[#C9A96E]/20">
        <div className="max-w-3xl mx-auto px-4 py-3.5 flex items-center justify-between">
          <a href="/" className="flex items-center gap-2" dir="ltr">
            <img
              src="/logo.webp"
              alt="C"
              className="w-7 h-7 object-contain drop-shadow-[0_0_10px_rgba(201,169,110,0.45)]"
            />
            <span className="text-base sm:text-lg font-semibold tracking-[0.22em] text-[#F4EFE6] uppercase font-[family-name:var(--font-serif-lux)]">
              CLOTHY STORE
            </span>
          </a>

          <a
            href="/"
            className="px-3.5 py-1.5 rounded-full bg-[#141418] border border-[#C9A96E]/35 text-xs font-bold text-[#C9A96E] hover:bg-[#C9A96E]/15 transition"
          >
            {t.backToStore}
          </a>
        </div>
      </header>

      {/* Main */}
      <main className="flex-1 max-w-2xl w-full mx-auto px-4 py-10 space-y-6">
        <div className="text-center space-y-2">
          <span className="inline-block px-3 py-1 rounded-full bg-[#C9A96E]/10 border border-[#C9A96E]/30 text-[10px] tracking-[0.22em] text-[#C9A96E] uppercase font-[family-name:var(--font-sans-lux)]">
            CLOTHY EXPRESS
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#F4EFE6]">{t.trackTitle}</h1>
          <p className="text-xs sm:text-sm text-[#F4EFE6]/60 max-w-md mx-auto leading-relaxed">
            {t.trackSubtitle}
          </p>
        </div>

        {/* Search Box */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            lookup(codeInput);
          }}
          className="bg-[#121216] border border-[#C9A96E]/25 rounded-3xl p-4 sm:p-5 shadow-2xl flex flex-col sm:flex-row gap-2.5"
        >
          <input
            value={codeInput}
            onChange={(e) => setCodeInput(e.target.value)}
            placeholder={t.trackPlaceholder}
            dir="ltr"
            className="flex-1 rounded-2xl bg-[#1A1A20] border border-white/10 px-4 py-3.5 text-sm text-center sm:text-left font-bold tracking-wider text-[#C9A96E] placeholder:text-white/30 uppercase focus:border-[#C9A96E] outline-none font-[family-name:var(--font-sans-lux)]"
          />
          <button
            type="submit"
            disabled={searching}
            className="px-7 py-3.5 rounded-2xl bg-[#C9A96E] text-[#0B0B0D] font-bold text-sm shadow-[0_8px_24px_rgba(201,169,110,0.28)] hover:bg-[#d8ba82] transition disabled:opacity-50"
          >
            {searching ? t.trackSearching : t.trackBtn}
          </button>
        </form>

        {notFound && (
          <div className="rounded-3xl bg-red-500/10 border border-red-500/30 p-5 text-center text-xs sm:text-sm text-red-300">
            {t.trackNotFound}
          </div>
        )}

        {result && (
          <div className="bg-[#121216] border border-[#C9A96E]/30 rounded-3xl p-5 sm:p-6 space-y-6 shadow-2xl animate-fade-up">
            {/* Order Top Info */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-4">
              <div>
                <p className="text-[11px] text-[#F4EFE6]/50">{t.orderCode}</p>
                <p className="text-lg font-extrabold text-[#C9A96E] tracking-wider font-[family-name:var(--font-sans-lux)]">
                  #{result.order_code}
                </p>
              </div>
              <div className="text-end">
                <p className="text-[11px] text-[#F4EFE6]/50">{t.totalCod}</p>
                <p className="text-base font-bold text-[#F4EFE6] font-[family-name:var(--font-sans-lux)]">
                  {Number(result.total_price).toLocaleString()} {t.currency}
                </p>
              </div>
            </div>

            {/* Linear Progress Bar */}
            {result.status === "cancelled" ? (
              <div className="rounded-2xl bg-red-500/15 border border-red-500/35 p-4 text-center text-sm font-bold text-red-300">
                {t.trackCancelled}
              </div>
            ) : (
              <div className="space-y-4 py-2">
                <div className="relative px-3">
                  {/* Base track */}
                  <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#C9A96E] via-[#e2c68f] to-[#C9A96E] transition-all duration-700 rounded-full shadow-[0_0_12px_rgba(201,169,110,0.65)]"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>

                  {/* Step Nodes */}
                  <div className="relative -mt-3 flex justify-between">
                    {steps.map((step, idx) => {
                      const reached = idx <= currentIdx;
                      const isCurrent = idx === currentIdx;
                      return (
                        <div key={step.key} className="flex flex-col items-center text-center w-20">
                          <div
                            className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold transition-all duration-500 ${
                              reached
                                ? "bg-[#C9A96E] text-[#0B0B0D] shadow-[0_0_16px_rgba(201,169,110,0.75)]"
                                : "bg-[#1A1A20] border border-white/20 text-white/35"
                            } ${isCurrent ? "ring-4 ring-[#C9A96E]/25 scale-110" : ""}`}
                          >
                            {reached ? "✓" : idx + 1}
                          </div>
                          <span
                            className={`mt-2 text-[11px] leading-tight font-bold ${
                              reached ? "text-[#C9A96E]" : "text-white/40"
                            }`}
                          >
                            {step.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Admin Shipment Location Note */}
            {result.location_note && (
              <div className="rounded-2xl bg-[#C9A96E]/10 border border-[#C9A96E]/35 p-4 space-y-1">
                <p className="text-[11px] font-bold text-[#C9A96E] flex items-center gap-1.5">
                  <span>📍</span>
                  <span>{t.trackLocationLabel}</span>
                </p>
                <p className="text-sm font-medium text-[#F4EFE6]">{result.location_note}</p>
              </div>
            )}

            {/* Destination & Items */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="rounded-2xl bg-[#1A1A20] border border-white/10 p-3.5 space-y-1">
                <p className="text-[#F4EFE6]/50">{t.trackDestination}</p>
                <p className="font-bold text-[#F4EFE6]">
                  {result.wilaya} — {result.commune}
                </p>
                <p className="text-[11px] text-[#C9A96E]">
                  {result.delivery_type === "home" ? t.homeDelivery : t.deskDelivery}
                </p>
              </div>

              <div className="rounded-2xl bg-[#1A1A20] border border-white/10 p-3.5 space-y-1">
                <p className="text-[#F4EFE6]/50">{t.trackItems}</p>
                {result.items && result.items.length > 0 ? (
                  result.items.map((it, idx) => (
                    <p key={idx} className="font-medium text-[#F4EFE6]">
                      • {it.name} ({it.size} × {it.qty})
                    </p>
                  ))
                ) : (
                  <p className="font-medium text-[#F4EFE6]">
                    {result.product_name} ({result.size} × {result.quantity})
                  </p>
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      <footer className="border-t border-[#C9A96E]/15 py-6 text-center text-[11px] text-[#F4EFE6]/45">
        {t.footerSub}
      </footer>
    </div>
  );
}

export default function TrackPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0B0B0D] text-[#C9A96E] flex items-center justify-center text-sm">
          CLOTHY STORE...
        </div>
      }
    >
      <TrackContent />
    </Suspense>
  );
}
