"use client";
import Image from "next/image";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  deletePhoto,
  reorderPhotos,
  retryPhotoCleanup,
} from "@/app/studio/products/gallery-actions";
type Photo = { id: string; alt_text: string; sort_order: number };
export function GalleryManager({
  productId,
  images,
}: {
  productId: string;
  images: Photo[];
}) {
  const [items, setItems] = useState(images);
  const signature = images.map(p => `${p.id}:${p.sort_order}`).join(",");
  const [seen, setSeen] = useState(signature);
  if (seen !== signature) {
    setSeen(signature);
    setItems(images);
  }
  const [message, setMessage] = useState("");
  const [cleanup, setCleanup] = useState("");
  const [dragged, setDragged] = useState<number | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();
  function move(from: number, to: number) {
    if (to < 0 || to >= items.length) return;
    const next = [...items];
    next.splice(to, 0, ...next.splice(from, 1));
    setItems(next);
  }
  return (
    <div className="space-y-4">
      <p>
        First image = collection thumbnail. Drag photos or use the move buttons,
        then save the order.
      </p>
      <p role="status">{message}</p>
      {cleanup && (
        <button
          className="button"
          disabled={pending}
          onClick={() =>
            start(async () => {
              const r = await retryPhotoCleanup(cleanup);
              setMessage(r.error || r.success || "");
              if (!r.error) setCleanup("");
            })
          }
        >
          Retry storage cleanup
        </button>
      )}
      <div className="grid grid-cols-2 gap-4">
        {items.map((photo, index) => (
          <figure
            key={photo.id}
            draggable={!pending}
            onDragStart={() => setDragged(index)}
            onDragOver={e => e.preventDefault()}
            onDrop={e => {
              e.preventDefault();
              if (dragged !== null) move(dragged, index);
              setDragged(null);
            }}
          >
            <Image
              src={`/studio/images/${photo.id}`}
              width={240}
              height={320}
              unoptimized
              alt={photo.alt_text}
              className="w-full object-contain"
            />
            <figcaption>
              {index === 0 ? "Cover" : `Photo ${index + 1}`}
            </figcaption>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="border p-2"
                disabled={pending || index === 0}
                onClick={() => move(index, index - 1)}
                aria-label={`Move photo ${index + 1} earlier`}
              >
                Earlier
              </button>
              <button
                type="button"
                className="border p-2"
                disabled={pending || index === items.length - 1}
                onClick={() => move(index, index + 1)}
                aria-label={`Move photo ${index + 1} later`}
              >
                Later
              </button>
              <button
                type="button"
                className="border p-2"
                disabled={pending}
                onClick={() => {
                  if (
                    !window.confirm(
                      "Delete this photo from the dress and storage?"
                    )
                  )
                    return;
                  start(async () => {
                    const r = await deletePhoto(photo.id);
                    setMessage(r.error || r.success || "");
                    if (r.cleanupPath) setCleanup(r.cleanupPath);
                    if (!r.error || r.cleanupPath)
                      setItems(current =>
                        current.filter(p => p.id !== photo.id)
                      );
                    router.refresh();
                  });
                }}
              >
                Delete
              </button>
            </div>
          </figure>
        ))}
      </div>
      {!!items.length && (
        <button
          className="button"
          disabled={pending}
          onClick={() =>
            start(async () => {
              const r = await reorderPhotos(
                productId,
                items.map(p => p.id),
                images.map(p => p.id)
              );
              setMessage(r.error || r.success || "");
              router.refresh();
            })
          }
        >
          {pending ? "Saving..." : "Save photo order"}
        </button>
      )}
    </div>
  );
}
