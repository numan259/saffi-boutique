import { FormEvent, type CSSProperties, type ReactNode, useMemo, useState } from "react";
import { Link, Route, Switch, useLocation, useRoute } from "wouter";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Clock3,
  Compass,
  Globe2,
  Menu,
  MessageCircle,
  Ruler,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import productData from "./data/products.json";

type Product = (typeof productData)[number];
type FitChoice = "standard" | "custom";
type Unit = "cm" | "in";

type MeasurementKey =
  | "bust"
  | "waist"
  | "hips"
  | "shoulder"
  | "sleeve"
  | "length"
  | "height";

const WHATSAPP_NUMBER = "923001234567";
const categories = ["all", "formal", "dresses", "sets", "outerwear"];
const categoryLabels: Record<string, string> = {
  all: "All pieces",
  formal: "Formalwear",
  dresses: "Dresses",
  sets: "Sets",
  outerwear: "Outerwear",
};

const measurementFields: {
  key: MeasurementKey;
  label: string;
  hint: string;
  min: number;
  max: number;
}[] = [
  { key: "bust", label: "Bust", hint: "Measure around the fullest part, keeping the tape level.", min: 60, max: 180 },
  { key: "waist", label: "Waist", hint: "Measure around your natural waist, without pulling tight.", min: 50, max: 160 },
  { key: "hips", label: "Hips", hint: "Measure around the fullest part of your hips.", min: 70, max: 190 },
  { key: "shoulder", label: "Shoulder", hint: "Measure from shoulder point to shoulder point across your back.", min: 25, max: 70 },
  { key: "sleeve", label: "Sleeve length", hint: "Measure from the shoulder point to where you want the sleeve to end.", min: 20, max: 100 },
  { key: "length", label: "Total length", hint: "Measure from the shoulder down to your preferred hem.", min: 70, max: 190 },
  { key: "height", label: "Height", hint: "Your full height, without shoes.", min: 120, max: 220 },
];

const sizeChart = [
  { size: "S", bust: 86, waist: 70, hips: 94 },
  { size: "M", bust: 92, waist: 76, hips: 100 },
  { size: "L", bust: 100, waist: 84, hips: 108 },
  { size: "XL", bust: 108, waist: 92, hips: 116 },
];

const productBySlug = (slug: string) => productData.find((product) => product.slug === slug);
const money = (value: number) => `$${value}`;
const toInches = (cm: number) => Math.round((cm / 2.54) * 10) / 10;
const displayMeasurement = (value: number, unit: Unit) => (unit === "cm" ? `${value} cm` : `${toInches(value)} in`);

function ProductSwatch({ product, large = false }: { product: Product; large?: boolean }) {
  return (
    <div
      className={`product-swatch ${large ? "product-swatch--large" : ""}`}
      style={{ "--swatch": product.accent } as CSSProperties}
      aria-label={`${product.name} placeholder image`}
      role="img"
    >
      <div className="swatch-glow" />
      <div className="swatch-dress" aria-hidden="true">
        <span className="dress-neck" />
        <span className="dress-body" />
        <span className="dress-skirt" />
        <span className="dress-sleeve dress-sleeve--left" />
        <span className="dress-sleeve dress-sleeve--right" />
      </div>
      <div className="swatch-caption">
        <span>Studio preview</span>
      </div>
    </div>
  );
}

function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [location] = useLocation();
  const navItems = [
    ["Collection", "/collection"],
    ["How it works", "/how-it-works"],
    ["About the maker", "/about"],
  ];

  return (
    <header className="site-header">
      <div className="header-inner">
        <Link href="/" className="wordmark" onClick={() => setMenuOpen(false)}>
          <span className="wordmark-mark">آ</span>
          <span>Atelier<br />Kabul</span>
        </Link>
        <nav className={`main-nav ${menuOpen ? "main-nav--open" : ""}`} aria-label="Primary navigation">
          {navItems.map(([label, href]) => (
            <Link
              href={href}
              key={href}
              className={location === href ? "nav-link nav-link--active" : "nav-link"}
              onClick={() => setMenuOpen(false)}
            >
              {label}
            </Link>
          ))}
          <Link href="/collection" className="header-cta" onClick={() => setMenuOpen(false)}>
            Browse pieces
          </Link>
        </nav>
        <button className="menu-button" aria-label={menuOpen ? "Close menu" : "Open menu"} onClick={() => setMenuOpen((open) => !open)}>
          {menuOpen ? <X size={21} /> : <Menu size={21} />}
        </button>
      </div>
    </header>
  );
}

