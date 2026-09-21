import Link from "next/link";
import { whatsappLink } from "@/lib/site";
export function Footer() {
  const whatsapp = whatsappLink();
  return (
    <footer className="site-footer">
      <div className="footer-main">
        <div>
          <Link href="/" className="wordmark wordmark--footer">
            <span className="wordmark-mark">آ</span>
            <span>
              Saffi
              <br />
              Boutique
            </span>
          </Link>
          <p className="footer-intro">
            Handmade in Pakistan. Delivery to European countries and the USA.
          </p>
        </div>
        <div className="footer-links">
          <div>
            <span className="footer-label">Explore</span>
            <Link href="/collection">Collection</Link>
            <Link href="/how-it-works">How it works</Link>
            <Link href="/about">About the maker</Link>
          </div>
          <div>
            <span className="footer-label">Start here</span>
            <Link href="/collection">Find a piece</Link>
            {whatsapp && <a href={whatsapp}>Message on WhatsApp</a>}
          </div>
        </div>
      </div>
      <div className="footer-bottom">
        <span>Made carefully, one order at a time.</span>
        <span>© {new Date().getFullYear()} Saffi Boutique</span>
      </div>
    </footer>
  );
}
