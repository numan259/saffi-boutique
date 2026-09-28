import Link from "next/link";
import { site } from "@/lib/site";
import { dutiesNote } from "@/lib/commerce";
import { paymentsEnabled } from "@/lib/payments/config";
import {
  ChevronRight,
  Sparkles,
  Globe2,
  ShieldCheck,
  Compass,
  MessageCircle,
} from "lucide-react";
import { getProducts } from "@/lib/repositories/products";
import { ProductGallery } from "@/components/catalogue/product-gallery";
import { ProductCard } from "@/components/catalogue/product-card";
import { BrandMark } from "@/components/layout/brand";

function TrustStrip() {
  return (
    <section className="trust-strip" aria-label="Order facts">
      <div className="trust-item">
        <span className="trust-icon">
          <Sparkles size={17} />
        </span>
        <div>
          <strong>Handmade to order</strong>
          <span>{site.productionTime} in the studio</span>
        </div>
      </div>
      <div className="trust-item">
        <span className="trust-icon">
          <Globe2 size={17} />
        </span>
        <div>
          <strong>Delivery to Europe & the USA</strong>
          <span>Shipping included in the price</span>
        </div>
      </div>
      <div className="trust-item">
        <span className="trust-icon">
          <ShieldCheck size={17} />
        </span>
        <div>
          <strong>
            {paymentsEnabled() ? "Secure card checkout" : "Clear pricing"}
          </strong>
          <span>
            {paymentsEnabled()
              ? "Pay once, in full, with Stripe"
              : "One price, shipping included"}
          </span>
        </div>
      </div>
    </section>
  );
}

