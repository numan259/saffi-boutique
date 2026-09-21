import fs from 'node:fs/promises';
import sharp from 'sharp';

await fs.mkdir('assets/preview/images/dresses', { recursive: true });
await fs.mkdir('.photo-review', { recursive: true });
const manifest = [];
const tiles = [];
for (let dress = 1; dress <= 15; dress++) {
  const folder = `dress${dress}`;
  const files = (await fs.readdir(folder)).filter(name => /\.jpe?g$/i.test(name))
    .sort((a, b) => Number(a.match(/\.(\d+)\./)[1]) - Number(b.match(/\.(\d+)\./)[1]));
  const images = [];
  for (const file of files) {
    const position = Number(file.match(/\.(\d+)\./)[1]);
    const output = `/images/dresses/dress${dress}-${position}.webp`;
    await sharp(`${folder}/${file}`).rotate().resize({ width: 1400, height: 1800, fit: 'inside', withoutEnlargement: true }).webp({ quality: 82 }).toFile(`assets/preview${output}`);
    images.push(output);
  }
  manifest.push({ folder, images });
  const thumbnail = await sharp(`assets/preview${images[0]}`).resize(240, 310, { fit: 'contain', background: 'white' }).png().toBuffer();
  const label = Buffer.from(`<svg width="240" height="30"><rect width="240" height="30" fill="white"/><text x="10" y="22" font-size="20">dress${dress}</text></svg>`);
  tiles.push({ input: thumbnail, left: ((dress - 1) % 5) * 240, top: Math.floor((dress - 1) / 5) * 340 });
  tiles.push({ input: label, left: ((dress - 1) % 5) * 240, top: Math.floor((dress - 1) / 5) * 340 + 310 });
}
await fs.writeFile('data/photo-manifest.json', JSON.stringify(manifest, null, 2) + '\n');
await sharp({ create: { width: 1200, height: 1020, channels: 3, background: 'white' } }).composite(tiles).jpeg().toFile('.photo-review/covers.jpg');
console.log(`Prepared ${manifest.reduce((n, d) => n + d.images.length, 0)} ordered images.`);
