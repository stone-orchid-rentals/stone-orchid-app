"use client";

import { useRef, useState } from "react";

/**
 * Drag-and-drop multi-photo picker. Keeps a real <input type="file" multiple>
 * in sync (via a DataTransfer buffer) so it still submits normally inside any
 * surrounding <form action={...}>; adds live thumbnail previews on top.
 */
export function PhotoDropzone({ name = "photos", label = "Add photos" }: { name?: string; label?: string }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [previews, setPreviews] = useState<string[]>([]);
  const [dragOver, setDragOver] = useState(false);

  function setFiles(files: FileList | File[]) {
    const fileArray = Array.from(files).filter((f) => f.type.startsWith("image/"));
    if (inputRef.current) {
      const dt = new DataTransfer();
      fileArray.forEach((f) => dt.items.add(f));
      inputRef.current.files = dt.files;
    }
    setPreviews(fileArray.map((f) => URL.createObjectURL(f)));
  }

  return (
    <div>
      <label
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          if (e.dataTransfer.files.length) setFiles(e.dataTransfer.files);
        }}
        className={`flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed p-6 text-center text-sm transition-colors ${
          dragOver ? "border-brand-gold bg-brand-gold-light/10" : "border-brand-plum/20 hover:border-brand-plum/40"
        }`}
      >
        <svg viewBox="0 0 24 24" className="h-6 w-6 text-brand-plum/40" fill="none" stroke="currentColor" strokeWidth={1.5}>
          <path d="M12 16V4m0 0l-4 4m4-4l4 4M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span className="text-brand-plum/70">
          {label} — drag &amp; drop, or <span className="underline">browse</span>
        </span>
        <input
          ref={inputRef}
          type="file"
          name={name}
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => e.target.files && setFiles(e.target.files)}
        />
      </label>

      {previews.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {previews.map((src, i) => (
            <img key={i} src={src} alt="" className="h-16 w-16 rounded-lg bg-brand-blush/30 object-contain shadow-sm" />
          ))}
        </div>
      )}
    </div>
  );
}