export async function HomeContent() {
  const productData = await getProducts();
  const heroProduct =
    productData.find(product => product.home_featured) || productData[0];
  const collection = productData.filter(
    product => product.collection_visible !== false
  );
  const featured = collection.slice(0, 3);
  return (
    <>
      <section className="hero container">
        <div className="hero-copy">
          <p className="hero-tagline">{site.tagline}</p>
          <h1>
            Clothes with a story <em>in every stitch.</em>
          </h1>
          <p className="hero-lede">
            Handmade Afghan dresses and formalwear for weddings, Eid and the
            days your family will remember. Made in Pakistan, finished to your
            measurements, sent to your door.
          </p>
          <div className="hero-actions">
            <Link className="button button--dark" href="/collection">
              See the collection
            </Link>
            <Link className="text-link" href="/how-it-works">
              How ordering works <ChevronRight size={16} />
            </Link>
          </div>
          <div className="hero-note">
            <span className="note-rule" />
            Every piece is made after you order it.
          </div>
        </div>
        <div className="hero-art">
          {heroProduct && <ProductGallery product={heroProduct} priority />}
          <div className="hero-art-label">
            <span>Featured piece</span>
            {heroProduct && (
              <Link href={`/product/${heroProduct.slug}`}>
                {heroProduct.name} — View dress
              </Link>
            )}
          </div>
          <div className="hero-art-stamp">
            <span>made</span>
            <strong>slowly</strong>
          </div>
        </div>
      </section>
      <div className="container">
        <TrustStrip />
      </div>
      <section className="home-section container">
        <div className="section-heading">
          <div>
            <p className="eyebrow">The current collection</p>
            <h2>
              {collection.length} pieces, <em>each one different.</em>
            </h2>
          </div>
          <Link className="text-link" href="/collection">
            View all pieces
          </Link>
        </div>
        <div className="featured-grid">
          {featured.map((product, index) => (
            <ProductCard product={product} index={index} key={product.slug} />
          ))}
        </div>
      </section>
      <section className="process-section">
        <div className="container process-layout">
          <div className="process-intro">
            <p className="eyebrow">From message to made</p>
            <h2>
              A simple way to order something <em>personal.</em>
            </h2>
            <p>
              There is no cart and no guessing. Choose the piece you love, pick
              a standard size or send your measurements, and we make it for
              you. WhatsApp is always there for questions.
            </p>
            <Link href="/how-it-works" className="text-link">
              Read the full guide
            </Link>
          </div>
          <div className="steps">
            <div className="step">
              <span>01</span>
              <div>
                <h3>Choose your piece</h3>
                <p>
                  Browse the collection and open the piece you keep coming back
                  to.
                </p>
              </div>
            </div>
            <div className="step">
              <span>02</span>
              <div>
                <h3>Tell us about the fit</h3>
                <p>
                  Select S–XL or enter your measurements with the help beside
                  each field.
                </p>
              </div>
            </div>
            <div className="step">
              <span>03</span>
              <div>
                <h3>
                  {paymentsEnabled() ? "Pay securely" : "Send your order"}
                </h3>
                <p>
                  {paymentsEnabled()
                    ? "Review everything, pay in full through Stripe and we start making your piece."
                    : "Review the order, send the summary and we take it from there."}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

export function HowItWorksContent() {
  return (
    <>
      <section className="page-intro page-intro--short container">
        <p className="eyebrow">Before you order</p>
        <h1>
          The details, <em>plainly.</em>
        </h1>
        <p>
          A made-to-order garment is a conversation, not an impulse purchase.
          Here is what happens after you find a piece.
        </p>
      </section>
      <section className="guide container">
        <div className="guide-toc">
          <span>On this page</span>
          <a href="#order">How to order</a>
          <a href="#payment">Payment</a>
          <a href="#timeline">Timeline & shipping</a>
          <a href="#fit">Fit policy</a>
        </div>
        <div className="guide-content">
          <article id="order">
            <span className="guide-number">01</span>
            <h2>How to order</h2>
            <p>
              Choose a garment from the collection and use its order form. You
              will select a standard size or enter your own measurements, then
              add your preferred colour and any notes for the maker.
            </p>
            <p>
              Before anything is sent, the form shows your complete order back
              to you, including the full price. You can message us on WhatsApp
              at any point with questions.
            </p>
          </article>
          <article id="payment">
            <span className="guide-number">02</span>
            <h2>Payment</h2>
            <p>
              The price shown is the full price, and shipping is included.
              {paymentsEnabled()
                ? " You pay once, in full, through Stripe’s secure checkout. We never see your card details. Production begins as soon as your payment is confirmed, and Stripe emails you a receipt."
                : " Online payment is coming soon. For now, send your order and we will arrange payment with you before production begins."}
            </p>
            <p>
              See our <Link href="/shipping-returns">shipping and refund policy</Link>{" "}
              for what happens if something is not right.
            </p>
          </article>
          <article id="timeline">
            <span className="guide-number">03</span>
            <h2>Timeline & shipping</h2>
            <p>
              Production takes {site.productionTime} from payment. Delivery
              time is additional; we send your tracking details on WhatsApp
              when your piece ships.
            </p>
            <p>
              We deliver to {site.deliveryRegion}, and shipping is included
              in the price. {dutiesNote}
            </p>
          </article>
          <article id="fit">
            <span className="guide-number">04</span>
            <h2>Fit policy</h2>
            <p>
              Every piece is made to your size or measurements, so please check
              them carefully. If something is wrong when it arrives, tell us
              and we will put it right. The details are in our{" "}
              <Link href="/shipping-returns">shipping and refund policy</Link>.
            </p>
          </article>
        </div>
      </section>
      <section className="guide-cta container">
        <div>
          <p className="eyebrow">Ready when you are</p>
          <h2>
            Find the piece you will wear <em>for years.</em>
          </h2>
        </div>
        <Link href="/collection" className="button button--dark">
          Browse the collection
        </Link>
      </section>
    </>
  );
}

export function AboutContent() {
  return (
    <>
      <section className="about-hero container">
        <div>
          <p className="eyebrow">About the maker</p>
          <h1>
            A small studio. <em>Clothes made for you.</em>
          </h1>
        </div>
        <div className="about-hero-note">
          <span className="about-line" />
          The studio is in Pakistan. The inspiration travels much further.
        </div>
      </section>
      <section className="about-story container">
        <div className="about-story-mark">
          <BrandMark className="about-brand-mark" />
        </div>
        <div className="about-story-copy">
          <p className="lead">
            These clothes are made for women who want to arrive at a family
            gathering feeling like themselves — only a little more considered.
          </p>
          <p>
            The maker behind Saffi Boutique works from a small studio in
            Pakistan, producing each piece after it is ordered. The work is slow
            by design: fabric is chosen, embroidery is placed by hand, and
            measurements are kept close through the whole process.
          </p>
          <p>
            Many customers live in the UK, Germany and the USA. They are buying
            for weddings, Eid and family events; for a daughter’s engagement, a
            sister’s nikkah or simply the rare evening everyone is in one room.
          </p>
          <p>
            That is why the collection stays small. Each piece has space for a
            personal conversation. If you have a colour in mind or need a change
            to a sleeve, hem or neckline, tell us. The maker will say what is
            possible.
          </p>
        </div>
      </section>
      <section className="about-values">
        <div className="container values-grid">
          <div>
            <Compass size={21} />
            <h3>Craft over quantity</h3>
            <p>
              Each garment is cut and finished with attention, not pulled from a
              warehouse shelf.
            </p>
          </div>
          <div>
            <MessageCircle size={21} />
            <h3>A clear conversation</h3>
            <p>
              Every order has a reference, a clear price and a real person on
              WhatsApp to answer your questions.
            </p>
          </div>
          <div>
            <Globe2 size={21} />
            <h3>Made here, worn everywhere</h3>
            <p>
              The studio is in Pakistan; the clothes are made for celebrations
              across the world.
            </p>
          </div>
        </div>
      </section>
      <section className="about-close container">
        <p className="eyebrow">Come see the work</p>
        <h2>
          Start with a piece. <em>Make it yours.</em>
        </h2>
        <Link href="/collection" className="text-link">
          Open the collection
        </Link>
      </section>
    </>
  );
}