function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-main">
        <div>
          <div className="wordmark wordmark--footer"><span className="wordmark-mark">آ</span><span>Atelier<br />Kabul</span></div>
          <p className="footer-intro">Handmade Afghan formalwear, made to order in Pakistan and sent worldwide.</p>
        </div>
        <div className="footer-links">
          <div><span className="footer-label">Explore</span><Link href="/collection">Collection</Link><Link href="/how-it-works">How it works</Link><Link href="/about">About the maker</Link></div>
          <div><span className="footer-label">Start here</span><Link href="/collection">Find a piece</Link><a href={`https://wa.me/${WHATSAPP_NUMBER}`}>Message on WhatsApp</a><span>Worldwide shipping</span></div>
        </div>
      </div>
      <div className="footer-bottom"><span>Made carefully, one order at a time.</span><span>© 2026 Saffi Boutique</span></div>
    </footer>
  );
}

function PageFrame({ children }: { children: ReactNode }) {
  return <><SiteHeader /><main>{children}</main><Footer /></>;
}

function TrustStrip() {
  return (
    <section className="trust-strip" aria-label="Order facts">
      <div className="trust-item"><span className="trust-icon"><Sparkles size={17} /></span><div><strong>Handmade to order</strong><span>2–3 weeks in the studio</span></div></div>
      <div className="trust-item"><span className="trust-icon"><Globe2 size={17} /></span><div><strong>Worldwide shipping</strong><span>Already included in the price</span></div></div>
      <div className="trust-item"><span className="trust-icon"><ShieldCheck size={17} /></span><div><strong>Deposit now</strong><span>Remainder on delivery</span></div></div>
    </section>
  );
}

function ProductCard({ product, index }: { product: Product; index: number }) {
  return (
    <Link href={`/product/${product.slug}`} className={`product-card product-card--${index % 3}`}>
      <div className="product-card-image"><ProductSwatch product={product} /></div>
      <div className="product-card-meta"><div><h3>{product.name}</h3><p>{product.fabric}</p></div><strong>{money(product.price_usd)}</strong></div>
      <span className="card-link">View piece</span>
    </Link>
  );
}

function Home() {
  const featured = productData.slice(0, 3);
  return (
    <PageFrame>
      <section className="hero container">
        <div className="hero-copy">
          <p className="eyebrow">A small studio, a long tradition</p>
          <h1>Clothes with a story <em>in every stitch.</em></h1>
          <p className="hero-lede">Handmade Afghan dresses and formalwear for weddings, Eid and the days your family will remember. Made in Pakistan, finished to your measurements, sent to your door.</p>
          <div className="hero-actions"><Link className="button button--dark" href="/collection">See the collection</Link><Link className="text-link" href="/how-it-works">How ordering works <ChevronRight size={16} /></Link></div>
          <div className="hero-note"><span className="note-rule" />Every piece is made after you order it.</div>
        </div>
        <div className="hero-art">
          <ProductSwatch product={productData[0]} large />
          <div className="hero-art-label"><span>Featured piece</span><span>Emerald Embroidered Gown</span></div>
          <div className="hero-art-stamp"><span>made</span><strong>slowly</strong></div>
        </div>
      </section>
      <div className="container"><TrustStrip /></div>
      <section className="home-section container">
        <div className="section-heading"><div><p className="eyebrow">The current collection</p><h2>Fifteen pieces, <em>each one different.</em></h2></div><Link className="text-link" href="/collection">View all pieces</Link></div>
        <div className="featured-grid">{featured.map((product, index) => <ProductCard product={product} index={index} key={product.slug} />)}</div>
      </section>
      <section className="process-section">
        <div className="container process-layout"><div className="process-intro"><p className="eyebrow">From message to made</p><h2>A simple way to order something <em>personal.</em></h2><p>There is no cart and no guessing. Tell us which piece you like, choose a standard size or send measurements, then we confirm the details on WhatsApp.</p><Link href="/how-it-works" className="text-link">Read the full guide</Link></div><div className="steps"><div className="step"><span>01</span><div><h3>Choose your piece</h3><p>Browse the collection and open the piece you keep coming back to.</p></div></div><div className="step"><span>02</span><div><h3>Tell us about the fit</h3><p>Select S–XL or enter your measurements with the help beside each field.</p></div></div><div className="step"><span>03</span><div><h3>Confirm on WhatsApp</h3><p>Review the order, send the summary and we take it from there.</p></div></div></div></div>
      </section>
      <section className="home-note container"><div className="note-quote">“The clothes are made for the occasion, but also for the person wearing them.”</div><div className="note-signature"><span>— The maker</span><span className="signature-line" /></div></section>
    </PageFrame>
  );
}

