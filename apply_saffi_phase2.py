from pathlib import Path

root = Path('/home/ubuntu/afghan-clothing-catalogue')
app = root / 'client/src/App.tsx'
text = app.read_text()
replacements = [
    ('Atelier Kabul', 'Saffi Boutique'),
    ('      <div className="swatch-caption">\n        <span>Studio placeholder</span>\n        <strong>{product.name}</strong>\n      </div>\n      <span className="swatch-number">{String(productData.indexOf(product) + 1).padStart(2, "0")}</span>', '      <div className="swatch-caption">\n        <span>Studio preview</span>\n      </div>'),
    ('<div className="product-card-image"><ProductSwatch product={product} /><span className="card-index">{String(index + 1).padStart(2, "0")}</span></div>', '<div className="product-card-image"><ProductSwatch product={product} /></div>'),
    ('<span className="card-link">View piece <ArrowUpRight size={15} /></span>', '<span className="card-link">View piece</span>'),
    ('<div className="hero-art-label"><span>01 / 15</span><span>Emerald Embroidered Gown</span></div>', '<div className="hero-art-label"><span>Featured piece</span><span>Emerald Embroidered Gown</span></div>'),
]
for old, new in replacements:
    if old not in text:
        raise SystemExit(f'Missing expected App.tsx fragment: {old[:80]}')
    text = text.replace(old, new)
# Remove arrow icons from CTA/link labels while retaining arrows used as functional navigation icons.
text = text.replace('Browse pieces <ArrowUpRight size={15} />', 'Browse pieces')
text = text.replace('See the collection <ArrowUpRight size={17} />', 'See the collection')
text = text.replace('View all pieces <ArrowUpRight size={16} />', 'View all pieces')
text = text.replace('Order this piece <ArrowUpRight size={17} />', 'Order this piece')
text = text.replace('Browse the collection <ArrowUpRight size={17} />', 'Browse the collection')
text = text.replace('Open the collection <ArrowUpRight size={16} />', 'Open the collection')
text = text.replace('Read the full guide <ArrowUpRight size={16} />', 'Read the full guide')
text = text.replace('Before you order <ArrowUpRight size={16} />', 'Before you order')
text = text.replace('Back to collection <ArrowUpRight size={16} />', 'Back to collection')
text = text.replace('Open WhatsApp message <ArrowUpRight size={17} />', 'Open WhatsApp message')
text = text.replace('Review my order <ArrowUpRight size={17} />', 'Review my order')
text = text.replace('Continue to details <ArrowUpRight size={17} />', 'Continue to details')
text = text.replace('Send order on WhatsApp <MessageCircle size={17} />', 'Send order on WhatsApp <MessageCircle size={17} />')
# Remove now-unused arrow import only if no JSX usage remains.
if '<ArrowUpRight' not in text:
    text = text.replace('  ArrowUpRight,\n', '')
app.write_text(text)

css = root / 'client/src/index.css'
style = css.read_text()
style = style.replace('letter-spacing: .11em; line-height: 1.3; text-transform: uppercase;', 'letter-spacing: .02em; line-height: 1.3; text-transform: none;')
style = style.replace('.swatch-caption strong { max-width: 220px; color: white; font-family: var(--display); font-size: 17px; font-weight: 500; line-height: 1; }\n', '')
style = style.replace('.swatch-number { position: absolute; z-index: 5; top: 17px; right: 19px; color: rgba(255,255,255,.8); font-family: var(--display); font-size: 12px; }\n', '')
style = style.replace('.card-index { position: absolute; top: 14px; left: 15px; z-index: 6; color: rgba(255,255,255,.85); font-family: var(--display); font-size: 11px; }\n', '')
style = style.replace('.order-summary .swatch-caption, .order-summary .swatch-number { display: none; }', '.order-summary .swatch-caption { display: none; }')
css.write_text(style)

html = root / 'client/index.html'
html_text = html.read_text().replace('Atelier Kabul', 'Saffi Boutique')
html.write_text(html_text)

readme = root / 'IDE-README.md'
readme_text = readme.read_text().replace('Atelier Kabul', 'Saffi Boutique')
readme.write_text(readme_text)

(root / 'PHASE2-CHANGES.md').write_text('''# Saffi Boutique — Phase 2 changes\n\nApplied to the editable frontend:\n\n- Rebranded visible Atelier Kabul copy to Saffi Boutique.\n- Removed decorative product numbering from cards and swatches.\n- Removed duplicate product names from swatch overlays.\n- Removed arrow-suffixed CTA labels.\n- Changed eyebrow labels from tracked all-caps to normal sentence case styling.\n- Kept the existing responsive collection, product, order, WhatsApp, guide, and about flows intact.\n\nStill blocked by client input: real product photos, confirmed measurement fields, final fit/return wording, custom design-from-photo policy, social handles, domain choice, and Supabase credentials for the admin/database phase.\n''')
print('Applied Saffi Boutique Phase 2 refinements.')
