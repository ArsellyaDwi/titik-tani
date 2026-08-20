import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { createClient } from '@supabase/supabase-js'
import dotenv from 'dotenv'

dotenv.config()

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const srcImagesDir = path.resolve(__dirname, '../src/assets/images')
const publicImagesDir = path.resolve(__dirname, '../public/assets/images')
const publicCommoditiesDir = path.resolve(__dirname, '../public/assets/images/commodities')

if (!fs.existsSync(publicImagesDir)) {
  fs.mkdirSync(publicImagesDir, { recursive: true })
}
if (!fs.existsSync(publicCommoditiesDir)) {
  fs.mkdirSync(publicCommoditiesDir, { recursive: true })
}

const slugFileMap = {
  'kentang-granola-dieng': 'kentang_granola_dieng_1787153720720.jpg',
  'wortel-segar': 'wortel_segar_1787154950483.jpg',
  'tomat-sayur-segar': 'tomat_sayur_segar_1787153764045.jpg',
  'cabai-rawit-merah': 'cabai_rawit_merah_1787153788777.jpg',
  'jagung-pipil-kering': 'jagung_pipil_kering_1787154516904.jpg',
  'kedelai-lokal-kuning': 'kedelai_lokal_kuning_1787154917054.jpg',
  'beras-medium-ir64': 'beras_medium_ir64_1787154535332.jpg',
  'cabai-merah-keriting': 'cabai_merah_keriting_1787153867873.jpg',
  'beras-pandan-wangi': 'beras_pandan_wangi_1787154885555.jpg',
  'bawang-putih-honan': 'bawang_putih_honan_1787154556352.jpg',
  'bawang-merah-brebes': 'bawang_merah_brebes_1787153927548.jpg',
  'kubis-kol-bulat': 'kubis_kol_bulat_1787153946069.jpg',
}

const files = fs.readdirSync(srcImagesDir)

files.forEach(file => {
  const src = path.join(srcImagesDir, file)
  const dest = path.join(publicImagesDir, file)
  fs.copyFileSync(src, dest)
})

for (const [slug, fileName] of Object.entries(slugFileMap)) {
  const src = path.join(srcImagesDir, fileName)
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, path.join(publicCommoditiesDir, `${slug}.jpg`))
    fs.copyFileSync(src, path.join(publicCommoditiesDir, `${slug}.png`))
  }
}

// Copy hero_farmer to public/assets/images/hero-farmer.jpg
const heroFarmerSrc = path.join(srcImagesDir, 'hero_farmer_1787155422700.jpg')
if (fs.existsSync(heroFarmerSrc)) {
  fs.copyFileSync(heroFarmerSrc, path.join(publicImagesDir, 'hero-farmer.jpg'))
}

// Copy rekomendasi_stok to public/assets/images/rekomendasi-stok.jpg
const rekSrc = path.join(srcImagesDir, 'rekomendasi_stok_1787154981213.jpg')
if (fs.existsSync(rekSrc)) {
  fs.copyFileSync(rekSrc, path.join(publicImagesDir, 'rekomendasi-stok.jpg'))
}

// Copy wilayah_jawa to public/assets/images/wilayah-jawa.jpg
const jawaSrc = path.join(srcImagesDir, 'bawang_merah_brebes_1787153927548.jpg')
if (fs.existsSync(jawaSrc)) {
  fs.copyFileSync(jawaSrc, path.join(publicImagesDir, 'wilayah-jawa.jpg'))
}

console.log('Images successfully copied to public folders.')

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

if (supabaseUrl && supabaseKey) {
  const supabase = createClient(supabaseUrl, supabaseKey)
  async function updateDb() {
    for (const [slug, fileName] of Object.entries(slugFileMap)) {
      const { error } = await supabase
        .from('commodities')
        .update({ image_url: `/assets/images/${fileName}` })
        .eq('slug', slug)

      if (error) {
        console.error(`Error updating ${slug}:`, error)
      } else {
        console.log(`Updated ${slug} -> /assets/images/${fileName}`)
      }
    }
  }
  updateDb()
}