function Collection() {
  const [category, setCategory] = useState("all");
  const visibleProducts = useMemo(() => category === "all" ? productData : productData.filter((product) => product.category === category), [category]);
  return <PageFrame><section className="page-intro container"><p className="eyebrow">The collection</p><h1>Fifteen garments, <em>made slowly.</em></h1><p>Every piece is made to order in a small tailoring studio. Prices include worldwide shipping.</p></section><section className="collection-section container"><div className="filter-row" aria-label="Filter collection">{categories.map((item) => <button key={item} className={`filter-button ${category === item ? "filter-button--active" : ""}`} onClick={() => setCategory(item)}>{categoryLabels[item]}</button>)}<span className="filter-count">{visibleProducts.length} {visibleProducts.length === 1 ? "piece" : "pieces"}</span></div><div className="collection-grid">{visibleProducts.map((product, index) => <ProductCard product={product} index={index} key={product.slug} />)}</div></section></PageFrame>;
}

function ProductPage() {
  const [, params] = useRoute("/product/:slug");
  const product = params ? productBySlug(params.slug) : undefined;
  if (!product) return <PageFrame><NotFoundContent /></PageFrame>;
  return <PageFrame><section className="product-detail container"><Link href="/collection" className="back-link"><ArrowLeft size={15} /> Back to collection</Link><div className="product-detail-grid"><div className="product-detail-visual"><ProductSwatch product={product} large /><div className="visual-caption"><span>Studio placeholder / {String(productData.indexOf(product) + 1).padStart(2, "0")}</span><span>Photography will be added as pieces are updated.</span></div></div><div className="product-detail-copy"><p className="eyebrow">{categoryLabels[product.category]}</p><h1>{product.name}</h1><div className="product-price">{money(product.price_usd)} <span>including worldwide shipping</span></div><p className="product-description">{product.description}</p><dl className="product-facts"><div><dt>Fabric</dt><dd>{product.fabric}</dd></div><div><dt>Made in</dt><dd>Pakistan, by hand</dd></div><div><dt>Production</dt><dd>{product.production_days} days</dd></div></dl><div className="custom-options"><p>Can be customised for</p><div>{product.customisable.map((option) => <span key={option}>{option}</span>)}</div></div><Link href={`/order/${product.slug}`} className="button button--dark button--wide">Order this piece</Link><p className="detail-help"><MessageCircle size={17} /> Questions before ordering? <a href={`https://wa.me/${WHATSAPP_NUMBER}`}>Message us on WhatsApp</a></p></div></div></section><section className="product-aftercare container"><div><Clock3 size={22} /><h2>Made after you order.</h2><p>We start cutting once your deposit is confirmed. Allow {Math.ceil(product.production_days / 7)} weeks for production, plus delivery time to your country.</p></div><div><Ruler size={22} /><h2>Fit, your way.</h2><p>Choose a standard size or send custom measurements. The order form keeps all the details together so nothing gets lost in a chat.</p></div><Link href="/how-it-works" className="text-link">Before you order</Link></section></PageFrame>;
}

