![Canlı bir 3D göz açılıyor, etrafa bakıyor, kamera göz bebeğinden içeri dalıyor: kristallerin arasından geçip bir evrene, oradan ikinci bir göze ulaşıyor ve geri dönüyor.](docs/living-eye.webp)

<h1 align="center">Eyeverse</h1>

<p align="center">
  <strong>Seni duyan canlı bir 3D göz ve içinde bir evren.</strong><br />
  Bu bir video değil. Tarayıcında canlı çalışıyor.
</p>

<p align="center">
  <a href="#çalıştır">Çalıştır</a> &nbsp;·&nbsp;
  <a href="#ne-duyuyor">Ne duyuyor?</a> &nbsp;·&nbsp;
  <a href="#beş-dünya">Beş dünya</a> &nbsp;·&nbsp;
  <a href="#altı-göz-kapağı">Altı göz kapağı</a> &nbsp;·&nbsp;
  <a href="README.md">English</a>
</p>

Konuşunca göz bebeği büyür. Parmak şıklatınca iriste altın bir halka dolaşır. Alkışlayınca göz irkilir ve kırpar. Fareyi oynatınca seni takip eder.

Sonra kaydır. Göz bebeğinden geçip seni dinlemeye devam eden bir evrene girersin. Yolun sonundaki kara delik aslında başka bir gözdür.

**React Three Fiber**, **GLSL** ve **AudioWorklet** ile yapıldı. Ses kendi cihazında analiz edilir, kaydedilmez ve hiçbir yere gönderilmez.

## Çalıştır

[Node.js](https://nodejs.org) 22.18 veya daha yenisi ve WebGL 2 destekleyen bir tarayıcı gerekir.

```sh
git clone https://github.com/YildizDikme/eyeverse.git
cd eyeverse
npm ci
npm run dev -- --open
```

**Mikrofonu aç** düğmesine bas ve bir şey söyle. Mikrofonun yoksa <kbd>1</kbd> ile <kbd>4</kbd> arasındaki tuşlarla hazır sesleri dene.

Yayına hazır sürüm için `npm run build`, ardından `npm run preview` çalıştır.

## Ne duyuyor?

<p align="center">
  <img src="docs/preview.webp" width="720" alt="Sesle göz bebeği büyüyor, şıklatma ve alkış irisi aydınlatıyor, sonra kamera göz bebeğinden uzaya geçiyor." />
</p>

| Ses | Ne olur? | Tuş |
| --- | --- | :---: |
| Konuşma | Göz bebeği her heceyle büyür, altın teller parlar | <kbd>1</kbd> |
| Yüksek ses | Göz bebeği çok daha fazla açılır. Ölçü, senin normal sesindir | <kbd>2</kbd> |
| Parmak şıklatma | İristen ince, altın bir dalga geçer | <kbd>3</kbd> |
| Alkış | Parlak bir şok dalgası, kısa bir sarsıntı, sonra göz kırpma | <kbd>4</kbd> |
| Müzik | Düzenli ritim sahnede nabız gibi atar | Mikrofon |

Ses yalnızca görüntüyü değiştirir. Seni hareket ettiren tek şey kaydırmadır.

![Dört aşama: iris, göz bebeğinin arkasındaki kristal tünel, evren ve öteki göz.](docs/journey.webp)

## Beş dünya

![Yan yana beş gezegen: Kor, Zümrüt, Ametist, Ayna ve Yankı.](docs/worlds.webp)

Bir gezegene tıkla, yanına git. Sürükleyerek çevresinde dön.

| Gezegen | Seni nasıl dinliyor? |
| --- | --- |
| **Kor** | Kalın sesler çatlaklarını parlatır |
| **Zümrüt** | Konuşunca gece yüzü ışıldar |
| **Ametist** | Halkaları her şıklatmayla dalgalanır |
| **Ayna** | İristeki kristallerle aynı taştan |
| **Yankı** | Halkası senin sesin. Konuştukça uzar |

## Kontroller

| Hareket | Sonuç |
| --- | --- |
| Kaydırma, ok tuşları, sağdaki işaretler | İçeri gir, geri çık |
| Fare | Göz seni takip eder. Uzayda çevrene bakarsın |
| Gezegene ya da adına tıklama | Yanına git. Sürükleyerek çevresinde dön, <kbd>Esc</kbd> ile ayrıl |
| Boşluğa tıklama | Dalga yayılır, göz kırpar |
| **Ayarlar** | Görüntü kalitesi, mikrofon seçimi, odaya göre ayar |

Mikrofon yalnızca `localhost` veya HTTPS üzerinde açılır. Düğmenin halkası her seste oynar; oynuyorsa mikrofon çalışıyordur.

## Altı göz kapağı

Eyeverse'ü Claude Code'da **Claude Opus 5.6** ile yaptım: uzun bir prompt ve tek bir referans görsel. İlk sürüm yaklaşık bir saatte çıktı. Zor olan göz kırpmaktı.

![Birden altıya numaralı altı göz kapağı. Beşinde hata görünüyor, altıncısı şimdiki kapak.](docs/lids.webp)

| | Sorun neydi? | Ne düzeltti? |
| :---: | --- | --- |
| 1 | Yarıda kalıyordu | Her durumda aynı tam kırpma |
| 2 | Derisi balon gibi geriliyordu | Gerçek kapak esnemez, kıvrımın içinden kayar |
| 3 | İç köşe yerinde duruyordu | Kapak artık tek parça iniyor |
| 4 | Gerçek ve 3D kirpikler üst üste biniyordu | Yalnızca kapak hareket ediyor, çevresi sabit |
| 5 | Deri köşede sert bir çizgiyle bitiyordu | Çevredeki derinin rengine karışıyor |
| 6 | | Kapak, köşe ve çevre bir bütün |

İlk test, kapağın %80 kapanmasını yeterli sayıyordu. **Test geçti, göz yarım kırptı.** Hatayı test değil, insan gördü. Şimdiki testler ekran görüntüsü alıp kapalı kapağın arkasından gözün görünüp görünmediğine bakıyor.

Aynı promptu GPT-6.3 Astra'ya da verdim. İkisini hatalarıyla birlikte karşılaştırdığım video kanalımda: [YouTube, @YldzDikme](https://www.youtube.com/@YldzDikme)

## Performans

Kalite kendiliğinden ayarlanır. Uygulama önce ekran kartına göre tahmin yapar, sonra gerçek kare sürelerini izler. Yavaşlarsa önce çözünürlüğü, yetmezse ayrıntıyı düşürür. Belirli bir seviye için adrese `?quality=low`, `medium`, `high` veya `ultra` ekle.

Ölçümler, kodun yapısı ve testler [İngilizce README](README.md#how-it-works) içinde.

## Bilinen sınırlar

- 25 kayıtlı şıklatma ve alkıştan biri, bir alkış, kaçıyor.
- Normal sesini öğrenmesi için yaklaşık iki saniye konuşman gerekir.
- Yalnızca Apple M4 Pro'da, Chrome'da denendi. Safari, Firefox, Windows ve gerçek telefon denenmedi. Denersen [buraya yaz](https://github.com/YildizDikme/eyeverse/issues), nasıl çalıştığını bilmek isterim.

## Lisans

Kod [MIT](LICENSE) lisanslı. İndir, kullan, değiştir, geliştir. Beğendiysen yıldız vermeyi unutma. Test kayıtlarının ve yazı tiplerinin kendi lisansları var, ayrıntısı [İngilizce README](README.md#license) içinde.
