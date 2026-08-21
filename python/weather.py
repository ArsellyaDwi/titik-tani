import json
import requests
from collections import defaultdict
from pathlib import Path

BMKG_URL = "https://api.bmkg.go.id/publik/prakiraan-cuaca"

# File JSON sumber wilayah
JSON_PATH = (
    Path(__file__).resolve().parent.parent
    / "src"
    / "data"
    / "wilayah_jabar.json"
)


def baca_wilayah():
    """Membaca seluruh data desa/kelurahan Jawa Barat dari JSON."""

    print("\nMembaca wilayah_jabar.json...")

    with open(JSON_PATH, "r", encoding="utf-8") as f:
        data = json.load(f)

    print(f"Total data JSON: {len(data)} wilayah desa/kelurahan")

    return data


def cari_titik_27(data):
    """
    Mengambil 1 titik desa/kelurahan untuk setiap 27 kabupaten/kota
    Jawa Barat.

    Prioritas:
    - Cari berdasarkan code ADM4 yang sudah ditentukan.
    """

    kode_27 = {
        "Kabupaten Bogor": "32.01.01.1001",
        "Kabupaten Sukabumi": "32.02.01.1001",
        "Kabupaten Cianjur": "32.03.01.1006",
        "Kabupaten Bandung": "32.04.05.2001",
        "Kabupaten Garut": "32.05.01.1001",
        "Kabupaten Tasikmalaya": "32.06.01.2001",
        "Kabupaten Ciamis": "32.07.01.1001",
        "Kabupaten Kuningan": "32.08.01.2001",
        "Kabupaten Cirebon": "32.09.01.2008",
        "Kabupaten Majalengka": "32.10.01.2001",
        "Kabupaten Sumedang": "32.11.01.2001",
        "Kabupaten Indramayu": "32.12.01.2007",
        "Kabupaten Subang": "32.13.01.2003",
        "Kabupaten Purwakarta": "32.14.01.1001",
        "Kabupaten Karawang": "32.15.01.1001",
        "Kabupaten Bekasi": "32.16.01.2001",
        "Kabupaten Bandung Barat": "32.17.01.2001",
        "Kabupaten Pangandaran": "32.18.01.2001",

        "Kota Bogor": "32.71.01.1001",
        "Kota Sukabumi": "32.72.01.1001",
        "Kota Bandung": "32.73.01.1001",
        "Kota Cirebon": "32.74.01.1001",
        "Kota Bekasi": "32.75.01.1001",
        "Kota Depok": "32.76.01.1006",
        "Kota Cimahi": "32.77.01.1001",
        "Kota Tasikmalaya": "32.78.01.1001",
        "Kota Banjar": "32.79.01.1001",
    }

    # Buat index berdasarkan code
    by_code = {
        str(item.get("code")): item
        for item in data
        if item.get("code")
    }

    hasil = []

    for nama_wilayah, kode in kode_27.items():

        item = by_code.get(kode)

        if not item:
            print(f"⚠ Tidak ditemukan: {nama_wilayah} → {kode}")
            continue

        hasil.append({
            "nama": nama_wilayah,
            "code": item["code"],
            "province": item.get("province"),
            "city": item.get("city"),
            "district": item.get("district"),
            "village": item.get("village"),
            "latitude": item.get("latitude"),
            "longitude": item.get("longitude"),
        })

    return hasil


def ambil_cuaca(wilayah):
    """Mengambil prakiraan BMKG berdasarkan kode ADM4."""

    kode = wilayah["code"]

    url = f"{BMKG_URL}?adm4={kode}"

    response = requests.get(
        url,
        timeout=15
    )

    response.raise_for_status()

    data = response.json()

    lokasi = data.get("lokasi", {})

    if lokasi.get("provinsi") != "Jawa Barat":
        raise ValueError(
            f"{wilayah['nama']} bukan Jawa Barat"
        )

    return data


def ambil_forecast(data):
    """Mengubah response BMKG menjadi format sederhana."""

    hasil = []

    for hari in data.get("data", []):

        for daftar_cuaca in hari.get("cuaca", []):

            for cuaca in daftar_cuaca:

                hasil.append({
                    "tanggal": cuaca.get("local_datetime"),
                    "suhu": cuaca.get("t"),
                    "kelembapan": cuaca.get("hu"),
                    "cuaca": cuaca.get("weather_desc"),
                    "hujan": cuaca.get("tp"),
                    "angin": cuaca.get("ws"),
                    "awan": cuaca.get("tcc"),
                })

    return hasil


