"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import bdData from "@/data/geo/bangladesh.json";
import { useTr } from "@/lib/useLang";
import {
  LNG0,
  COS,
  LNG_SPAN,
  LAT_SPAN,
  VB_W,
  VB_H,
  sx,
  sy,
  ORIGIN,
  SYLHET_DISTRICTS,
  ALL_DIVISIONS,
  SYLHET_CENTER,
  ringToPath,
  curve,
  partialEnd,
  type DivisionInfo,
} from "./bangladesh-geo";

// REAL outline (world-atlas natural-earth). Bounds + latitude-corrected projection.
export default function BangladeshMapSVG() {
  const { t: tx, en } = useTr();
  const ref = useRef<HTMLDivElement>(null);
  const mapRef = useRef<HTMLDivElement>(null);
  const [hoveredDiv, setHoveredDiv] = useState<DivisionInfo | null>(null);
  const [is3D, setIs3D] = useState(true);
  const [reduceMotion, setReduceMotion] = useState(false);

  const mainPath = useMemo(() => {
    const geom = bdData.features[0].geometry as any;
    const polys: number[][][][] =
      geom.type === "MultiPolygon" ? geom.coordinates : [geom.coordinates];
    const largest = polys.reduce((a, b) => (b[0].length > a[0].length ? b : a)); // mainland only
    return (
      ringToPath(largest[0]) +
      largest
        .slice(1)
        .map((h) => ringToPath(h))
        .join(" ")
    );
  }, []);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduceMotion(query.matches);
    update();
    query.addEventListener?.("change", update);
    return () => query.removeEventListener?.("change", update);
  }, []);

  useEffect(() => {
    const el = ref.current;
    const map = mapRef.current;
    if (!el || !map) return;

    if (!is3D) {
      map.style.transform = "none";
      map.style.willChange = "auto";
      return;
    }

    let frame = 0;
    let targetX = 12;
    let targetY = -6;
    let currentX = targetX;
    let currentY = targetY;

    const renderTilt = () => {
      currentX += (targetX - currentX) * 0.18;
      currentY += (targetY - currentY) * 0.18;
      map.style.transform = `rotateX(${currentX.toFixed(2)}deg) rotateY(${currentY.toFixed(2)}deg)`;

      if (Math.abs(targetX - currentX) > 0.01 || Math.abs(targetY - currentY) > 0.01) {
        frame = requestAnimationFrame(renderTilt);
      } else {
        frame = 0;
        map.style.willChange = "auto";
      }
    };
    const scheduleTilt = () => {
      map.style.willChange = "transform";
      if (!frame) frame = requestAnimationFrame(renderTilt);
    };
    const onMove = (event: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      const dx = (event.clientX - rect.left - rect.width / 2) / rect.width;
      const dy = (event.clientY - rect.top - rect.height / 2) / rect.height;
      targetX = 12 + dy * 8;
      targetY = -6 - dx * 10;
      scheduleTilt();
    };
    const onLeave = () => {
      targetX = 12;
      targetY = -6;
      scheduleTilt();
    };

    map.style.transform = `rotateX(${currentX}deg) rotateY(${currentY}deg)`;
    if (!reduceMotion) {
      el.addEventListener("pointermove", onMove, { passive: true });
      el.addEventListener("pointerleave", onLeave);
    }

    return () => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
      cancelAnimationFrame(frame);
    };
  }, [is3D, reduceMotion]);

  const nonSylhetDivisions = useMemo(() => ALL_DIVISIONS.filter((d) => !d.isActive), []);

  return (
    <div
      ref={ref}
      className="group relative flex flex-col items-center justify-center [perspective:1000px]"
    >
      {/* 3D Map Header Controls */}
      <div className="mb-2 flex items-center justify-between w-full px-2 text-xs">
        <span className="font-semibold text-brand-200/90 flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-success-400 animate-pulse" />
          {tx("বাংলাদেশের ৮টি বিভাগ (Division Map)")}
        </span>
        <button
          type="button"
          onClick={() => setIs3D(!is3D)}
          className="rounded-lg border border-white/25 bg-white/15 px-2.5 py-1 text-xs font-bold text-white transition hover:bg-white/25"
        >
          {is3D ? "3D Perspective" : "2D View"}
        </button>
      </div>

      <div className="pointer-events-none absolute inset-0 rounded-full bg-blood-500/10 blur-3xl" />
      {[
        { l: "14%", t: "20%", d: 7 },
        { l: "80%", t: "28%", d: 9 },
        { l: "70%", t: "72%", d: 8 },
        { l: "24%", t: "76%", d: 10 },
        { l: "52%", t: "14%", d: 11 },
      ].map((p, i) => (
        <span
          key={i}
          className="pointer-events-none absolute h-1 w-1 rounded-full bg-surface"
          style={{
            left: p.l,
            top: p.t,
            animation: `svgP ${p.d}s ease-in-out ${i * 0.5}s infinite`,
          }}
        />
      ))}

      {/* Float, hover-scale and pointer-tilt use separate layers so their
 transforms never overwrite one another. */}
      <div className="motion-compositor w-full max-w-[16rem] animate-float sm:max-w-[18.5rem]">
        <div className="w-full transition-transform duration-500 ease-out-expo group-hover:scale-[1.03]">
          <div ref={mapRef} className="w-full [transform-style:preserve-3d]">
            <svg
              viewBox={`0 0 ${VB_W} ${VB_H}`}
              className="block h-auto w-full drop-shadow-[0_26px_36px_rgba(0,0,0,0.55)]"
              role="img"
              aria-label={tx("বাংলাদেশের ৩ডি ম্যাপ ও বিভাগসমূহ")}
            >
              <defs>
                <linearGradient id="sf-face" x1="0" y1="0" x2="0.5" y2="1">
                  <stop offset="0%" stopColor="#2a5586" />
                  <stop offset="55%" stopColor="#163a63" />
                  <stop offset="100%" stopColor="#0a2138" />
                </linearGradient>
                <linearGradient id="sf-glass" x1="0" y1="0" x2="0.7" y2="0.4">
                  <stop offset="0%" stopColor="#fff" stopOpacity="0.25" />
                  <stop offset="100%" stopColor="#fff" stopOpacity="0" />
                </linearGradient>
                <radialGradient id="sf-sylhet">
                  <stop offset="0%" stopColor="#ef4444" stopOpacity="0.7" />
                  <stop offset="100%" stopColor="#ef4444" stopOpacity="0" />
                </radialGradient>
                <filter id="sf-edge" x="-30%" y="-30%" width="160%" height="160%">
                  <feDropShadow
                    dx="0"
                    dy="0"
                    stdDeviation="2.4"
                    floodColor="#38bdf8"
                    floodOpacity="0.5"
                  />
                </filter>
                <linearGradient id="sf-drop" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#ff6b6b" />
                  <stop offset="100%" stopColor="#b91c1c" />
                </linearGradient>
                <filter id="glow-badge" x="-20%" y="-20%" width="140%" height="140%">
                  <feDropShadow
                    dx="0"
                    dy="1"
                    stdDeviation="1.5"
                    floodColor="#000"
                    floodOpacity="0.8"
                  />
                </filter>
              </defs>

              {/* Sylhet active area glow */}
              <circle
                cx={sx(SYLHET_CENTER[0])}
                cy={sy(SYLHET_CENTER[1])}
                r="64"
                fill="url(#sf-sylhet)"
              />

              {/* 3D Extrude depth illusion layers */}
              {is3D && (
                <>
                  <path d={mainPath} transform="translate(0,7)" fill="#030d1a" opacity="0.9" />
                  <path d={mainPath} transform="translate(0,4)" fill="#06182b" opacity="0.85" />
                </>
              )}

              {/* Bangladesh real shape */}
              <path
                d={mainPath}
                fill="url(#sf-face)"
                stroke="rgba(125,190,255,0.55)"
                strokeWidth="1.3"
                strokeLinejoin="round"
              />
              <path d={mainPath} fill="url(#sf-glass)" />

              {/* Coming-soon routes to 7 divisions */}
              {nonSylhetDivisions.map((div, i) => (
                <g key={`route-${div.id}`}>
                  <path
                    d={curve(ORIGIN, div.coords)}
                    fill="none"
                    stroke="#64748b"
                    strokeWidth="1"
                    strokeOpacity="0.5"
                    strokeDasharray="3 5"
                  >
                    {!reduceMotion && (
                      <animate
                        attributeName="stroke-dashoffset"
                        values="0;-32"
                        dur="3.5s"
                        begin={`${i * 0.4}s`}
                        repeatCount="indefinite"
                      />
                    )}
                  </path>
                  {!reduceMotion && (
                    <circle r="2.4" fill="#94a3b8" opacity="0.5">
                      <animateMotion
                        dur="3.5s"
                        begin={`${i * 0.4}s`}
                        repeatCount="indefinite"
                        path={curve(ORIGIN, partialEnd(ORIGIN, div.coords, 0.42))}
                      />
                      <animate
                        attributeName="opacity"
                        values="0;0.55;0"
                        dur="3.5s"
                        begin={`${i * 0.4}s`}
                        repeatCount="indefinite"
                      />
                    </circle>
                  )}
                </g>
              ))}

              {/* Sylhet destination dots */}
              {SYLHET_DISTRICTS.map((p, i) => (
                <circle
                  key={`n${i}`}
                  cx={sx(p[0])}
                  cy={sy(p[1])}
                  r="3"
                  fill="#fecaca"
                  opacity="0.9"
                />
              ))}

              {/* Blood network from Sunamganj */}
              {SYLHET_DISTRICTS.map((p, i) => {
                const id = `sfbp${i}`;
                const dur = 2.4 + (i % 5) * 0.35;
                return (
                  <g key={id}>
                    <path id={id} d={curve(ORIGIN, p)} fill="none" stroke="none" />
                    {!reduceMotion && (
                      <circle r="4.5" fill="url(#sf-drop)" filter="url(#sf-edge)">
                        <animateMotion
                          dur={`${dur}s`}
                          begin={`${i * 0.18}s`}
                          repeatCount="indefinite"
                        >
                          <mpath href={`#${id}`} />
                        </animateMotion>
                        <animate
                          attributeName="opacity"
                          values="0;1;1;0"
                          keyTimes="0;0.15;0.8;1"
                          dur={`${dur}s`}
                          begin={`${i * 0.18}s`}
                          repeatCount="indefinite"
                        />
                      </circle>
                    )}
                  </g>
                );
              })}

              {/* Origin hub: Sunamganj */}
              <circle cx={sx(ORIGIN[0])} cy={sy(ORIGIN[1])} r="14" fill="url(#sf-sylhet)" />
              <circle
                cx={sx(ORIGIN[0])}
                cy={sy(ORIGIN[1])}
                r="6"
                fill="none"
                stroke="#ffffff"
                strokeWidth="1.4"
              >
                {!reduceMotion && (
                  <>
                    <animate attributeName="r" values="6;16;6" dur="2s" repeatCount="indefinite" />
                    <animate
                      attributeName="opacity"
                      values="0.9;0;0.9"
                      dur="2s"
                      repeatCount="indefinite"
                    />
                  </>
                )}
              </circle>
              <circle cx={sx(ORIGIN[0])} cy={sy(ORIGIN[1])} r="4" fill="#ffffff" />

              {/* DIVISION LABELS & PINS FOR ALL 8 DIVISIONS */}
              {ALL_DIVISIONS.map((div) => {
                const px = sx(div.coords[0]);
                const py = sy(div.coords[1]);
                const isSelected = hoveredDiv?.id === div.id;

                return (
                  <g
                    key={`div-node-${div.id}`}
                    className="cursor-pointer transition-transform duration-200"
                    onMouseEnter={() => setHoveredDiv(div)}
                    onMouseLeave={() => setHoveredDiv(null)}
                  >
                    {/* Division Pin Marker */}
                    {div.isActive ? (
                      <>
                        <circle cx={px} cy={py} r="7" fill="#ef4444" opacity="0.4">
                          {!reduceMotion && (
                            <>
                              <animate
                                attributeName="r"
                                values="5;10;5"
                                dur="1.8s"
                                repeatCount="indefinite"
                              />
                              <animate
                                attributeName="opacity"
                                values="0.6;0.1;0.6"
                                dur="1.8s"
                                repeatCount="indefinite"
                              />
                            </>
                          )}
                        </circle>
                        <circle
                          cx={px}
                          cy={py}
                          r="4"
                          fill="#10b981"
                          stroke="#ffffff"
                          strokeWidth="1.2"
                        />
                      </>
                    ) : (
                      <circle
                        cx={px}
                        cy={py}
                        r="3"
                        fill={isSelected ? "#38bdf8" : "#94a3b8"}
                        stroke="#1e293b"
                        strokeWidth="0.8"
                      />
                    )}

                    {/* Division Name Badge / Label */}
                    <g
                      transform={`translate(${px + div.dx}, ${py + div.dy})`}
                      filter="url(#glow-badge)"
                    >
                      <rect
                        x="-2"
                        y="-10"
                        width={
                          (en ? div.nameEn : div.nameBn).length * (en ? 6.5 : 9) +
                          (div.isActive ? 22 : 12)
                        }
                        height="15"
                        rx="4"
                        fill={div.isActive ? "#991b1b" : isSelected ? "#0f172a" : "#020617"}
                        fillOpacity={div.isActive ? "0.92" : "0.78"}
                        stroke={div.isActive ? "#f87171" : isSelected ? "#38bdf8" : "#334155"}
                        strokeWidth={div.isActive ? "1.2" : "0.8"}
                      />
                      {div.isActive && (
                        <circle cx="5" cy="-2.5" r="2.5" fill="#34d399">
                          {!reduceMotion && (
                            <animate
                              attributeName="opacity"
                              values="1;0.3;1"
                              dur="1.2s"
                              repeatCount="indefinite"
                            />
                          )}
                        </circle>
                      )}
                      <text
                        x={div.isActive ? "12" : "3"}
                        y="1"
                        fontSize="9.5"
                        fontWeight="700"
                        fill={div.isActive ? "#ffffff" : isSelected ? "#38bdf8" : "#cbd5e1"}
                        fontFamily="inherit"
                      >
                        {en ? div.nameEn : div.nameBn}
                      </text>
                    </g>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      </div>

      {/* Hover Info Banner / Tooltip Card */}
      <div className="mt-3 flex flex-col items-center text-center text-xs">
        {hoveredDiv ? (
          <div className="rounded-xl border border-brand-300/30 bg-brand-950/80 px-3.5 py-1.5 transition-all shadow-lg">
            <p className="font-bold text-white flex items-center gap-1.5 justify-center">
              <span className={`h-2 w-2 rounded-full ${hoveredDiv.isActive ? "bg-success-500" : "bg-ink-3"}`} aria-hidden />
              <span>
                {en
                  ? `${hoveredDiv.nameEn} Division`
                  : `${hoveredDiv.nameBn} ${tx("বিভাগ (")}${hoveredDiv.nameEn})`}
              </span>
            </p>
            <p className="mt-0.5 text-xs text-brand-200/90">
              {en ? hoveredDiv.statusEn : hoveredDiv.statusBn}
            </p>
          </div>
        ) : (
          <div className="transition-all">
            <p className="font-bold text-white">
              {tx("সিলেট বিভাগ সম্পূর্ণ সক্রিয় (৮টি বিভাগ চিহ্নিত)")}
            </p>
            <p className="mt-0.5 text-brand-200/70">
              {tx("পরবর্তী লক্ষ্য: সারা বাংলাদেশে রক্তসেবা সম্প্রসারণ")}
            </p>
          </div>
        )}
      </div>

      <style>{`@keyframes svgP { 0%,100%{transform:translate3d(0,0,0) scale(1);opacity:.2} 50%{transform:translate3d(0,-12px,0) scale(1.4);opacity:.55} }`}</style>
    </div>
  );
}
