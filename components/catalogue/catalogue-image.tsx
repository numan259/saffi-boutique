import Image, { type ImageProps } from "next/image";
export const catalogueWidths = [96, 192, 384, 640, 960, 1400] as const;
export function CatalogueImage({ src, priority, alt, ...props }: ImageProps) {
  if (typeof src !== "string" || !src.startsWith("/api/catalogue-images/"))
    return <Image {...props} alt={alt} src={src} priority={priority} />;
  return (
    <picture>
      <source
        type="image/webp"
        sizes={props.sizes || "100vw"}
        srcSet={catalogueWidths
          .map(width => `${src}?w=${width} ${width}w`)
          .join(", ")}
      />
      <Image
        {...props}
        alt={alt}
        src={`${src}?w=960`}
        unoptimized
        loading={priority ? "eager" : props.loading}
        fetchPriority={priority ? "high" : props.fetchPriority}
      />
    </picture>
  );
}
