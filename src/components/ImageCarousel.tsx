"use client";

import { useState } from "react";

export function ImageCarousel({
  images,
  alt,
  className = "h-56",
}: {
  images: string[];
  alt: string;
  className?: string;
}) {
  const [index, setIndex] = useState(0);

  if (images.length === 0) {
    return (
      <div className={`flex w-full items-center justify-center bg-gradient-to-br from-brand-blush to-brand-gold-light/40 text-sm text-brand-plum/40 ${className}`}>
        No photo yet
      </div>
    );
  }

  return (
    <div className={`group relative w-full overflow-hidden bg-gradient-to-br from-brand-blush/60 to-brand-gold-light/20 ${className}`}>
      <img
        src={images[index]}
        alt={alt}
        className="h-full w-full object-contain p-4 transition-transform duration-500 group-hover:scale-105"
      />
      {images.length > 1 && (
        <>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              setIndex((i) => (i - 1 + images.length) % images.length);
            }}
            className="absolute left-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-white/80 text-brand-plum opacity-0 shadow-sm transition-opacity group-hover:opacity-100"
          >
            ‹
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              setIndex((i) => (i + 1) % images.length);
            }}
            className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-white/80 text-brand-plum opacity-0 shadow-sm transition-opacity group-hover:opacity-100"
          >
            ›
          </button>
          <div className="absolute bottom-2 left-1/2 flex -translate-x-1/2 gap-1.5">
            {images.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  setIndex(i);
                }}
                className={`h-1.5 rounded-full transition-all ${
                  i === index ? "w-4 bg-white" : "w-1.5 bg-white/50"
                }`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