def hitung_rata_rata_jabar(semua_forecast):
    """
    Menghitung rata-rata cuaca dari 27 kabupaten/kota
    berdasarkan tanggal + jam.
    """

    per_waktu = defaultdict(list)

    for data in semua_forecast:

        for item in data["forecast"]:

            tanggal = item["tanggal"]

            per_waktu[tanggal].append(item)

    hasil = []

    for tanggal, items in sorted(per_waktu.items()):

        def rata_rata(field):

            values = [
                x[field]
                for x in items
                if x.get(field) is not None
            ]

            if not values:
                return None

            return round(
                sum(values) / len(values),
                2
            )

        hasil.append({
            "tanggal": tanggal,
            "suhu_rata_rata": rata_rata("suhu"),
            "kelembapan_rata_rata": rata_rata("kelembapan"),
            "hujan_rata_rata": rata_rata("hujan"),
            "angin_rata_rata": rata_rata("angin"),
            "awan_rata_rata": rata_rata("awan"),
        })

    return hasil


def main():

    print("======================================")
    print("   PRAKIRAAN CUACA JAWA BARAT")
    print("======================================")

    # 1. Baca JSON
    data_wilayah = baca_wilayah()

    # 2. Ambil 27 titik
    wilayah_27 = cari_titik_27(data_wilayah)

    print("\n======================================")
    print("27 TITIK JAWA BARAT")
    print("======================================")

    for wilayah in wilayah_27:

        print(
            f"{wilayah['nama']} → "
            f"{wilayah['code']} → "
            f"{wilayah['district']} → "
            f"{wilayah['village']}"
        )

    print("\n======================================")
    print("MENGAMBIL DATA BMKG")
    print("======================================")

    semua_forecast = []

    for index, wilayah in enumerate(wilayah_27, start=1):

        print(
            f"\n[{index}/{len(wilayah_27)}] "
            f"Mengambil {wilayah['nama']}..."
        )

        try:

            data = ambil_cuaca(wilayah)

            forecast = ambil_forecast(data)

            print("  ✓ Berhasil")

            print(
                f"  {wilayah['district']} • "
                f"{wilayah['village']}"
            )

            print(
                f"  Data: {len(forecast)} waktu"
            )

            semua_forecast.append({
                "wilayah": wilayah["nama"],
                "code": wilayah["code"],
                "district": wilayah["district"],
                "village": wilayah["village"],
                "forecast": forecast
            })

        except Exception as error:

            print(
                f"  ✗ Gagal: {error}"
            )

    # 3. Hitung rata-rata Jawa Barat
    print("\n======================================")
    print("MENGHITUNG RATA-RATA JAWA BARAT")
    print("======================================")

    rata_rata = hitung_rata_rata_jabar(
        semua_forecast
    )

    print("\nHASIL CUACA JAWA BARAT:\n")

    for item in rata_rata[:20]:

        print(
            f"{item['tanggal']} | "
            f"Suhu: {item['suhu_rata_rata']}°C | "
            f"Kelembapan: "
            f"{item['kelembapan_rata_rata']}% | "
            f"Hujan: "
            f"{item['hujan_rata_rata']} mm | "
            f"Angin: "
            f"{item['angin_rata_rata']} km/jam | "
            f"Awan: "
            f"{item['awan_rata_rata']}%"
        )

    # 4. Simpan hasil
    output = {
        "wilayah": wilayah_27,
        "jumlah_wilayah": len(wilayah_27),
        "forecast": semua_forecast,
        "rata_rata_jawa_barat": rata_rata
    }

    output_path = (
        Path(__file__).resolve().parent
        / "hasil_cuaca_jabar.json"
    )

    with open(
        output_path,
        "w",
        encoding="utf-8"
    ) as f:

        json.dump(
            output,
            f,
            ensure_ascii=False,
            indent=2
        )

    print("\n======================================")
    print("SELESAI")
    print("======================================")

    print(
        f"Wilayah berhasil: "
        f"{len(semua_forecast)}/27"
    )

    print(
        f"Total waktu rata-rata: "
        f"{len(rata_rata)}"
    )

    print(
        f"Hasil disimpan di:\n"
        f"{output_path}"
    )


if __name__ == "__main__":
    main()