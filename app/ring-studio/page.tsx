"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { motion } from "framer-motion";
import RingLivePreview from "./../../components/RingLivePreview";
import { ChevronLeft, ChevronRight, Loader2, ShieldCheck, Sparkles, Award } from "lucide-react";

/* ─── API Types ──────────────────────────────────────────────── */
type ApiRingStyle = { id: string; name: string; slug: string; imageUrl: string; weight14k: number; weight18k: number; sideStoneWeight: number };
type ApiShape = { id: string; name: string; slug: string; imageUrl: string };
type ApiSetting = { id: string; name: string; slug: string; imageUrl: string; priceMultiplier: number };
type ApiMetal = { id: string; name: string; purity: string; color: string; pricePerGram: number; makingCharges: number };
type ApiDiamond = { id: string; clarity: string; color: string; pricePerCarat: number };
type ApiCarat = { id: string; value: number; multiplier: number };

const SERIF_FONT = "'Cormorant Garamond', Georgia, serif";
const SANS_FONT = "'Inter', -apple-system, BlinkMacSystemFont, sans-serif";

const METAL_GRADIENTS: Record<string, string> = {
  Yellow: "radial-gradient(circle at 32% 30%, #f9ecc4 0%, #e1c06c 55%, #b89238 100%)",
  White: "radial-gradient(circle at 32% 30%, #ffffff 0%, #e4e4e7 55%, #b8b8be 100%)",
  Rose: "radial-gradient(circle at 32% 30%, #fce2d8 0%, #e5a998 55%, #c57e6d 100%)",
};

