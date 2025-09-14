# Express Kargo Products Backend

Bu proje Express Kargo sisteminin ürün yönetimi için Fastify tabanlı backend API'sidir.

## 📁 Proje Yapısı

```
backend/products/
├── config/
│   └── database.js          # Veritabanı bağlantı konfigürasyonu
├── routes/
│   ├── access.js            # Kullanıcı erişim yönetimi
│   ├── config.js            # Sistem konfigürasyonu
│   ├── containers.js        # Konteyner yönetimi
│   ├── customers.js         # Müşteri yönetimi
│   ├── discount.js          # İndirim yönetimi
│   └── kassa.js             # Kasa işlemleri
├── utils/
│   └── helpers.js           # Yardımcı fonksiyonlar
├── server.js                # Ana server dosyası
├── package.json             # Proje bağımlılıkları
└── README.md               # Bu dosya
```

## 🚀 Kurulum

1. Bağımlılıkları yükleyin:
```bash
npm install
```

2. Veritabanı konfigürasyonunu düzenleyin:
`config/database.js` dosyasında veritabanı bilgilerini güncelleyin.

3. Sunucuyu başlatın:
```bash
npm start
```

Geliştirme modu için:
```bash
npm run dev
```

## 📡 API Endpoints

### GET Endpoints

#### Konteynerler
- `GET /containers-name` - Tüm konteynerleri listele
- `GET /get-containers-main` - Ana konteyner listesi

#### Müşteriler
- `GET /musteri-detalli?userCode=XXX` - Müşteri detaylarını getir
- `GET /get-customers` - Tüm müşterileri listele
- `GET /get-users` - Tüm kullanıcıları listele

#### Ürünler
- `GET /get-products` - Sayfalanmış ürün listesi (filtreleme ile)
- `GET /get-all-products` - Tüm ürünleri getir
- `GET /get-product-stats` - Ürün istatistikleri
- `GET /get-unique-values?field=XXX` - Belirli alan için benzersiz değerler

#### Kasa
- `GET /get-joined-kassa-payments` - Kasa ödemelerini getir (filtreleme parametreleri ile)

#### Konfigürasyon
- `GET /config?program_name=XXX` - Program konfigürasyonunu getir
- `GET /discount?program_id=XXX` - İndirim bilgilerini getir

#### Erişim
- `GET /access?program=XXX` - Kullanıcı erişim bilgilerini getir
- `GET /accesses` - Tüm erişim rolleri

#### İstatistikler
- `GET /api/container-discounts` - Konteyner indirim istatistikleri

### POST Endpoints

#### Ürünler
- `POST /save-products` - Ürünleri kaydet/güncelle/sil

#### Kasa
- `POST /update-joined-kassa-payments` - Kasa ödemelerini güncelle

#### İndirimler
- `POST /discount` - Yeni indirim oluştur
- `POST /apply-container-discount` - Konteyner indirimi uygula

#### Erişim
- `POST /access` - Kullanıcı erişim ayarlarını güncelle/oluştur
- `POST /update-access` - Erişim izinlerini güncelle

#### Excel
- `POST /export-products-excel` - Ürünleri Excel'e aktar

## 🛠️ Teknolojiler

- **Fastify** - Hızlı ve düşük overhead web framework
- **MySQL2** - MySQL veritabanı bağlantısı
- **XLSX** - Excel dosya işleme
- **CORS** - Cross-origin resource sharing
- **Multipart** - Dosya yükleme desteği

## 📝 Notlar

- Sunucu varsayılan olarak `http://0.0.0.0:9110` adresinde çalışır
- Tüm API yanıtları JSON formatındadır
- Hata durumlarında uygun HTTP status kodları döndürülür
- Veritabanı işlemleri promise tabanlıdır

## 🔧 Geliştirme

Yeni route eklemek için:
1. `routes/` klasöründe yeni dosya oluşturun
2. Fonksiyonları export edin
3. `server.js` dosyasında route'u kaydedin

Yardımcı fonksiyonlar için `utils/helpers.js` dosyasını kullanın.
