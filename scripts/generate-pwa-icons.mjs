import sharp from 'sharp'
import { mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const source = join(__dirname, '..', 'public', 'icons', 'location-pin-icon.png')
const outDir = join(__dirname, '..', 'public', 'icons')

const sizes = [72, 96, 128, 144, 152, 180, 192, 384, 512]

await mkdir(outDir, { recursive: true })

for (const size of sizes) {
    const name = size === 180 ? 'apple-icon-180.png' : `icon-${size}.png`
    await sharp(source)
        .resize(size, size, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 0 } })
        .png()
        .toFile(join(outDir, name))
    // eslint-disable-next-line no-console
    console.log(`Wrote ${name} (${size}x${size})`)
}
