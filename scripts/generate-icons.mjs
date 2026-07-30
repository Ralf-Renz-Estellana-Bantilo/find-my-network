/**
 * Generate PWA icons. Run: node scripts/generate-icons.mjs
 * For production use: npm install sharp, then use generate-icons-sharp.mjs
 */
import { writeFileSync, mkdirSync, existsSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const iconsDir = join(__dirname, '..', 'public', 'icons')
if (!existsSync(iconsDir)) mkdirSync(iconsDir, { recursive: true })

const svgContent = (
    size
) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <rect width="${size}" height="${size}" rx="${Math.round(size * 0.22)}" fill="#0058bd"/>
  <circle cx="${size / 2}" cy="${Math.round(size * 0.42)}" r="${Math.round(size * 0.22)}" fill="white"/>
  <circle cx="${size / 2}" cy="${Math.round(size * 0.42)}" r="${Math.round(size * 0.1)}" fill="#0058bd"/>
  <polygon points="${size / 2},${Math.round(size * 0.72)} ${Math.round(size * 0.4)},${Math.round(size * 0.5)} ${Math.round(size * 0.6)},${Math.round(size * 0.5)}" fill="white"/>
</svg>`

const placeholder = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
    'base64'
)
const sizes = [72, 96, 128, 144, 152, 180, 192, 384, 512]

sizes.forEach((size) => {
    const name = size === 180 ? 'apple-icon-180' : `icon-${size}`
    writeFileSync(join(iconsDir, `${name}.svg`), svgContent(size))
    if (!existsSync(join(iconsDir, `${name}.png`))) {
        writeFileSync(join(iconsDir, `${name}.png`), placeholder)
        console.log(`Created placeholder: ${name}.png`)
    }
})
console.log('✅ Icons generated in public/icons/')
