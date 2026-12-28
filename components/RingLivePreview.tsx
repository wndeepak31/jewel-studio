"use client";

import { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ZoomIn, ZoomOut } from "lucide-react";

type Props = {
  style: string;
  shape: string;
  carat: string;
  metal: string;
  setting: string;
};

export default function RingLivePreview({
  style,
  shape,
  carat,
  metal,
  setting,
}: Props) {
  const [view, setView] = useState<1 | 2>(1);
  const [zoomed, setZoomed] = useState(false);
  const [currentSrc, setCurrentSrc] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const cache = useRef<Map<string, { view1: string; view2: string }>>(new Map());

  useEffect(() => {
    let mounted = true;
    const comboKey = `${style}|${shape}|${carat}|${metal}|${setting}`;

    async function loadImage() {
      const cached = cache.current.get(comboKey);
      if (cached) {
        const src = view === 1 ? cached.view1 : cached.view2;
        if (src) {
          if (mounted) {
            setCurrentSrc(src);
            setLoading(false);
          }
          return;
        }
      }

      setLoading(true);
      try {
        const res = await fetch(
          `/api/ring-preview?style=${encodeURIComponent(style)}&shape=${encodeURIComponent(shape)}&carat=${encodeURIComponent(carat)}&metal=${encodeURIComponent(metal)}&setting=${encodeURIComponent(setting)}`
        );

        if (res.ok) {
          const data = await res.json();
          const v1 = data.view1Url || "";
          const v2 = data.view2Url || v1;
          cache.current.set(comboKey, { view1: v1, view2: v2 });

          // Preload alternate view for instant toggle
          const alt = view === 1 ? v2 : v1;
          if (alt && typeof window !== "undefined") {
            const pre = new Image();
            pre.src = alt;
          }

          const src = view === 1 ? v1 : v2;
          if (mounted) {
            setCurrentSrc(src);
            setLoading(false);
          }
          return;
        }
      } catch {
        // Ignore network errors
      }

      if (mounted) {
        setCurrentSrc("");
        setLoading(false);
      }
    }

    loadImage();
    return () => {
      mounted = false;
    };
  }, [style, shape, carat, metal, setting, view]);

  return (
    <div
      className="relative w-full aspect-square max-h-[540px] flex items-center justify-center overflow-hidden select-none"
      style={{
        background: "radial-gradient(circle at 50% 46%, #ffffff 38%, #f7f5f0 100%)",
      }}
    >
      {/* Top-Left Subtle Atelier Tag */}
      <div className="absolute top-4 left-4 z-10 flex items-center gap-2 px-3 py-1.5 bg-white/85 backdrop-blur-sm border border-[#EAE6DF] rounded-[2px]">
        <span className="w-1.5 h-1.5 rounded-full bg-[#b09474]" />
        <span className="text-[10px] font-semibold tracking-[0.18em] text-[#555555] uppercase">
          Live Preview
        </span>
      </div>

      {/* Top-Right Zoom Toggle */}
      <button
        type="button"
        onClick={() => setZoomed((z) => !z)}
        aria-label={zoomed ? "Zoom out" : "Zoom in"}
        title={zoomed ? "Reset zoom" : "Inspect detail"}
        className="absolute top-4 right-4 z-10 w-8 h-8 flex items-center justify-center bg-white/90 backdrop-blur-sm border border-[#EAE6DF] rounded-[2px] text-[#333333] hover:border-[#111111] hover:text-[#111111] transition-colors cursor-pointer"
      >
        {zoomed ? <ZoomOut className="w-3.5 h-3.5" /> : <ZoomIn className="w-3.5 h-3.5" />}
      </button>

      {/* Ring Render */}
      <AnimatePresence mode="wait">
        {currentSrc && (
          <motion.img
            key={currentSrc}
            src={currentSrc}
            alt="Bespoke Ring Preview"
            onClick={() => setZoomed((z) => !z)}
            className={`w-[86%] h-[86%] object-contain transition-transform duration-500 ease-out cursor-zoom-in ${
              zoomed ? "scale-[1.32] cursor-zoom-out" : "scale-100 hover:scale-[1.03]"
            }`}
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: zoomed ? 1.32 : 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            draggable={false}
          />
        )}
      </AnimatePresence>

      {/* Loading Spinner */}
      {loading && (
        <div className="absolute inset-0 bg-white/45 backdrop-blur-[2px] flex items-center justify-center z-20">
          <div className="w-7 h-7 border border-[#d4d4d8] border-t-[#111111] rounded-full animate-spin" />
        </div>
      )}

      {/* Floating Bottom Segmented View Switcher (Zero Dead Space) */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 inline-flex items-center p-1 bg-white/92 backdrop-blur-md border border-[#E5E2DC] rounded-[2px] shadow-[0_4px_20px_rgba(0,0,0,0.06)]">
        <button
          type="button"
          onClick={() => setView(1)}
          className={`px-4 py-1.5 text-[10.5px] font-semibold tracking-[0.12em] uppercase rounded-[1px] transition-all cursor-pointer ${
            view === 1
              ? "bg-[#111111] text-white"
              : "bg-transparent text-[#666666] hover:text-[#111111]"
          }`}
        >
          Front View
        </button>
        <button
          type="button"
          onClick={() => setView(2)}
          className={`px-4 py-1.5 text-[10.5px] font-semibold tracking-[0.12em] uppercase rounded-[1px] transition-all cursor-pointer ${
            view === 2
              ? "bg-[#111111] text-white"
              : "bg-transparent text-[#666666] hover:text-[#111111]"
          }`}
        >
          Angle View
        </button>
      </div>
    </div>
  );
}