function HowItWorks() {
  return <PageFrame><section className="page-intro page-intro--short container"><p className="eyebrow">Before you order</p><h1>The details, <em>plainly.</em></h1><p>A made-to-order garment is a conversation, not an impulse purchase. Here is what happens after you find a piece.</p></section><section className="guide container"><div className="guide-toc"><span>On this page</span><a href="#order">How to order</a><a href="#deposit">Deposit & payment</a><a href="#timeline">Timeline & shipping</a><a href="#fit">Fit policy</a></div><div className="guide-content"><article id="order"><span className="guide-number">01</span><h2>How to order</h2><p>Choose a garment from the collection and use its order form. You will select a standard size or enter your own measurements, then add your preferred colour and any notes for the maker.</p><p>Before anything is sent, the form shows your complete order back to you. When you send it, WhatsApp opens with a tidy summary that we can confirm together.</p></article><article id="deposit"><span className="guide-number">02</span><h2>Deposit & payment</h2><p>A deposit is paid up front so we can purchase fabric and reserve studio time. The remaining balance is paid when the garment is ready and before delivery.</p><p>There is no card checkout on this site. Payment details are confirmed privately on WhatsApp after we review your order.</p></article><article id="timeline"><span className="guide-number">03</span><h2>Timeline & shipping</h2><p>Most pieces take 2–3 weeks to make. The exact production time is listed on each garment, beginning once your measurements and deposit are confirmed.</p><p>Prices include worldwide shipping. Import duties or local taxes may apply in your country and are the buyer’s responsibility if charged by customs.</p></article><article id="fit"><span className="guide-number">04</span><h2>Fit policy</h2><p className="placeholder-copy">[PLACEHOLDER — confirm with client] Please confirm the fit, alteration and returns policy with the maker before launch. We will add the agreed wording here.</p></article></div></section><section className="guide-cta container"><div><p className="eyebrow">Ready when you are</p><h2>Find the piece you will wear <em>for years.</em></h2></div><Link href="/collection" className="button button--dark">Browse the collection</Link></section></PageFrame>;
}

function About() {
  return <PageFrame><section className="about-hero container"><div><p className="eyebrow">About the maker</p><h1>One tailor, <em>fifteen pieces,</em> a lifetime of practice.</h1></div><div className="about-hero-note"><span className="about-line" />The studio is in Pakistan. The inspiration travels much further.</div></section><section className="about-story container"><div className="about-story-mark">آ</div><div className="about-story-copy"><p className="lead">These clothes are made for women who want to arrive at a family gathering feeling like themselves — only a little more considered.</p><p>The maker behind Saffi Boutique works from a small studio in Pakistan, producing each piece after it is ordered. The work is slow by design: fabric is chosen, embroidery is placed by hand, and measurements are kept close through the whole process.</p><p>Many customers live in the UK, Germany and the USA. They are buying for weddings, Eid and family events; for a daughter’s engagement, a sister’s nikkah or simply the rare evening everyone is in one room.</p><p>That is why the collection stays small. Fifteen garments are easier to know properly than a catalogue of hundreds. If you have a colour in mind or need a change to a sleeve, hem or neckline, tell us. The maker will say what is possible.</p></div></section><section className="about-values"><div className="container values-grid"><div><Compass size={21} /><h3>Craft over quantity</h3><p>Each garment is cut and finished with attention, not pulled from a warehouse shelf.</p></div><div><MessageCircle size={21} /><h3>A clear conversation</h3><p>Your order arrives in one readable WhatsApp summary, with the fit details right beside it.</p></div><div><Globe2 size={21} /><h3>Made here, worn everywhere</h3><p>The studio is in Pakistan; the clothes are made for celebrations across the world.</p></div></div></section><section className="about-close container"><p className="eyebrow">Come see the work</p><h2>Start with a piece. <em>Make it yours.</em></h2><Link href="/collection" className="text-link">Open the collection</Link></section></PageFrame>;
}

function MeasurementHelp({ field }: { field: (typeof measurementFields)[number] }) {
  return <span className="measurement-help"><CircleHelp size={14} /><span>{field.hint}</span></span>;
}

