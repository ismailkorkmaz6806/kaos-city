# KAOS CITY

Tarayıcıda 60 FPS çalışan, **Three.js + Blender 3D** tabanlı açık dünya sürüş ve aksiyon oyunu.

## Özellikler
- **Dodge Challenger SRT & Canlı 3D Kokpit**: Özelleştirilebilir dış boya, koltuk derisi, torpido ve jant renkleri (`ARABALARIM` showroom ekranı), dönen direksiyon, canlı dijital hız/devir göstergesi ve GPS + radyo ekranı.
- **Yaşayan Açık Dünya**: Ocean Drive, kumsal, dalgalı deniz, 3D şemsiyeler & şezlonglar, kokteyl & meyve sehpaları, içine girilebilir eşyalı Miami villaları, otobüs durakları, çalışan trafik ışıkları ve otoparklar.
- **Yaya Modu, Yüzme & Etkileşim**: Arabadan inme (`F`), sığ suda yürüme → derin suda serbest stil yüzme, şezlong/koltuk/yatağa oturma (`E`), meyve yeme (`Q`), kokteyl içme (`X`), cepten sigara çıkarıp 3D dumanlı içme (`K`).
- **Hayvanlar**: Uçan martılar, tropikal Macaw papağanları, muhabbet kuşları, sokakta gezen kedi ve köpekler, mama & su kapları ve çömelerek kedi/köpek sevme (`E`).
- **Trafik, Araba Çalma & Polis Sistemi**: Şehir içi otobüsler, sarı Taksi Challenger'lar, çakarlı LCPD Polis Challenger'ları, sürücüyü indirip araba çalma (`F`), yumruklaşan kel keko & sokak NPC'leri, silahla ateş etme (`G` + Sol Tık/`J`), 5 yıldızlı 3D aranma sistemi, silahlı polis takibi ve demir parmaklıklı LCPD Polis Merkezi hapishanesi.

## Çalıştırma
```bash
python3 -m http.server 8080
```
Ardından tarayıcıda `http://localhost:8080/` adresini açın.

## Kontroller
| Tuş | İşlev |
|---|---|
| `WASD` / Oklar | Sürüş / Yürüme / Yüzme |
| `SPACE` | Drift (Araçta) / Zıplama (Yaya) |
| `SHIFT` | Nitro / Koşma & Hızlı Yüzme |
| `F` | Araçtan İn / Bin / Araba Çal |
| `E` | Otur / Kalk / Kedi-Köpek Sev / Mama Doldur |
| `Q` / `X` | Meyve Ye / Kokteyl İç (Yaya) |
| `K` | Cepten Sigara Çıkar & Nefes Çek |
| `G` | Silah Çıkar/Koy (Yaya) / Renk Değiştir (Araçta) |
| `Sol Tık` / `J` | Yumruk At / Ateş Et |
| `C` / `1-6` | Kamera Açıları (`3`: Kokpit) |
| `T` | Zaman Değiştir (Gün Batımı / Gece / Gündüz) |
| `R` | Kendi Aracına Sıfırla |