/* ─── Main Page ──────────────────────────────────────────────── */
export default function RingStudioPage() {
  const [ringStyles, setRingStyles] = useState<ApiRingStyle[]>([]);
  const [shapes, setShapes] = useState<ApiShape[]>([]);
  const [settings, setSettings] = useState<ApiSetting[]>([]);
  const [metals, setMetals] = useState<ApiMetal[]>([]);
  const [diamonds, setDiamonds] = useState<ApiDiamond[]>([]);
  const [carats, setCarats] = useState<ApiCarat[]>([]);
  const [dataLoading, setDataLoading] = useState(true);

  const [styleId, setStyleId] = useState("");
  const [shapeId, setShapeId] = useState("");
  const [caratId, setCaratId] = useState("");
  const [settingId, setSettingId] = useState("");
  const [metalId, setMetalId] = useState("");
  const [diamondId, setDiamondId] = useState("");

  const [ringPrice, setRingPrice] = useState(0);
  const [priceLoading, setPriceLoading] = useState(false);
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /* ─── Fetch all data ───────────────────────────────────────── */
  useEffect(() => {
    async function fetchAllData() {
      try {
        const fetchResource = async (url: string) => {
          const res = await fetch(url);
          if (!res.ok) throw new Error(`Failed to fetch ${url}`);
          const data = await res.json();
          return Array.isArray(data) ? data : [];
        };

        const [stylesData, shapesData, settingsData, metalsData, diamondsData, caratsData] = await Promise.all([
          fetchResource("/api/ring-styles"),
          fetchResource("/api/shapes"),
          fetchResource("/api/settings"),
          fetchResource("/api/metals"),
          fetchResource("/api/diamonds"),
          fetchResource("/api/carats"),
        ]);

        setRingStyles(stylesData);
        setShapes(shapesData);
        setSettings(settingsData);
        setMetals(metalsData);
        setDiamonds(diamondsData);
        setCarats(caratsData);

        if (stylesData.length) setStyleId(stylesData[0].id);
        if (shapesData.length) setShapeId(shapesData[0].id);
        if (settingsData.length) setSettingId(settingsData[0].id);
        if (metalsData.length) {
          const yellowDefault = metalsData.find((m: ApiMetal) => m.color?.toLowerCase().includes("yellow"));
          setMetalId(yellowDefault ? yellowDefault.id : metalsData[0].id);
        }
        if (diamondsData.length) setDiamondId(diamondsData[0].id);
        if (caratsData.length) setCaratId(caratsData[0].id);

        if (stylesData.length === 0) {
          setError("No ring styles found. Please check your inventory.");
        }
      } catch (err) {
        console.error("Error fetching data:", err);
        setError("Failed to load studio data. Please check your internet connection or try again later.");
      } finally {
        setDataLoading(false);
      }
    }
    fetchAllData();
  }, []);

  /* ─── Calculate price ──────────────────────────────────────── */
  const calculatePrice = useCallback(async () => {
    if (!styleId || !metalId || !diamondId || !settingId || !caratId || !shapeId) return;
    setPriceLoading(true);
    try {
      const res = await fetch("/api/calculate-price", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ringStyleId: styleId, metalId, diamondId, settingId, caratOptionId: caratId, shapeId }),
      });
      const data = await res.json();
      if (res.ok) setRingPrice(data.finalPrice);
    } catch (err) {
      console.error("Price calculation error:", err);
    } finally {
      setPriceLoading(false);
    }
  }, [styleId, metalId, diamondId, settingId, caratId, shapeId]);

  useEffect(() => {
    calculatePrice();
  }, [calculatePrice]);

  /* ─── Auto-height for Shopify iframe ─── */
  useEffect(() => {
    const sendHeight = () => {
      const height = document.documentElement.scrollHeight;
      window.parent.postMessage({ type: "RING_STUDIO_HEIGHT", height }, "*");
    };

    const resizeObserver = new ResizeObserver(() => sendHeight());
    resizeObserver.observe(document.body);

    sendHeight();
    const interval = setInterval(sendHeight, 1000);

    return () => {
      resizeObserver.disconnect();
      clearInterval(interval);
    };
  }, []);

  /* ─── Derived state ────────────────────────────────────────── */
  const selectedStyle = useMemo(() => ringStyles.find((s) => s.id === styleId) || null, [ringStyles, styleId]);
  const selectedMetal = useMemo(() => metals.find((m) => m.id === metalId) || null, [metals, metalId]);
  const selectedShape = useMemo(() => shapes.find((s) => s.id === shapeId) || null, [shapes, shapeId]);
  const selectedCarat = useMemo(() => carats.find((c) => c.id === caratId) || null, [carats, caratId]);
  const selectedSetting = useMemo(() => settings.find((s) => s.id === settingId) || null, [settings, settingId]);
  const selectedDiamond = useMemo(() => diamonds.find((d) => d.id === diamondId) || null, [diamonds, diamondId]);

  // Split Metals into unique Color tones + unique Purities (matching Mangrove PDP 2-row selector)
  const metalColors = useMemo(() => {
    const order = ["Yellow", "White", "Rose"];
    const unique = Array.from(new Set(metals.map((m) => m.color).filter(Boolean)));
    return unique.sort((a, b) => {
      const ia = order.indexOf(a);
      const ib = order.indexOf(b);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });
  }, [metals]);

  const metalPurities = useMemo(() => {
    return Array.from(new Set(metals.map((m) => m.purity).filter(Boolean)));
  }, [metals]);

  const selectMetalByColorAndPurity = (targetColor: string, targetPurity: string) => {
    const exact = metals.find((m) => m.color === targetColor && m.purity === targetPurity);
    if (exact) {
      setMetalId(exact.id);
      return;
    }
    const byColor = metals.find((m) => m.color === targetColor);
    if (byColor) setMetalId(byColor.id);
  };

  const formattedPrice = `₹${Math.round(ringPrice).toLocaleString("en-IN")}`;

  const handleCheckout = async () => {
    setIsCheckingOut(true);
    setError(null);
    try {
      const details = {
        price: ringPrice,
        image: selectedStyle?.imageUrl,
        properties: {
          Style: selectedStyle?.name,
          Shape: selectedShape?.name,
          Carat: selectedCarat ? `${selectedCarat.value} ct` : undefined,
          Metal: selectedMetal ? `${selectedMetal.purity} ${selectedMetal.color} Gold` : undefined,
          Setting: selectedSetting?.name,
          Diamond: selectedDiamond ? `${selectedDiamond.clarity}/${selectedDiamond.color}` : undefined,
          "Total Price": formattedPrice,
        },
      };

      const res = await fetch("/api/shopify/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(details),
      });

      const data = await res.json();
      if (data.checkout_url) {
        window.top!.location.href = data.checkout_url;
      } else {
        throw new Error(data.error || "Failed to create checkout");
      }
    } catch (err) {
      console.error("Checkout error:", err);
      setError(err instanceof Error ? err.message : "Checkout failed");
      setIsCheckingOut(false);
    }
  };

  /* ─── Loading ──────────────────────────────────────────────── */
  if (dataLoading) {
    return (
      <div className="min-h-[600px] bg-white flex items-center justify-center" style={{ fontFamily: SANS_FONT }}>
        <div className="text-center">
          <div className="w-12 h-12 relative mx-auto mb-5">
            <div className="absolute inset-0 border border-[#e5e5e5] rounded-full" />
            <div className="absolute inset-0 border border-transparent border-t-[#111111] rounded-full animate-spin" />
          </div>
          <p className="text-[#767676] text-[11px] tracking-[0.22em] uppercase font-medium">
            Preparing Bespoke Atelier
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white text-[#111111]" style={{ fontFamily: SANS_FONT }}>
      <div className="w-full max-w-[1360px] mx-auto px-4 sm:px-8 pt-4 sm:pt-8 pb-12 sm:pb-16">
        {error && (
          <div className="mb-6 px-4 py-3 bg-[#fef2f2] border border-[#fecaca] text-[#991b1b] rounded-[2px] text-xs font-medium flex justify-between items-center">
            <span>{error}</span>
            <button onClick={() => window.location.reload()} className="underline ml-4">
              Refresh
            </button>
          </div>
        )}

        {/* ─── Editorial 2-Column Bespoke Studio Layout ─── */}
        <div className="flex flex-col lg:grid lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* ─── LEFT: Pure Studio Preview + Bespoke Spec Sheet ─── */}
          <div className="w-full lg:col-span-6 lg:sticky lg:top-6">
            <div className="bg-[#FAF9F7] border border-[#EFECE6] rounded-[3px] overflow-hidden">
              <RingLivePreview
                style={selectedStyle?.slug || "channel-ascent"}
                shape={selectedShape?.slug || "round"}
                carat={selectedCarat?.value?.toFixed(2) || "1.00"}
                metal={selectedMetal ? normalizeMetalForPreview(selectedMetal.color) : "yellow-gold"}
                setting={selectedSetting?.slug || "H1"}
              />
            </div>

            {/* Trust Micro-Bar */}
            <div className="hidden lg:grid grid-cols-3 gap-3 mt-4 py-3.5 px-4 border border-[#EFECE6] bg-[#FCFBF9] rounded-[3px]">
              <div className="flex items-center gap-2 text-[11px] text-[#555555]">
                <Sparkles className="w-3.5 h-3.5 text-[#b09474] shrink-0" />
                <span>Handcrafted to Order</span>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-[#555555]">
                <ShieldCheck className="w-3.5 h-3.5 text-[#b09474] shrink-0" />
                <span>BIS Hallmarked Gold</span>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-[#555555]">
                <Award className="w-3.5 h-3.5 text-[#b09474] shrink-0" />
                <span>Certified Diamonds</span>
              </div>
            </div>

            {/* Bespoke Specification Sheet (Desktop) */}
            <div className="hidden lg:block mt-5 pt-5 border-t border-[#EAEAEA]">
              <div className="text-[10.5px] font-semibold tracking-[0.18em] text-[#767676] uppercase mb-3.5">
                Bespoke Specification
              </div>
              <div className="grid grid-cols-2 gap-x-8 gap-y-2.5 text-[12px]">
                <SpecRow label="Ring Style" value={selectedStyle?.name || "—"} />
                <SpecRow label="Setting" value={selectedSetting?.name || "—"} />
                <SpecRow label="Diamond Shape" value={selectedShape?.name || "—"} />
                <SpecRow label="Carat Weight" value={selectedCarat ? `${selectedCarat.value} CT` : "—"} />
                <SpecRow
                  label="Precious Metal"
                  value={selectedMetal ? `${selectedMetal.purity} ${selectedMetal.color} Gold` : "—"}
                />
                <SpecRow
                  label="Diamond Grade"
                  value={selectedDiamond ? `${selectedDiamond.clarity} · ${selectedDiamond.color}` : "—"}
                />
              </div>
            </div>
          </div>

          {/* ─── RIGHT: Quiet-Luxury Customizer Controls ─── */}
          <div className="w-full lg:col-span-6">
            {/* Atelier Title + Live Price Header */}
            <div className="pb-6 border-b border-[#EAEAEA]">
              <div className="text-[10.5px] font-semibold tracking-[0.22em] text-[#9A8466] uppercase mb-1.5">
                Bespoke Atelier
              </div>
              <div className="flex items-baseline justify-between gap-4 flex-wrap">
                <h1
                  className="text-[30px] sm:text-[36px] font-normal text-[#111111] leading-[1.12] tracking-[-0.01em]"
                  style={{ fontFamily: SERIF_FONT }}
                >
                  Design Your Ring
                </h1>
                <div className="text-right">
                  {priceLoading ? (
                    <div className="inline-block w-4 h-4 border border-[#d4d4d8] border-t-[#111111] rounded-full animate-spin" />
                  ) : (
                    <div
                      className="text-[22px] sm:text-[26px] font-medium text-[#111111] tabular-nums tracking-[-0.01em]"
                      style={{ fontFamily: SANS_FONT }}
                    >
                      {formattedPrice}
                    </div>
                  )}
                </div>
              </div>
              <p className="text-[12.5px] text-[#71717a] mt-2 leading-relaxed">
                {[
                  selectedStyle?.name,
                  selectedCarat ? `${selectedCarat.value} CT ${selectedShape?.name || ""}`.trim() : selectedShape?.name,
                  selectedMetal ? `${selectedMetal.purity} ${selectedMetal.color} Gold` : null,
                ]
                  .filter(Boolean)
                  .join("  ·  ")}
              </p>
            </div>

            {/* ─── Step-by-Step Controls ─── */}
            <div className="py-5 space-y-5">
              {/* 1. RING METAL (2-Row Mangrove PDP Signature Selector) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <FieldHeader
                    step="01"
                    label="Metal Color"
                    value={selectedMetal ? `${selectedMetal.color} Gold` : undefined}
                  />
                  <div className="flex items-center gap-3.5 pl-0.5">
                    {metalColors.map((color) => {
                      const active = selectedMetal?.color === color;
                      return (
                        <button
                          key={color}
                          type="button"
                          onClick={() => selectMetalByColorAndPurity(color, selectedMetal?.purity || metalPurities[0] || "14K")}
                          title={`${color} Gold`}
                          aria-label={`${color} Gold`}
                          className="w-[30px] h-[30px] rounded-full transition-transform duration-150 hover:scale-105 cursor-pointer"
                          style={{
                            background: METAL_GRADIENTS[color] || METAL_GRADIENTS.White,
                            border: "1px solid rgba(0,0,0,0.14)",
                            boxShadow: active ? "0 0 0 2px #ffffff, 0 0 0 3.4px #111111" : "none",
                          }}
                        />
                      );
                    })}
                  </div>
                </div>

                <div>
                  <FieldHeader
                    label="Gold Purity"
                    value={selectedMetal ? `${selectedMetal.purity}T` : undefined}
                  />
                  <div className="flex items-center gap-2 flex-wrap">
                    {metalPurities.map((purity) => {
                      const active = selectedMetal?.purity === purity;
                      return (
                        <button
                          key={purity}
                          type="button"
                          onClick={() => selectMetalByColorAndPurity(selectedMetal?.color || metalColors[0] || "Yellow", purity)}
                          className={`min-w-[66px] h-[36px] px-4 text-[12px] font-semibold tracking-[0.08em] uppercase rounded-[2px] border transition-all duration-150 cursor-pointer ${
                            active
                              ? "bg-[#111111] text-white border-[#111111]"
                              : "bg-white text-[#222222] border-[#d4d4d8] hover:border-[#111111] hover:bg-[#f4f4f5]"
                          }`}
                        >
                          {purity}T
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* 2. RING STYLE */}
              <div>
                <FieldHeader step="02" label="Ring Style" value={selectedStyle?.name} />
                <Carousel id="style-scroll">
                  {ringStyles.map((opt) => {
                    const active = styleId === opt.id;
                    return (
                      <motion.button
                        key={opt.id}
                        type="button"
                        onClick={() => setStyleId(opt.id)}
                        whileTap={{ scale: 0.98 }}
                        className={`group relative flex flex-col items-center w-[112px] sm:w-[122px] shrink-0 rounded-[3px] border py-3 px-2.5 transition-all duration-200 snap-start cursor-pointer ${
                          active
                            ? "border-[#111111] bg-[#FAF9F7]"
                            : "border-[#E8E6E1] bg-white hover:border-[#A8A29E]"
                        }`}
                      >
                        <div className="w-full h-11 flex items-center justify-center">
                          <img src={opt.imageUrl} alt={opt.name} className="max-h-11 object-contain" />
                        </div>
                        <span
                          className={`mt-2 text-[10.5px] leading-[1.3] text-center line-clamp-2 ${
                            active ? "text-[#111111] font-semibold" : "text-[#666666] font-normal"
                          }`}
                        >
                          {opt.name}
                        </span>
                      </motion.button>
                    );
                  })}
                </Carousel>
              </div>

              {/* 3. DIAMOND SHAPE */}
              <div>
                <FieldHeader step="03" label="Diamond Shape" value={selectedShape?.name} />
                <div className="grid grid-cols-4 gap-2.5">
                  {shapes.map((shape) => {
                    const active = shapeId === shape.id;
                    return (
                      <motion.button
                        key={shape.id}
                        type="button"
                        onClick={() => setShapeId(shape.id)}
                        whileTap={{ scale: 0.97 }}
                        className={`flex flex-col items-center justify-center gap-2 py-3 px-2 rounded-[3px] border transition-all duration-200 cursor-pointer ${
                          active
                            ? "border-[#111111] bg-[#FAF9F7]"
                            : "border-[#E8E6E1] bg-white hover:border-[#A8A29E]"
                        }`}
                      >
                        <img src={shape.imageUrl} alt={shape.name} className="w-7 h-7 sm:w-8 sm:h-8 object-contain" />
                        <span
                          className={`text-[11px] tracking-[0.02em] ${
                            active ? "text-[#111111] font-semibold" : "text-[#666666] font-normal"
                          }`}
                        >
                          {shape.name}
                        </span>
                      </motion.button>
                    );
                  })}
                </div>
              </div>

              {/* 4. CARAT WEIGHT & DIAMOND QUALITY (Side-by-side crisp editorial pills) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <FieldHeader
                    step="04"
                    label="Total Carat Weight"
                    value={selectedCarat ? `${selectedCarat.value} CT` : undefined}
                  />
                  <div className="flex gap-2 flex-wrap">
                    {carats.map((c) => {
                      const active = caratId === c.id;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => setCaratId(c.id)}
                          className={`min-w-[66px] h-[36px] px-4 text-[12px] font-semibold tracking-[0.08em] uppercase rounded-[2px] border transition-all duration-150 cursor-pointer ${
                            active
                              ? "bg-[#111111] text-white border-[#111111]"
                              : "bg-white text-[#222222] border-[#d4d4d8] hover:border-[#111111] hover:bg-[#f4f4f5]"
                          }`}
                        >
                          {c.value} CT
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <FieldHeader
                    label="Diamond Quality"
                    value={selectedDiamond ? `${selectedDiamond.clarity} / ${selectedDiamond.color}` : undefined}
                  />
                  <div className="flex gap-2 flex-wrap">
                    {diamonds.map((d) => {
                      const active = diamondId === d.id;
                      return (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => setDiamondId(d.id)}
                          className={`h-[36px] px-4 text-[12px] font-semibold tracking-[0.06em] uppercase rounded-[2px] border transition-all duration-150 cursor-pointer ${
                            active
                              ? "bg-[#111111] text-white border-[#111111]"
                              : "bg-white text-[#222222] border-[#d4d4d8] hover:border-[#111111] hover:bg-[#f4f4f5]"
                          }`}
                        >
                          {d.clarity} / {d.color}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* 5. SETTING STYLE */}
              <div>
                <FieldHeader step="05" label="Setting Style" value={selectedSetting?.name} />
                <Carousel id="setting-scroll">
                  {settings.map((s) => {
                    const active = settingId === s.id;
                    return (
                      <motion.button
                        key={s.id}
                        type="button"
                        onClick={() => setSettingId(s.id)}
                        whileTap={{ scale: 0.98 }}
                        className={`group relative flex flex-col items-center w-[112px] sm:w-[122px] shrink-0 rounded-[3px] border py-3 px-2.5 transition-all duration-200 snap-start cursor-pointer ${
                          active
                            ? "border-[#111111] bg-[#FAF9F7]"
                            : "border-[#E8E6E1] bg-white hover:border-[#A8A29E]"
                        }`}
                      >
                        <div className="w-full h-11 flex items-center justify-center">
                          <img src={s.imageUrl} alt={s.name} className="max-h-11 object-contain" />
                        </div>
                        <span
                          className={`mt-2 text-[10.5px] leading-[1.3] text-center line-clamp-2 ${
                            active ? "text-[#111111] font-semibold" : "text-[#666666] font-normal"
                          }`}
                        >
                          {s.name}
                        </span>
                      </motion.button>
                    );
                  })}
                </Carousel>
              </div>
            </div>

            {/* ─── Luxury Checkout Action Bar ─── */}
            <div className="pt-6 border-t border-[#EAEAEA]">
              <div className="flex items-center justify-between gap-4 mb-4">
                <div>
                  <div className="text-[10.5px] font-semibold tracking-[0.14em] text-[#767676] uppercase">
                    Estimated Total
                  </div>
                  <div className="text-[11px] text-[#888888] mt-0.5">
                    Includes certified diamond, solid gold & bespoke craftsmanship
                  </div>
                </div>
                <div className="text-right shrink-0">
                  {priceLoading ? (
                    <div className="inline-block w-5 h-5 border border-[#d4d4d8] border-t-[#111111] rounded-full animate-spin" />
                  ) : (
                    <span className="text-[24px] sm:text-[28px] font-semibold text-[#111111] tabular-nums tracking-[-0.01em]">
                      {formattedPrice}
                    </span>
                  )}
                </div>
              </div>

              <motion.button
                type="button"
                disabled={isCheckingOut || priceLoading}
                whileTap={{ scale: 0.99 }}
                onClick={handleCheckout}
                className="w-full h-[50px] bg-[#b09474] hover:bg-[#9c8061] text-white text-[12px] font-semibold tracking-[0.18em] uppercase rounded-[2px] transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
              >
                {isCheckingOut ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    CREATING BESPOKE ORDER...
                  </>
                ) : (
                  "PROCEED TO CHECKOUT"
                )}
              </motion.button>

              {/* Mobile Specification Summary */}
              <div className="lg:hidden mt-6 pt-5 border-t border-[#EAEAEA]">
                <div className="text-[10.5px] font-semibold tracking-[0.18em] text-[#767676] uppercase mb-3">
                  Bespoke Specification
                </div>
                <div className="grid grid-cols-2 gap-x-5 gap-y-2 text-[11.5px]">
                  <SpecRow label="Style" value={selectedStyle?.name || "—"} />
                  <SpecRow label="Shape" value={selectedShape?.name || "—"} />
                  <SpecRow label="Carat" value={selectedCarat ? `${selectedCarat.value} CT` : "—"} />
                  <SpecRow label="Metal" value={selectedMetal ? `${selectedMetal.purity} ${selectedMetal.color}` : "—"} />
                  <SpecRow label="Setting" value={selectedSetting?.name || "—"} />
                  <SpecRow label="Diamond" value={selectedDiamond ? `${selectedDiamond.clarity}/${selectedDiamond.color}` : "—"} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════ */
/*  SUB-COMPONENTS                                                 */
/* ═══════════════════════════════════════════════════════════════ */

function FieldHeader({ step, label, value }: { step?: string; label: string; value?: string }) {
  return (
    <div className="flex items-center gap-2 mb-2 text-[11px] font-semibold tracking-[0.1em] uppercase">
      {step && (
        <span className="text-[10px] font-medium tracking-[0.06em] text-[#b09474] tabular-nums">
          {step}
        </span>
      )}
      <span className="text-[#666666]">{label}:</span>
      {value && <span className="text-[#111111] font-semibold">{value}</span>}
    </div>
  );
}

function SpecRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between items-baseline gap-2 py-1 border-b border-[#F3F2EF]">
      <span className="text-[#767676]">{label}</span>
      <span className="text-[#111111] font-medium text-right">{value}</span>
    </div>
  );
}

function Carousel({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <div className="relative group/carousel">
      <button
        type="button"
        aria-label="Scroll left"
        onClick={() => document.getElementById(id)?.scrollBy({ left: -240, behavior: "smooth" })}
        className="hidden sm:flex absolute left-1 top-1/2 -translate-y-1/2 z-20 bg-white/95 border border-[#E5E5E5] shadow-sm w-7 h-7 rounded-full items-center justify-center text-[#333333] hover:bg-[#111111] hover:text-white hover:border-[#111111] transition-all opacity-0 group-hover/carousel:opacity-100 cursor-pointer"
      >
        <ChevronLeft className="w-3.5 h-3.5" />
      </button>
      <div
        id={id}
        className="flex gap-2.5 overflow-x-auto scroll-smooth pb-1 snap-x snap-mandatory [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]"
      >
        {children}
      </div>
      <button
        type="button"
        aria-label="Scroll right"
        onClick={() => document.getElementById(id)?.scrollBy({ left: 240, behavior: "smooth" })}
        className="hidden sm:flex absolute right-1 top-1/2 -translate-y-1/2 z-20 bg-white/95 border border-[#E5E5E5] shadow-sm w-7 h-7 rounded-full items-center justify-center text-[#333333] hover:bg-[#111111] hover:text-white hover:border-[#111111] transition-all opacity-0 group-hover/carousel:opacity-100 cursor-pointer"
      >
        <ChevronRight className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

function normalizeMetalForPreview(color: string): string {
  const lower = color.toLowerCase();
  if (lower.includes("yellow")) return "yellow-gold";
  if (lower.includes("rose")) return "rose-gold";
  return "white-gold";
}
