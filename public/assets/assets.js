import kentangGranolaDieng from './images/kentang_granola_dieng_1787153720720.jpg'
import wortelSegar from './images/wortel_segar_1787154950483.jpg'
import tomatSayurSegar from './images/tomat_sayur_segar_1787153764045.jpg'
import cabaiRawitMerah from './images/cabai_rawit_merah_1787153788777.jpg'
import jagungPipilKering from './images/jagung_pipil_kering_1787154516904.jpg'
import kedelaiLokalKuning from './images/kedelai_lokal_kuning_1787154917054.jpg'
import berasMediumIr64 from './images/beras_medium_ir64_1787154535332.jpg'
import cabaiMerahKeriting from './images/cabai_merah_keriting_1787153867873.jpg'
import berasPandanWangi from './images/beras_pandan_wangi_1787154885555.jpg'
import bawangPutihHonan from './images/bawang_putih_honan_1787154556352.jpg'
import bawangMerahBrebes from './images/bawang_merah_brebes_1787153927548.jpg'
import kubisKolBulat from './images/kubis_kol_bulat_1787153946069.jpg'
import heroFarmer from './images/hero_farmer_1787182495599.jpg'
import rekomendasiStok from './images/rekomendasi_stok_1787154981213.jpg'
import wilayahJawa from './images/bawang_merah_brebes_1787153927548.jpg'
import placeholderMascot from './images/placeholder_mascot_1787141057343.jpg'

export const assets = {
  // Commodities (100% Pure White Background)
  kentang_granola_dieng: kentangGranolaDieng,
  wortel_segar: wortelSegar,
  tomat_sayur_segar: tomatSayurSegar,
  cabai_rawit_merah: cabaiRawitMerah,
  jagung_pipil_kering: jagungPipilKering,
  kedelai_lokal_kuning: kedelaiLokalKuning,
  beras_medium_ir64: berasMediumIr64,
  cabai_merah_keriting: cabaiMerahKeriting,
  beras_pandan_wangi: berasPandanWangi,
  bawang_putih_honan: bawangPutihHonan,
  bawang_merah_brebes: bawangMerahBrebes,
  kubis_kol_bulat: kubisKolBulat,

  // General Assets
  hero_farmer: heroFarmer,
  hero_model_img: heroFarmer,
  rekomendasi_stok: rekomendasiStok,
  hero_product_img1: rekomendasiStok,
  wilayah_jawa: wilayahJawa,
  hero_product_img2: wilayahJawa,
  placeholder_mascot: placeholderMascot,
}

// Slug map helper to easily get commodity image by slug or ID
export const commodityImageMap = {
  'kentang-granola-dieng': kentangGranolaDieng,
  'wortel-segar': wortelSegar,
  'tomat-sayur-segar': tomatSayurSegar,
  'cabai-rawit-merah': cabaiRawitMerah,
  'jagung-pipil-kering': jagungPipilKering,
  'kedelai-lokal-kuning': kedelaiLokalKuning,
  'beras-medium-ir64': berasMediumIr64,
  'cabai-merah-keriting': cabaiMerahKeriting,
  'beras-pandan-wangi': berasPandanWangi,
  'bawang-putih-honan': bawangPutihHonan,
  'bawang-merah-brebes': bawangMerahBrebes,
  'kubis-kol-bulat': kubisKolBulat,
}

export const getCommodityImage = (slugOrName) => {
  if (!slugOrName) return assets.placeholder_mascot
  const normalized = String(slugOrName).toLowerCase().replace(/[^a-z0-9]+/g, '-')
  return commodityImageMap[normalized] || assets[normalized.replace(/-/g, '_')] || assets.placeholder_mascot
}

export default assets