function OrderPage() {
  const [, params] = useRoute("/order/:slug");
  const product = params ? productBySlug(params.slug) : undefined;
  const [step, setStep] = useState(1);
  const [fit, setFit] = useState<FitChoice>("standard");
  const [unit, setUnit] = useState<Unit>("cm");
  const [size, setSize] = useState("");
  const [measurements, setMeasurements] = useState<Record<MeasurementKey, string>>({ bust: "", waist: "", hips: "", shoulder: "", sleeve: "", length: "", height: "" });
  const [colour, setColour] = useState("");
  const [options, setOptions] = useState<Record<string, string>>({});
  const [contact, setContact] = useState({ name: "", email: "", whatsapp: "", country: "" });
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [orderRef, setOrderRef] = useState("");
  const [waLink, setWaLink] = useState("");

  if (!product) return <PageFrame><NotFoundContent /></PageFrame>;

  const setMeasurement = (key: MeasurementKey, value: string) => setMeasurements((current) => ({ ...current, [key]: value }));
  const setOption = (key: string, value: string) => setOptions((current) => ({ ...current, [key]: value }));
  const validateDetails = () => {
    const nextErrors: Record<string, string> = {};
    if (fit === "standard" && !size) nextErrors.size = "Choose a standard size.";
    if (fit === "custom") {
      measurementFields.forEach((field) => {
        const raw = measurements[field.key];
        const value = Number(raw);
        const min = unit === "cm" ? field.min : toInches(field.min);
        const max = unit === "cm" ? field.max : toInches(field.max);
        if (!raw) nextErrors[field.key] = "Add a measurement to continue.";
        else if (!Number.isFinite(value) || value < min || value > max) nextErrors[field.key] = `Use a number between ${min} and ${max} ${unit}.`;
      });
    }
    if (!contact.name.trim()) nextErrors.name = "Add your name.";
    if (!/^\S+@\S+\.\S+$/.test(contact.email)) nextErrors.email = "Enter a valid email address.";
    if (contact.whatsapp.trim().length < 7) nextErrors.whatsapp = "Include your country code and WhatsApp number.";
    if (!contact.country) nextErrors.country = "Choose your delivery country.";
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };
  const buildWhatsappMessage = (reference: string) => {
    const fitLine = fit === "standard" ? `Standard size: ${size}` : `Custom measurements (${unit}):\n${measurementFields.map((field) => `- ${field.label}: ${measurements[field.key]} ${unit}`).join("\n")}`;
    const customLines = [`Colour: ${colour || "Maker's choice / to confirm"}`, ...product.customisable.map((option) => `${option}: ${options[option] || "No preference"}`)].join("\n");
    return `Hello, I would like to order from Saffi Boutique.\n\nORDER ${reference}\nPiece: ${product.name}\nPrice: ${money(product.price_usd)} (worldwide shipping included)\n\nFIT\n${fitLine}\n\nCUSTOMISATION\n${customLines}\n\nCONTACT\nName: ${contact.name}\nEmail: ${contact.email}\nWhatsApp: ${contact.whatsapp}\nDelivery country: ${contact.country}\n\nNotes\n${notes || "None"}\n\nPlease confirm the deposit and next steps.`;
  };
  const handleContinue = () => {
    if (step === 1) { setStep(2); return; }
    if (step === 2) { if (validateDetails()) setStep(3); return; }
  };
  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const reference = `AF-2609-${Math.floor(1000 + Math.random() * 9000)}`;
    const message = buildWhatsappMessage(reference);
    const link = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
    setOrderRef(reference); setWaLink(link); setSubmitted(true);
    window.open(link, "_blank", "noopener,noreferrer");
  };

  if (submitted) return <PageFrame><section className="confirmation container"><div className="confirmation-mark"><Check size={30} /></div><p className="eyebrow">Order summary ready</p><h1>Thank you, <em>{contact.name.split(" ")[0] || "there"}.</em></h1><p className="confirmation-lede">Your order reference is <strong>{orderRef}</strong>. We opened WhatsApp with the full details so the maker can confirm the fit, deposit and timeline with you.</p><a className="button button--dark" href={waLink} target="_blank" rel="noreferrer">Open WhatsApp message</a><div className="confirmation-next"><span>What happens next</span><p>Keep your reference handy. Once the details and deposit are confirmed, production begins. You can return to the collection while you wait.</p><Link href="/collection" className="text-link">Back to collection</Link></div></section></PageFrame>;

  return <PageFrame><section className="order-page container"><div className="order-heading"><div><Link href={`/product/${product.slug}`} className="back-link"><ArrowLeft size={15} /> Back to {product.name}</Link><p className="eyebrow">Order form</p><h1>Let’s make it <em>yours.</em></h1></div><div className="order-progress" aria-label={`Step ${step} of 3`}><span className={step >= 1 ? "progress-dot progress-dot--active" : "progress-dot"}>01</span><i /><span className={step >= 2 ? "progress-dot progress-dot--active" : "progress-dot"}>02</span><i /><span className={step >= 3 ? "progress-dot progress-dot--active" : "progress-dot"}>03</span></div></div><div className="order-layout"><aside className="order-summary"><ProductSwatch product={product} /><div className="order-summary-copy"><span>Selected piece</span><h2>{product.name}</h2><strong>{money(product.price_usd)}</strong></div><div className="summary-fact"><Clock3 size={16} /><span>Made in {product.production_days} days</span></div><div className="summary-fact"><Globe2 size={16} /><span>Worldwide shipping included</span></div></aside><form className="order-form" onSubmit={handleSubmit} noValidate>{step === 1 && <div className="form-step"><div className="step-heading"><span>01 / Fit</span><h2>How should we make it?</h2><p>Choose a standard size or send measurements. You can change your mind before the final review.</p></div><div className="fit-choice-grid"><button type="button" className={`fit-choice ${fit === "standard" ? "fit-choice--active" : ""}`} onClick={() => setFit("standard")}><span className="choice-radio">{fit === "standard" && <i />}</span><span><strong>Standard size</strong><small>S, M, L or XL with the chart below.</small></span><ChevronRight size={18} /></button><button type="button" className={`fit-choice ${fit === "custom" ? "fit-choice--active" : ""}`} onClick={() => setFit("custom")}><span className="choice-radio">{fit === "custom" && <i />}</span><span><strong>Custom measurements</strong><small>Best for a closer fit. We guide you through each field.</small></span><Ruler size={18} /></button></div><div className="unit-row"><div><strong>Measurement unit</strong><span>Use the system you know.</span></div><div className="unit-toggle"><button type="button" className={unit === "cm" ? "unit-active" : ""} onClick={() => setUnit("cm")}>cm</button><button type="button" className={unit === "in" ? "unit-active" : ""} onClick={() => setUnit("in")}>inches</button></div></div>{fit === "standard" ? <div className="size-selector"><label htmlFor="size">Select your size <span>Required</span></label><div className="size-options">{["S", "M", "L", "XL"].map((item) => <button type="button" key={item} className={size === item ? "size-option size-option--active" : "size-option"} onClick={() => { setSize(item); setErrors((current) => ({ ...current, size: "" })); }}>{item}</button>)}</div>{errors.size && <p className="field-error">{errors.size}</p>}<div className="size-chart"><div className="chart-head"><strong>Garment measurements</strong><span>Approx. in {unit}</span></div><div className="chart-row chart-row--labels"><span>Size</span><span>Bust</span><span>Waist</span><span>Hips</span></div>{sizeChart.map((row) => <div className="chart-row" key={row.size}><span><strong>{row.size}</strong></span><span>{displayMeasurement(row.bust, unit)}</span><span>{displayMeasurement(row.waist, unit)}</span><span>{displayMeasurement(row.hips, unit)}</span></div>)}</div><p className="form-note"><CircleHelp size={15} /> Between sizes? Choose custom measurements for a closer fit.</p></div> : <div className="measurement-section"><div className="measurement-diagram"><div className="measure-figure" aria-hidden="true"><span className="figure-head" /><span className="figure-torso" /><span className="measure-line measure-line--bust" /><span className="measure-line measure-line--waist" /><span className="measure-line measure-line--hips" /></div><div><strong>Measure over light clothing</strong><p>Keep the tape close to the body, but not tight. The maker will check any unusual proportions with you.</p></div></div><div className="measurement-grid">{measurementFields.map((field) => <div className="field-group" key={field.key}><label htmlFor={field.key}>{field.label} <span>Required</span></label><div className="input-with-unit"><input id={field.key} inputMode="decimal" value={measurements[field.key]} onChange={(event) => setMeasurement(field.key, event.target.value)} aria-describedby={`${field.key}-hint ${field.key}-error`} /><span>{unit}</span></div><MeasurementHelp field={field} />{errors[field.key] && <p id={`${field.key}-error`} className="field-error">{errors[field.key]}</p>}</div>)}</div></div>}<div className="form-actions"><span>Step 1 of 3</span><button type="button" className="button button--dark" onClick={handleContinue}>Continue to details</button></div></div>}
{step === 2 && <div className="form-step"><div className="step-heading"><span>02 / Details</span><h2>The finishing touches.</h2><p>Tell us how to reach you and any choices you already have in mind. Nothing is final until we confirm it together.</p></div><div className="details-block"><div className="block-label"><span>Customisation</span><small>Optional</small></div><div className="field-grid"><div className="field-group"><label htmlFor="colour">Preferred colour</label><input id="colour" placeholder="For example, deep blue" value={colour} onChange={(event) => setColour(event.target.value)} /></div>{product.customisable.map((option) => <div className="field-group" key={option}><label htmlFor={option}>{option}</label><input id={option} placeholder="No preference" value={options[option] || ""} onChange={(event) => setOption(option, event.target.value)} /></div>)}</div></div><div className="details-block"><div className="block-label"><span>Your contact</span><small>Required</small></div><div className="field-grid"><div className="field-group"><label htmlFor="name">Full name</label><input id="name" autoComplete="name" value={contact.name} onChange={(event) => setContact({ ...contact, name: event.target.value })} />{errors.name && <p className="field-error">{errors.name}</p>}</div><div className="field-group"><label htmlFor="email">Email address</label><input id="email" type="email" autoComplete="email" value={contact.email} onChange={(event) => setContact({ ...contact, email: event.target.value })} />{errors.email && <p className="field-error">{errors.email}</p>}</div><div className="field-group"><label htmlFor="whatsapp">WhatsApp number</label><input id="whatsapp" type="tel" autoComplete="tel" placeholder="+44 7000 000000" value={contact.whatsapp} onChange={(event) => setContact({ ...contact, whatsapp: event.target.value })} />{errors.whatsapp && <p className="field-error">{errors.whatsapp}</p>}</div><div className="field-group"><label htmlFor="country">Delivery country</label><select id="country" value={contact.country} onChange={(event) => setContact({ ...contact, country: event.target.value })}><option value="">Choose a country</option><option>United Kingdom</option><option>Germany</option><option>United States</option><option>Canada</option><option>Australia</option><option>Other</option></select>{errors.country && <p className="field-error">{errors.country}</p>}</div></div></div><div className="details-block"><div className="block-label"><span>Notes for the maker</span><small>Optional</small></div><textarea rows={5} placeholder="A wedding date, a sleeve preference, or anything else we should know." value={notes} onChange={(event) => setNotes(event.target.value)} /></div><div className="form-actions"><button type="button" className="back-button" onClick={() => setStep(1)}><ArrowLeft size={16} /> Back</button><button type="button" className="button button--dark" onClick={handleContinue}>Review my order</button></div></div>}
{step === 3 && <div className="form-step"><div className="step-heading"><span>03 / Review</span><h2>Check every detail.</h2><p>Take a moment. We send exactly this summary to WhatsApp, so your measurements and preferences arrive together.</p></div><div className="review-card"><div className="review-section"><div><span>Fit</span><button type="button" onClick={() => setStep(1)}>Edit</button></div><p>{fit === "standard" ? `Standard size ${size}` : `Custom measurements in ${unit}`}</p>{fit === "custom" && <ul>{measurementFields.map((field) => <li key={field.key}><span>{field.label}</span><strong>{measurements[field.key]} {unit}</strong></li>)}</ul>}</div><div className="review-section"><div><span>Customisation</span><button type="button" onClick={() => setStep(2)}>Edit</button></div><p>{colour || "No colour preference"}</p>{product.customisable.map((option) => <p className="review-subline" key={option}>{option}: {options[option] || "No preference"}</p>)}</div><div className="review-section"><div><span>Contact</span><button type="button" onClick={() => setStep(2)}>Edit</button></div><p>{contact.name}</p><p className="review-subline">{contact.email} · {contact.whatsapp}</p><p className="review-subline">Deliver to {contact.country}</p></div><div className="review-section"><div><span>Notes</span><button type="button" onClick={() => setStep(2)}>Edit</button></div><p>{notes || "No notes"}</p></div></div><div className="review-total"><span>{product.name}<small>Deposit and payment details are confirmed on WhatsApp.</small></span><strong>{money(product.price_usd)}</strong></div><div className="form-actions"><button type="button" className="back-button" onClick={() => setStep(2)}><ArrowLeft size={16} /> Back</button><button type="submit" className="button button--dark">Send order on WhatsApp <MessageCircle size={17} /></button></div></div>}</form></div></section></PageFrame>;
}

function NotFoundContent() { return <section className="not-found container"><p className="eyebrow">Not found</p><h1>This page has <em>moved on.</em></h1><Link href="/collection" className="button button--dark">Browse the collection</Link></section>; }
function NotFound() { return <PageFrame><NotFoundContent /></PageFrame>; }

export default function App() {
  return <Switch><Route path="/" component={Home} /><Route path="/collection" component={Collection} /><Route path="/product/:slug" component={ProductPage} /><Route path="/order/:slug" component={OrderPage} /><Route path="/how-it-works" component={HowItWorks} /><Route path="/about" component={About} /><Route component={NotFound} /></Switch>;
}
