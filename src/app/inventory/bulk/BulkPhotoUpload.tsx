"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { bulkAssignPhotos } from "../actions";

type ItemOption = { id: string; name: string };
type Row = { file: File; previewUrl: string; itemId: string };

function normalize(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function guessItemId(filename: string, items: ItemOption[]): string {
  const base = normalize(filename.replace(/\.[^.]+$/, ""));
  const match = items.find((item) => {
    const n = normalize(item.name);
    return n.length > 2 && (base.includes(n) || n.includes(base));
  });
  return match?.id ?? "";
}

export function BulkPhotoUpload({ items }: { items: ItemOption[] }) {
  const [rows, setRows] = useState<Row[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [done, setDone] = useState<number | null>(null);
  const [pending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  function addFiles(files: FileList | File[]) {
    const newRows = Array.from(files)
      .filter((f) => f.type.startsWith("image/"))
      .map((file) => ({ file, previewUrl: URL.createObjectURL(file), itemId: guessItemId(file.name, items) }));
    setRows((prev) => [...prev, ...newRows]);
    setDone(null);
  }

  function setRowItem(index: number, itemId: string) {
    setRows((prev) => prev.map((r, i) => (i === index ? { ...r, itemId } : r)));
  }

  function removeRow(index: number) {
    setRows((prev) => prev.filter((_, i) => i !== index));
  }

  function submit() {
    const formData = new FormData();
    rows.forEach((r) => formData.append("photos", r.file));
    formData.append("itemIds", JSON.stringify(rows.map((r) => r.itemId)));

    startTransition(async () => {
      const result = await bulkAssignPhotos(formData);
      setDone(result.uploaded);
      setRows([]);
      router.refresh();
    });
  }

  const readyCount = rows.filter((r) => r.itemId).length;

  return (
    <div className="space-y-3">
      <label
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          if (e.dataTransfer.files.length) addFiles(e.dataTransfer.files);
        }}
        className={`flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed p-6 text-center text-sm transition-colors ${
          dragOver ? "border-brand-gold bg-brand-gold-light/10" : "border-brand-plum/20 hover:border-brand-plum/40"
        }`}
      >
        <svg viewBox="0 0 24 24" className="h-6 w-6 text-brand-plum/40" fill="none" stroke="currentColor" strokeWidth={1.5}>
          <path d="M12 16V4m0 0l-4 4m4-4l4 4M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span className="text-brand-plum/70">
          Drop many photos at once — drag &amp; drop, or <span className="underline">browse</span>
        </span>
        <span className="text-xs text-brand-plum/40">
          We&apos;ll guess which item each photo belongs to from its filename — double-check before uploading.
        </span>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => e.target.files && addFiles(e.target.files)}
        />
      </label>

      {rows.length > 0 && (
        <div className="space-y-2">
          {rows.map((row, i) => (
            <div key={i} className="flex items-center gap-3 rounded-xl border border-brand-plum/10 bg-brand-cream/40 p-2">
              <img src={row.previewUrl} alt="" className="h-12 w-12 rounded-lg bg-white object-contain" />
              <div className="flex-1 truncate text-xs text-gray-500">{row.file.name}</div>
              <select
                value={row.itemId}
                onChange={(e) => setRowItem(i, e.target.value)}
                className={`rounded-lg border p-1.5 text-sm ${
                  row.itemId ? "border-brand-plum/20" : "border-red-300 bg-red-50"
                }`}
              >
                <option value="">Select item…</option>
                {items.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
              <button type="button" onClick={() => removeRow(i)} className="text-xs text-gray-400 hover:text-red-600">
                Remove
              </button>
            </div>
          ))}

          <button
            type="button"
            disabled={readyCount === 0 || pending}
            onClick={submit}
            className="rounded-full bg-brand-plum px-4 py-2 text-sm text-white shadow-md transition-all hover:-translate-y-0.5 hover:bg-brand-plum-light hover:shadow-lg disabled:opacity-40"
          >
            {pending ? "Uploading…" : `Upload ${readyCount} photo${readyCount === 1 ? "" : "s"}`}
          </button>
        </div>
      )}

      {done !== null && (
        <div className="rounded-xl border border-green-300 bg-green-50 p-3 text-sm text-green-800">
          Uploaded photos to {done} item{done === 1 ? "" : "s"}.
        </div>
      )}
    </div>
  );
}
