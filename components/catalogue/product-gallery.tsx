"use client";
import { CatalogueImage as Image } from "./catalogue-image";
import { useEffect, useState } from "react";
import type { Product } from "@/lib/types";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselPrevious,
  CarouselNext,
  type CarouselApi,
} from "@/components/ui/carousel";

export function ProductGallery({
  product,
  priority = false,
}: {
  product: Product;
  priority?: boolean;
}) {
  const [api, setApi] = useState<CarouselApi>();
  const [selected, setSelected] = useState(0);
  useEffect(() => {
    if (!api) return;
    const update = () => setSelected(api.selectedScrollSnap());
    api.on("select", update);
    api.on("reInit", update);
    return () => {
      api.off("select", update);
      api.off("reInit", update);
    };
  }, [api]);
  return (
    <div className="product-gallery">
      <Carousel
        setApi={setApi}
        opts={{ loop: false }}
        aria-label={`${product.name} photographs`}
      >
        <CarouselContent>
          {product.images.map((src, index) => (
            <CarouselItem
              key={src}
              aria-label={`Photo ${index + 1} of ${product.images.length}`}
            >
              <div className="gallery-image">
                <Image
                  src={src}
                  unoptimized={src.startsWith("/api/catalogue-images/")}
                  alt={`${product.name} — ${index === 0 ? "full outfit" : `detail view ${index}`}`}
                  fill
                  sizes="(max-width: 700px) 100vw, 50vw"
                  priority={priority && index === 0}
                />
              </div>
            </CarouselItem>
          ))}
        </CarouselContent>
        <div className="gallery-controls">
          <CarouselPrevious className="gallery-arrow" />
          <span aria-live="polite">
            {selected + 1} / {product.images.length}
          </span>
          <CarouselNext className="gallery-arrow" />
        </div>
      </Carousel>
      <div className="gallery-thumbnails" aria-label="Choose a photograph">
        {product.images.map((src, index) => (
          <button
            key={src}
            type="button"
            aria-label={`Show photo ${index + 1} of ${product.name}`}
            aria-pressed={selected === index}
            onClick={() => api?.scrollTo(index)}
          >
            <Image
              src={src}
              unoptimized={src.startsWith("/api/catalogue-images/")}
              alt=""
              width={72}
              height={90}
              sizes="72px"
            />
          </button>
        ))}
      </div>
    </div>
  );
}
