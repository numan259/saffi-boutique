import fs from 'node:fs';
import path from 'node:path';

const write = (file, content) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
};
if (fs.existsSync('app/layout.tsx')) {
  throw new Error('Migration already applied. Do not overwrite the Next.js implementation.');
}
// Keep the original Vite implementation as a working reference during migration.
const source = fs.readFileSync('client/src/App.tsx', 'utf8');
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
pkg.scripts = {
  ...pkg.scripts,
  dev: 'next dev', build: 'next build', start: 'next start',
  check: 'tsc --noEmit', lint: 'eslint app components lib tests next.config.ts',
  test: 'vitest run --config vitest.config.ts',
  'dev:legacy': 'vite --host',
  'build:legacy': 'vite build && esbuild server/index.ts --platform=node --packages=external --bundle --format=esm --outdir=dist',
  preview: 'next start',
};
write('package.json', JSON.stringify(pkg, null, 2) + '\n');
write('app/globals.css', fs.readFileSync('client/src/index.css', 'utf8'));
write('data/products.preview.json', fs.readFileSync('client/src/data/products.json', 'utf8'));

let header = source.slice(source.indexOf('function SiteHeader()'), source.indexOf('function Footer()'))
  .replace('function SiteHeader()', 'export function SiteHeader()')
  .replace('const [location] = useLocation();', 'const location = usePathname();')
  .replaceAll('Atelier<br />Kabul', 'Saffi<br />Boutique')
  .replace('aria-label="Primary navigation"', 'id="primary-navigation" aria-label="Primary navigation"')
  .replace('className="menu-button"', 'className="menu-button" aria-controls="primary-navigation" aria-expanded={menuOpen}');
write('components/layout/site-header.tsx', '"use client";\nimport { useState } from "react";\nimport Link from "next/link";\nimport { usePathname } from "next/navigation";\nimport { Menu, X } from "lucide-react";\n\n' + header);

const extract = (name, next) => source.slice(source.indexOf(`function ${name}(`), source.indexOf(`function ${next}(`));
let content = extract('TrustStrip', 'ProductCard') + extract('Home', 'Collection') + extract('HowItWorks', 'About') + extract('About', 'MeasurementHelp');
content = content.replaceAll('function Home()', 'export async function HomeContent()')
  .replace('const featured = productData.slice(0, 3);', 'const productData = await getProducts();\n  const featured = productData.slice(0, 3);')
  .replaceAll('function HowItWorks()', 'export function HowItWorksContent()')
  .replaceAll('function About()', 'export function AboutContent()')
  .replaceAll('<PageFrame>', '<>').replaceAll('</PageFrame>', '</>')
  .replaceAll('ProductSwatch', 'ProductVisual')
  .replace('Fifteen pieces,', '{productData.length} pieces,')
  .replace('Emerald Embroidered Gown</span>', '{productData[0]?.name}</span>')
  .replace('<ProductVisual product={productData[0]} large />', '{productData[0] && <ProductVisual product={productData[0]} large />}')
  .replace('Remainder on delivery', 'Payment details confirmed before production')
  .replace('The remaining balance is paid when the garment is ready and before delivery.', 'The deposit amount and when the remaining balance is due are confirmed with you before production begins.')
  .replace('[PLACEHOLDER — confirm with client] Please confirm the fit, alteration and returns policy with the maker before launch. We will add the agreed wording here.', 'Please discuss fit, alterations and help after delivery with the maker before placing your order.')
  .replace('One tailor, <em>fifteen pieces,</em> a lifetime of practice.', 'A small studio. <em>Clothes made for you.</em>')
  .replace('Fifteen garments are easier to know properly than a catalogue of hundreds.', 'Each piece has space for a personal conversation.');
// Remove the unattributed demo quotation rather than publish it as a maker quote.
content = content.replace(/      <section className="home-note container">.*?<\/section>\r?\n/, '');
write('components/public-content.tsx', 'import Link from "next/link";\nimport { ChevronRight, Sparkles, Globe2, ShieldCheck, Compass, MessageCircle } from "lucide-react";\nimport { getProducts } from "@/lib/repositories/products";\nimport { ProductCard, ProductVisual } from "@/components/catalogue/product-card";\n\n' + content);
