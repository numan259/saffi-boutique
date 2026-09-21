import Link from "next/link";
import { requireStudioAdmin } from "@/lib/studio/auth";
import { ProductForm } from "@/components/studio/product-form";
export default async function NewProduct() {
  await requireStudioAdmin();
  return (
    <>
      <Link href="/studio/products" className="underline">
        All products
      </Link>
      <h1 className="text-3xl">Add a dress</h1>
      <p>
        Enter the dress details, choose its photos and save the draft. You can
        add more photos from the editor afterwards.
      </p>
      <ProductForm />
    </>
  );
}
