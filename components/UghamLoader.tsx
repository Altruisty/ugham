"use client";

import React from "react";

/*
 * From Uiverse.io by SelfMadeSystem - https://uiverse.io/SelfMadeSystem/pretty-treefrog-77
 * MIT License, Copyright (c) SelfMadeSystem (SelfMadeSystem)
 * Adapted wordmark to UGHAM with scoped classes.
 */
export function UghamLoader({
  label = "Loading...",
  size = "lg",
}: {
  label?: string;
  size?: "sm" | "lg";
}) {
  const dim = size === "lg" ? 68 : 44;

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: size === "lg" ? "18px" : "12px",
        padding: "24px 16px",
      }}
    >
      <div className="ugham-word-loader" aria-label={label}>
        <svg height="0" width="0" viewBox="0 0 64 64" className="ugham-loader-abs">
          <defs xmlns="http://www.w3.org/2000/svg">
            <linearGradient gradientUnits="userSpaceOnUse" y2="2" x2="0" y1="62" x1="0" id="ugham-grad-b">
              <stop stopColor="#7C3AED" />
              <stop stopColor="#C026D3" offset="1" />
            </linearGradient>
            <linearGradient gradientUnits="userSpaceOnUse" y2="0" x2="0" y1="64" x1="0" id="ugham-grad-c">
              <stop stopColor="#EC4899" />
              <stop stopColor="#7C3AED" offset="1" />
              <animateTransform
                repeatCount="indefinite"
                keySplines=".42,0,.58,1;.42,0,.58,1;.42,0,.58,1;.42,0,.58,1;.42,0,.58,1;.42,0,.58,1;.42,0,.58,1;.42,0,.58,1"
                keyTimes="0; 0.125; 0.25; 0.375; 0.5; 0.625; 0.75; 0.875; 1"
                dur="8s"
                values="0 32 32;-270 32 32;-270 32 32;-540 32 32;-540 32 32;-810 32 32;-810 32 32;-1080 32 32;-1080 32 32"
                type="rotate"
                attributeName="gradientTransform"
              />
            </linearGradient>
            <linearGradient gradientUnits="userSpaceOnUse" y2="2" x2="0" y1="62" x1="0" id="ugham-grad-d">
              <stop stopColor="#6366F1" />
              <stop stopColor="#C026D3" offset="1" />
            </linearGradient>
          </defs>
        </svg>

        {/* U */}
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 64 64" height={dim} width={dim} className="ugham-loader-ib">
          <path
            strokeLinejoin="round"
            strokeLinecap="round"
            strokeWidth="7"
            stroke="url(#ugham-grad-b)"
            d="M 12 8 V 36 C 12 49 21 56 32 56 C 43 56 52 49 52 36 V 8"
            className="ugham-word-dash"
            pathLength="360"
          />
        </svg>

        {/* G */}
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 64 64" height={dim} width={dim} className="ugham-loader-ib">
          <path
            strokeLinejoin="round"
            strokeLinecap="round"
            strokeWidth="7"
            stroke="url(#ugham-grad-c)"
            d="M 48 16 C 42 10 30 9 20 15 C 10 21 9 43 20 50 C 31 57 46 53 51 42 V 34 H 34"
            className="ugham-word-spin"
            pathLength="360"
          />
        </svg>

        {/* H */}
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 64 64" height={dim} width={dim} className="ugham-loader-ib">
          <path
            strokeLinejoin="round"
            strokeLinecap="round"
            strokeWidth="7"
            stroke="url(#ugham-grad-d)"
            d="M 14 8 V 56 M 50 8 V 56 M 14 32 H 50"
            className="ugham-word-dash"
            pathLength="360"
          />
        </svg>

        {/* A */}
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 64 64" height={dim} width={dim} className="ugham-loader-ib">
          <path
            strokeLinejoin="round"
            strokeLinecap="round"
            strokeWidth="7"
            stroke="url(#ugham-grad-b)"
            d="M 12 56 L 32 8 L 52 56 M 19 39 H 45"
            className="ugham-word-dash"
            pathLength="360"
          />
        </svg>

        {/* M */}
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 64 64" height={dim} width={dim} className="ugham-loader-ib">
          <path
            strokeLinejoin="round"
            strokeLinecap="round"
            strokeWidth="7"
            stroke="url(#ugham-grad-d)"
            d="M 10 56 V 10 L 32 35 L 54 10 V 56"
            className="ugham-word-dash"
            pathLength="360"
          />
        </svg>
      </div>

      {label && (
        <span
          style={{
            fontFamily: "'Outfit', sans-serif",
            fontSize: size === "lg" ? "15px" : "13.5px",
            fontWeight: 700,
            color: "#475569",
            letterSpacing: "0.03em",
          }}
        >
          {label}
        </span>
      )}
    </div>
  );
}

/*
 * From Uiverse.io by Nawsome - https://uiverse.io/Nawsome/light-husky-91
 * MIT License, Copyright (c) Nawsome
 * Adapted as a responsive card loading skeleton with scoped classes.
 */
export function UghamCardSkeleton({ count = 1 }: { count?: number }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "16px", width: "100%" }}>
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="ugham-card-skeleton">
          <div className="ugham-sk-wrapper">
            <div className="ugham-sk-circle" />
            <div className="ugham-sk-line-1" />
            <div className="ugham-sk-line-2" />
            <div className="ugham-sk-line-3" />
            <div className="ugham-sk-line-4" />
          </div>
        </div>
      ))}
    </div>
  );
}
