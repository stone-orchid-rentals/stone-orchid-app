import { deleteItemImage, moveItemImage } from "../actions";

type GalleryImage = { id: string; url: string };

export function ImageGallery({ itemId, images }: { itemId: string; images: GalleryImage[] }) {
  if (images.length === 0) return null;

  return (
    <div>
      <h2 className="mb-2 text-sm font-medium text-gray-600">Photo gallery ({images.length})</h2>
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
        {images.map((img, i) => (
          <div key={img.id} className="group relative overflow-hidden rounded-xl border border-brand-plum/10 bg-brand-blush/20">
            <img src={img.url} alt="" className="h-28 w-full object-contain p-2" />
            {i === 0 && (
              <span className="absolute left-1.5 top-1.5 rounded-full bg-brand-plum/80 px-2 py-0.5 text-[10px] font-medium text-white">
                Cover
              </span>
            )}
            <div className="flex items-center justify-between bg-white/95 px-1.5 py-1 text-xs">
              <div className="flex gap-1">
                <form action={moveItemImage.bind(null, itemId, img.id, "up")}>
                  <button type="submit" disabled={i === 0} className="px-1 text-brand-plum/60 hover:text-brand-plum disabled:opacity-20">
                    ↑
                  </button>
                </form>
                <form action={moveItemImage.bind(null, itemId, img.id, "down")}>
                  <button
                    type="submit"
                    disabled={i === images.length - 1}
                    className="px-1 text-brand-plum/60 hover:text-brand-plum disabled:opacity-20"
                  >
                    ↓
                  </button>
                </form>
              </div>
              <form action={deleteItemImage.bind(null, itemId, img.id)}>
                <button type="submit" className="text-gray-400 hover:text-red-600">
                  Delete
                </button>
              </form>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
