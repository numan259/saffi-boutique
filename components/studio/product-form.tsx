"use client";
import { PhotoPicker } from "./photo-upload";
import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { saveProduct } from "@/app/studio/products/actions";
import { draftDefaults, type StudioProduct } from "@/lib/studio/products";

function SaveButtons({ published }: { published: boolean }) {
  const { pending } = useFormStatus();
  return (
    <div className="flex flex-wrap gap-3">
      <button className="button" disabled={pending} name="intent" value="save">
        {pending ? "Saving..." : "Save changes"}
      </button>
      <button
        className="button"
        disabled={pending}
        name="intent"
        value={published ? "unpublish" : "publish"}
      >
        {published ? "Unpublish" : "Publish"}
      </button>
    </div>
  );
}
export function ProductForm({ product }: { product?: StudioProduct }) {
  const p = product || draftDefaults;
  const [state, action] = useActionState(saveProduct, {});
  const [slug, setSlug] = useState(p.slug);
  const [slugEdited, setSlugEdited] = useState(Boolean(product));
  const input = "block w-full border p-3 mt-1";
  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="id" value={product?.id || ""} />
      <input
        type="hidden"
        name="updated_at"
        value={product?.updated_at || ""}
      />
      {state.error && (
        <p role="alert" className="border p-4">
          {state.error}
        </p>
      )}
      <label className="block">
        Name
        <input
          className={input}
          name="name"
          defaultValue={p.name}
          required
          maxLength={160}
          onChange={e => {
            if (!slugEdited)
              setSlug(
                e.target.value
                  .toLowerCase()
                  .replace(/[^a-z0-9]+/g, "-")
                  .replace(/^-|-$/g, "")
              );
          }}
        />
      </label>
      <label className="block">
        URL slug
        <input
          className={input}
          name="slug"
          value={slug}
          onChange={e => {
            setSlugEdited(true);
            setSlug(e.target.value);
          }}
          required
          pattern="[a-z0-9]+(-[a-z0-9]+)*"
          maxLength={160}
        />
      </label>
      {product?.published && (
        <label className="block">
          <input type="checkbox" name="confirm_slug" /> I understand that
          changing the slug changes this product&apos;s URL.
        </label>
      )}
      <label className="block">
        Price (USD, leave blank until confirmed)
        <input
          className={input}
          name="price_usd"
          type="number"
          min="0.01"
          max="99999999.99"
          step="0.01"
          defaultValue={p.price_usd ?? ""}
        />
      </label>
      <label className="block">
        Category
        <input
          className={input}
          name="category"
          defaultValue={p.category}
          required
          maxLength={80}
        />
      </label>
      <label className="block">
        Fabric
        <input
          className={input}
          name="fabric"
          defaultValue={p.fabric}
          maxLength={300}
        />
      </label>
      <label className="block">
        Short description
        <textarea
          className={input}
          name="short_description"
          defaultValue={p.short_description}
          maxLength={500}
          rows={2}
        />
      </label>
      <label className="block">
        Description
        <textarea
          className={input}
          name="description"
          defaultValue={p.description}
          maxLength={10000}
          rows={5}
        />
      </label>
      <label className="block">
        Available sizes (separate with commas)
        <input
          className={input}
          name="available_sizes"
          defaultValue={p.available_sizes.join(", ")}
        />
      </label>
      <label className="block">
        <input
          type="checkbox"
          name="custom_available"
          defaultChecked={p.custom_available}
        />{" "}
        Custom sizing available
      </label>
      <label className="block">
        Customisation options (separate with commas)
        <input
          className={input}
          name="customisable"
          defaultValue={p.customisable.join(", ")}
        />
      </label>
      <div className="grid grid-cols-2 gap-4">
        {(["production_min_days", "production_max_days"] as const).map(
          (key, index) => (
            <label key={key}>
              {index ? "Maximum" : "Minimum"} production days
              <input
                className={input}
                name={key}
                type="number"
                min={1}
                max={365}
                required
                defaultValue={p[key]}
              />
            </label>
          )
        )}
      </div>
      <label className="block">
        <input
          type="checkbox"
          name="collection_visible"
          defaultChecked={p.collection_visible}
        />{" "}
        Include in collection when published
      </label>
      <label className="block">
        <input
          type="checkbox"
          name="details_confirmed"
          defaultChecked={p.details_confirmed}
        />{" "}
        I approve these details for display, including any clearly stated
        temporary prices or unconfirmed details.
      </label>
      {!product && <PhotoPicker />}
      <SaveButtons published={product?.published || false} />
      <p>
        Save keeps the current publication status. Publishing requires confirmed
        details and at least one photo.
      </p>
    </form>
  );
}
