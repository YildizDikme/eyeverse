![Yaşayan bir 3D gözün yakın çekimi. İrisi kristal, altın ve yıldızlardan oluşuyor.](docs/hero.webp)

# Eyeverse

**Seni duyan, içinde bir evren taşıyan 3D göz.** · [English](README.md)

Konuş, göz bebeği büyüsün. Parmağını şıklat, irisin üstünden altın bir halka geçsin. Alkışla, göz irkilsin. Sonra kaydır: göz bebeğinden içeri girip seni dinlemeye devam eden bir evrene varırsın. Yolun sonundaki kara delik de aslında başka bir göz.

Tarayıcıda çalışır. Ses cihazında çözümlenir, kaydedilmez ve hiçbir yere gönderilmez.

![Ses, şıklatma, alkış ve göz bebeğinden evrene geçiş.](docs/preview.webp)

## Çalıştırma

Node.js 22.18 veya yenisi ve WebGL 2 destekleyen bir tarayıcı gerekir.

```sh
npm ci
npm run dev -- --open
```

Yayın sürümü için önce `npm run build`, sonra `npm run preview`.

## Sesler

| Ses | Ne olur | Tuş |
| --- | --- | :---: |
| Konuşma | Göz bebeği heceyle büyür, altın teller parlar | <kbd>1</kbd> |
| Yüksek ses | Göz bebeği çok daha fazla açılır. Ölçü, senin normal sesindir | <kbd>2</kbd> |
| Şıklatma | İrisin üstünden ince, altın bir dalga geçer | <kbd>3</kbd> |
| Alkış | Parlak bir dalga, kısa bir sarsıntı, ardından göz kırpma | <kbd>4</kbd> |
| Müzik | Düzenli ritim sahneye vuruşlar gönderir | Mikrofon |

Ses yalnızca görüntüyü değiştirir. İçeri girip çıkmayı kaydırma belirler.

## Kontroller

| Hareket | Etki |
| --- | --- |
| Kaydırma, ok tuşları, sağdaki noktalar | İçeri gir, geri çık |
| Fare | Göz seni izler, uzayda çevrene bakarsın |
| Gezegene ya da adına tıklama | Yanına uç. Sürükleyerek çevresinde dön, <kbd>Esc</kbd> ile ayrıl |
| Boşluğa tıklama | Dalga yayılır, göz kırpar |
| **Ayarlar** | Görüntü kalitesi, mikrofon seçimi, odaya göre ayar |

Mikrofon yalnızca `localhost` veya HTTPS üzerinde açılır. Düğmenin halkası her seste oynar; oynuyorsa mikrofon çalışıyordur.

## Performans

Kalite kendiliğinden ayarlanır. Uygulama önce ekran kartına göre tahmin yapar, sonra gerçek kare sürelerini izler. Yavaşlarsa önce çözünürlüğü, yetmezse ayrıntıyı düşürür. Belirli bir seviye için adrese `?quality=low`, `medium`, `high` veya `ultra` ekle.

Ölçümler ve teknik ayrıntılar [İngilizce README](README.md#performance) içinde.

## Bilinen sınırlar

- 25 kayıtlı şıklatma ve alkıştan biri, bir alkış, kaçıyor.
- Normal sesini öğrenmesi için yaklaşık iki saniye konuşman gerekir.
- Yalnızca Apple M4 Pro'da, Chrome'da denendi. Safari, Firefox, Windows ve gerçek telefon denenmedi.
