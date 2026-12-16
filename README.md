# Aras'ın Liquid Glass'ı

**Işığı hisset. Camı şekillendir.**

Aras'ın Liquid Glass'ı, web üzerinde gerçek zamanlı sıvı cam görünümünü ve ışık kırılmasını deneyimlemek için geliştirilen etkileşimli bir görsel tasarım projesidir. Proje; hareket, ışık ve arka planı bir araya getirerek dijital arayüzlerde camın davranışını taklit eden canlı bir deneyim sunmayı amaçlar.

## ✨ Öne Çıkan Özellikler

- **WebGL tabanlı cam efekti:** Cam yüzeylerde optik kırılma ve ışık yansımalarını hedefleyen gerçek zamanlı görsel efektler.
- **Etkileşimli cam küreler:** Ekrandaki cam küreler sürüklenebilir; hareket ettikçe şekilleri esneyerek sıvı benzeri bir tepki verir.
- **Hıza duyarlı deformasyon:** Sürükleme hareketinin yönü ve hızı, cam şeklinin uzama davranışını etkiler.
- **Dinamik arka planlar:** Desen ve görsel arka planları arasında geçiş yapılabilir.
- **Özelleştirilebilir görünüm:** Camın kırınımı, kenar parlaklığı, renk dağılımı ve gölge gibi görsel parametreler ayarlanabilir.
- **Minimal arayüz:** Efektlerin ön planda kalmasını sağlayan sade ve koyu tasarım dili.

## 🧪 Projenin Amacı

Bu proje, klasik bulanık cam görünümünün ötesine geçerek cam hissini hareket ve ışık davranışıyla ifade etmeyi araştırır. Amaç yalnızca şeffaf bir yüzey oluşturmak değil; kullanıcının etkileşimine tepki veren, esneyen ve arka planı optik olarak dönüştüren bir materyal hissi oluşturmaktır.

## 🖱️ Nasıl Kullanılır?

1. kendi sitenizin index.html dosyasına <script src="aras-glass.js"></script> şeklinde bağlayın.
2. herhangi bir <div> etiketlerine aras-glass="" eklerseniz kutu liquid glass olur.
3. isterseniz ayarları değiştirebilirsiniz örnek: aras-glass="parilti: 1.5; kenar: 32; gokkusagi: 0.8; zoom: 1.2"
4. parilti, kenardaki beyaz ışıkları ayarlar; kenar, efektin kenardan ne kadar uzaktan başlayacağını belirler; gokkusagi, kırmızı yeşil mavi olarak kırılma dercesini ayarlar; zoom, büyütme miktarını belirler.

> **Not:** Projenin WebGL efektleri, `aras-glass.js` adlı cam motoruna bağlıdır. Bu dosyanın `index.html` ile aynı klasörde bulunması gerekir. Motor dosyası eksikse cam efektleri ve bunlara bağlı etkileşimler çalışmayabilir. WebGL desteği etkin olan güncel bir tarayıcı kullanılması önerilir.

## 📁 Proje Dosyaları

| Dosya | Açıklama |
|---|---|
| `index.html` | Sayfanın temel yapısı ve içerikleri |
| `style.css` | Yerleşim, tipografi ve arayüz stilleri |
| `script.js` | Etkileşimler, arka planlar ve cam motoru ayarları |
| `aras-glass.js` | WebGL tabanlı sıvı cam ve kırılma motoru |

## 🛠️ Teknolojiler

- HTML5
- CSS3
- JavaScript
- WebGL 2

## 🚧 Geliştirme Durumu

Aras'ın Liquid Glass'ı deneysel ve geliştirilmeye açık bir projedir. Sürükleme fiziği, cam deformasyonu, optik kırılma ve arayüz etkileşimleri üzerinde çalışmalar devam etmektedir.

## 👤 Geliştirici

**Aras AKBAŞ**

---

*Işığı hisset. Camı şekillendir.*
