import Link from "next/link";
export default function NotFound() {
  return (
    <section className="not-found container">
      <p className="eyebrow">Not found</p>
      <h1>
        This piece is <em>unavailable.</em>
      </h1>
      <Link href="/collection" className="button button--dark">
        Browse the collection
      </Link>
    </section>
  );
}
