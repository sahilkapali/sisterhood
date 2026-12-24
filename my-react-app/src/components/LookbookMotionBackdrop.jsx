import React, { useState, useEffect, useMemo, useId } from "react";
import { useReducedMotion } from "framer-motion";

const DEFAULT_BACKDROP_IMAGES = [
  "/assets/lookbook/patan-courtyard-bg.webp",
  "/assets/lookbook/bhaktapur-courtyard-bg.webp",
  "/assets/lookbook/valley-terrace-bg.webp",
  "/assets/lookbook/himalayan-dusk-bg.webp",
];

function getJpgFallback(src) {
  if (typeof src !== "string") return "";
  return src.endsWith(".webp") ? src.replace(/\.webp$/, ".jpg") : "";
}

export default function LookbookMotionBackdrop({
  videoSrc = "",
  backdropImage = "",
  backdropImages = DEFAULT_BACKDROP_IMAGES,
}) {
  const glowId = useId().replace(/:/g, "");
  const prefersReducedMotion = useReducedMotion();

  const imagesToCycle = useMemo(() => {
    if (backdropImage) return [backdropImage];
    if (Array.isArray(backdropImages) && backdropImages.length > 0) {
      return backdropImages;
    }
    return DEFAULT_BACKDROP_IMAGES;
  }, [backdropImage, backdropImages]);

  const [activeBgIdx, setActiveBgIdx] = useState(0);
  const [fallbackMap, setFallbackMap] = useState({});
  const [deadSrcs, setDeadSrcs] = useState({});

  const validImages = useMemo(
    () => imagesToCycle.filter((src) => !deadSrcs[src]),
    [imagesToCycle, deadSrcs]
  );

  useEffect(() => {
    if (videoSrc || validImages.length <= 1 || prefersReducedMotion) return;

    const interval = setInterval(() => {
      setActiveBgIdx((prev) => (prev + 1) % validImages.length);
    }, 6500);

    return () => clearInterval(interval);
  }, [videoSrc, validImages.length, prefersReducedMotion]);

  const safeActiveIdx =
    validImages.length > 0 ? activeBgIdx % validImages.length : 0;

  const handleImageError = (originalSrc) => {
    const jpgFallback = getJpgFallback(originalSrc);
    if (jpgFallback && !fallbackMap[originalSrc]) {
      setFallbackMap((prev) => ({ ...prev, [originalSrc]: jpgFallback }));
      return;
    }
    setDeadSrcs((prev) => ({ ...prev, [originalSrc]: true }));
  };

  return (
    <div
      className="lookbook-360-backdrop"
      aria-hidden="true"
      style={{
        position: "absolute",
        inset: 0,
        zIndex: 0,
        overflow: "hidden",
        pointerEvents: "none",
      }}
    >
      {videoSrc ? (
        <video
          src={videoSrc}
          autoPlay={!prefersReducedMotion}
          muted
          loop
          playsInline
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            objectFit: "cover",
            opacity: 0.42,
            filter: "saturate(0.85) contrast(1.06)",
          }}
        />
      ) : (
        validImages.map((src, idx) => {
          const isCurrent = idx === safeActiveIdx;
          const isBaseLayer = idx === 0 && validImages.length > 1;
          const targetOpacity = isCurrent ? 0.44 : isBaseLayer ? 0.16 : 0;
          const resolvedSrc = fallbackMap[src] || src;

          return (
            <img
              key={src}
              src={resolvedSrc}
              alt=""
              loading={idx === 0 ? "eager" : "lazy"}
              decoding="async"
              fetchPriority={idx === 0 ? "high" : "auto"}
              onError={() => handleImageError(src)}
              style={{
                position: "absolute",
                inset: 0,
                width: "100%",
                height: "100%",
                objectFit: "cover",
                objectPosition: "center",
                opacity: targetOpacity,
                transform: prefersReducedMotion
                  ? "scale(1.02)"
                  : isCurrent
                    ? "scale(1.03)"
                    : "scale(1.07)",
                transition: prefersReducedMotion
                  ? "none"
                  : "opacity 1.5s ease, transform 6.5s ease-out",
              }}
            />
          );
        })
      )}

      <svg
        viewBox="0 0 1200 700"
        preserveAspectRatio="xMidYMid slice"
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          opacity: 0.24,
        }}
      >
        <defs>
          <radialGradient id={glowId} cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor="#d7ae68" stopOpacity="0.22" />
            <stop offset="60%" stopColor="#8b232e" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#151210" stopOpacity="0" />
          </radialGradient>
        </defs>

        <rect width="1200" height="700" fill={`url(#${glowId})`} />

        <g transform="translate(600 350)">
          <circle
            r="310"
            fill="none"
            stroke="rgba(215, 174, 104, 0.28)"
            strokeWidth="1"
            strokeDasharray="6 10"
          >
            {!prefersReducedMotion && (
              <animateTransform
                attributeName="transform"
                type="rotate"
                from="0"
                to="360"
                dur="90s"
                repeatCount="indefinite"
              />
            )}
          </circle>

          <circle
            r="235"
            fill="none"
            stroke="rgba(215, 174, 104, 0.2)"
            strokeWidth="1"
          >
            {!prefersReducedMotion && (
              <animateTransform
                attributeName="transform"
                type="rotate"
                from="360"
                to="0"
                dur="65s"
                repeatCount="indefinite"
              />
            )}
          </circle>

          <path
            d="M -600 175 L -340 75 L -160 135 L 40 45 L 240 125 L 430 60 L 600 140 L 600 350 L -600 350 Z"
            fill="rgba(215, 174, 104, 0.04)"
          />
        </g>
      </svg>

      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(circle at 50% 50%, rgba(21, 18, 16, 0.08) 0%, rgba(21, 18, 16, 0.58) 100%)",
        }}
      />
    </div>
  );
}