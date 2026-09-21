"use client";
import Image from "next/image";
import { useEffect, useState, useRef, type FormEvent } from "react";
import { useRouter } from "next/navigation";

export function PhotoPicker() {
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const urls = useRef<string[]>([]);
  useEffect(
    () => () => urls.current.forEach(url => URL.revokeObjectURL(url)),
    []
  );
  return (
    <div>
      <label className="block">
        Photos (JPEG, PNG or WebP)
        <input
          className="block w-full border p-3 mt-2"
          type="file"
          name="photos"
          accept="image/jpeg,image/png,image/webp"
          multiple
          onChange={e => {
            const selected = Array.from(e.currentTarget.files || []);
            e.currentTarget.setCustomValidity(
              selected.length > 10 ||
                selected.reduce((sum, f) => sum + f.size, 0) > 16 * 1024 * 1024
                ? "Choose up to 10 photos, at most 16 MB combined."
                : ""
            );
            e.currentTarget.reportValidity();
            setFiles(selected);
            urls.current.forEach(url => URL.revokeObjectURL(url));
            urls.current = selected.map(file => URL.createObjectURL(file));
            setPreviews(urls.current);
          }}
        />
        <span className="block mt-2">
          Up to 10 photos and 16 MB combined. First image is the cover for a new
          dress.
        </span>
      </label>
      <div className="grid grid-cols-3 gap-2 mt-3">
        {previews.map((src, i) => (
          <figure key={src}>
            <Image
              src={src}
              unoptimized
              width={120}
              height={160}
              alt={files[i]?.name || "Selected photo"}
            />
            <figcaption className="break-all">
              {i + 1}. {files[i]?.name}
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}
export function PhotoUpload({ productId }: { productId: string }) {
  const [pending, setPending] = useState(false);
  const busy = useRef(false);
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState("");
  const [picker, setPicker] = useState(0);
  const router = useRouter();
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current) return;
    const form = event.currentTarget;
    const body = new FormData(form);
    if (
      !(body.get("photos") instanceof File) ||
      !(body.get("photos") as File).size
    ) {
      setMessage("Choose at least one photo.");
      return;
    }
    busy.current = true;
    setPending(true);
    setProgress(0);
    setMessage("");
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `/studio/products/${productId}/upload`);
    xhr.upload.onprogress = e => {
      if (e.lengthComputable)
        setProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => {
      try {
        const r = JSON.parse(xhr.responseText);
        setMessage(r.error || r.success || "Upload failed.");
        if (xhr.status === 200) {
          form.reset();
          setPicker(n => n + 1);
        }
        router.refresh();
      } catch {
        setMessage(
          "Unable to upload. Refresh and check the gallery before retrying."
        );
      }
      busy.current = false;
      setPending(false);
    };
    xhr.onerror = () => {
      setMessage(
        "Connection interrupted. Refresh and check which photos saved before retrying."
      );
      busy.current = false;
      setPending(false);
    };
    xhr.send(body);
  }
  return (
    <form onSubmit={submit} className="space-y-4">
      <fieldset disabled={pending}>
        <PhotoPicker key={picker} />
      </fieldset>
      {pending && (
        <div role="status">
          <progress max={100} value={progress} />{" "}
          {progress < 100
            ? `Uploading ${progress}%`
            : "Processing and saving photos..."}
        </div>
      )}
      <p role="status">{message}</p>
      <button className="button" disabled={pending}>
        {pending ? "Please wait..." : "Upload photos"}
      </button>
    </form>
  );
}
