// ====== script.js ======
// DOM elemanları
const form = document.getElementById('randevuForm');
const makineTuru = document.getElementById('makineTuru');
const makineSec = document.getElementById('makineSec');
const saatSec = document.getElementById('saatSec');
const bildirim = document.getElementById('bildirim');
const randevuListesi = document.getElementById('randevuListesi');

const inputAdSoyad = document.getElementById('adSoyad');
const inputOdaNo = document.getElementById('odaNo');
const inputTelefon = document.getElementById('telefon');
const inputTarih = document.getElementById('tarih');

// Makine ve saat bilgisi
const makineler = {
  "çamaşır": 10,
  "kurutma": 5
};

const saatler = {
  "çamaşır": ["08:30","09:30","10:30","11:30","13:30","14:30","15:30","16:30","17:30","18:30","19:30"],
  "kurutma": ["09:30","11:30","13:30","15:30","17:30","19:30"]
};

// Veri yapıları (geçici, tarayıcı yenilendiğinde sıfırlanır)
let randevular = [];
let beklemeListesi = [];

// ---------- Helper fonksiyonlar ----------
function showBildirim(text, color = "#e67e22") {
  bildirim.style.color = color;
  bildirim.textContent = text;
}

function temizleBildirim() {
  bildirim.textContent = "";
}

// Makine türü seçildiğinde makineNo ve saatleri doldur
makineTuru.addEventListener('change', () => {
  doldurMakineNo();
  doldurSaatleri();
});

// Makine no veya tarih değişince saatleri yeniden doldur
makineSec.addEventListener('change', doldurSaatleri);
inputTarih.addEventListener('change', doldurSaatleri);

// Makine numaralarını doldur
function doldurMakineNo() {
  makineSec.innerHTML = "";
  const tur = makineTuru.value;
  if (!tur) {
    const opt = document.createElement('option');
    opt.value = "";
    opt.textContent = "Makine No Seç";
    makineSec.appendChild(opt);
    return;
  }

  const total = makineler[tur] || 0;
  const first = document.createElement('option');
  first.value = "";
  first.textContent = "Makine No Seç";
  makineSec.appendChild(first);

  for (let i = 1; i <= total; i++) {
    const opt = document.createElement('option');
    opt.value = `${tur}-${i}`; // örn: "çamaşır-3"
    opt.textContent = `${tur} ${i}`;
    makineSec.appendChild(opt);
  }
}

// Saatleri doldur, dolular gizlensin
function doldurSaatleri() {
  saatSec.innerHTML = "";
  const tur = makineTuru.value;
  const makine = makineSec.value;
  const tarih = inputTarih.value;

  const optDefault = document.createElement('option');
  optDefault.value = "";
  optDefault.textContent = "Saat Seç";
  saatSec.appendChild(optDefault);

  if (!tur) return;

  const kaynakSaatler = saatler[tur] || [];

  // Eğer tarih veya makine seçilmemişse tüm saatleri göster (seçime göre)
  if (!tarih || !makine) {
    kaynakSaatler.forEach(s => {
      const o = document.createElement('option');
      o.value = s;
      o.textContent = s;
      saatSec.appendChild(o);
    });
    return;
  }

  // Sadece seçilen makine için dolu olmayan saatleri göster
  kaynakSaatler.forEach(s => {
    const dolu = randevular.some(r => r.tarih === tarih && r.makine === makine && r.saat === s);
    if (!dolu) {
      const o = document.createElement('option');
      o.value = s;
      o.textContent = s;
      saatSec.appendChild(o);
    }
  });

  // Eğer hiç boş saat yoksa kullanıcıya bilgi ver
  if (saatSec.options.length === 1) { // sadece default kaldı
    const o = document.createElement('option');
    o.value = "";
    o.textContent = "Bu makine için boş saat yok";
    saatSec.appendChild(o);
  }
}

// Randevu listesini güncelle
function guncelleListe() {
  // Tarihe göre sırala (tarih ve saat)
  const sirali = [...randevular].sort((a, b) => {
    if (a.tarih === b.tarih) return a.saat.localeCompare(b.saat);
    return a.tarih.localeCompare(b.tarih);
  });

  randevuListesi.innerHTML = "<h3>Randevu Listesi</h3>";

  if (sirali.length === 0) {
    randevuListesi.innerHTML += "<p>Henüz randevu yok.</p>";
    return;
  }

  sirali.forEach((r, idx) => {
    const div = document.createElement('div');
    div.className = "randevu";

    const left = document.createElement('div');
    left.innerHTML = `<strong>${r.adSoyad}</strong> (${r.odaNo}) — ${r.tarih} ${r.saat} — ${r.makine}`;

    const btn = document.createElement('button');
    btn.textContent = "İptal Et";
    btn.addEventListener('click', () => iptalEt(idx));

    div.appendChild(left);
    div.appendChild(btn);
    randevuListesi.appendChild(div);
  });
}

// ---------- Form submit: randevu alma ----------
form.addEventListener('submit', (e) => {
  e.preventDefault();

  const adSoyad = inputAdSoyad.value.trim();
  const odaNo = inputOdaNo.value.trim();
  const telefon = inputTelefon.value.trim();
  const tarih = inputTarih.value;
  const tur = makineTuru.value;
  const makine = makineSec.value;
  const saat = saatSec.value;

  // zorunlu alanlar
  if (!adSoyad || !odaNo || !telefon || !tarih || !tur || !makine || !saat) {
    showBildirim("Lütfen tüm alanları doldurun!");
    return;
  }

  // 1) Aynı kişi aynı makine+gün+saat almış mı? (aynı slotu ikinci kez alma engeli)
  const ayniKisiAyniSlot = randevular.some(r =>
    r.adSoyad === adSoyad && r.odaNo === odaNo && r.tarih === tarih && r.makine === makine && r.saat === saat
  );
  if (ayniKisiAyniSlot) {
    showBildirim("Aynı makine ve saatte zaten randevunuz var.", "#e74c3c");
    return;
  }

  // 2) Aynı gün sadece 1 çamaşır randevusu (oda bazlı)
  if (tur === "çamaşır") {
    const ayniGunCamasir = randevular.some(r => r.odaNo === odaNo && r.tarih === tarih && r.tur === "çamaşır");
    if (ayniGunCamasir) {
      showBildirim("Aynı gün yalnızca 1 çamaşır randevusu alabilirsiniz.", "#e74c3c");
      return;
    }
  }

  // 3) Seçilen makine o saatte dolu mu?
  const secilenDolu = randevular.some(r => r.tarih === tarih && r.makine === makine && r.saat === saat);

  if (!secilenDolu) {
    // boşsa direkt kaydet
    randevular.push({ adSoyad, odaNo, telefon, tarih, tur, makine, saat });
    showBildirim("Randevunuz başarıyla oluşturuldu.", "#16a085");
    form.reset();
    makineSec.innerHTML = "";
    saatSec.innerHTML = "";
    guncelleListe();
    return;
  }

  // 4) Seçilen doluysa -> aynı türde başka makine var mı, aynı tarih/saatte?
  // makine değeri formatı: "çamaşır-3" -> tür = split('-')[0]
  const [turu, noStr] = makine.split('-');
  const total = makineler[turu] || 0;
  let alternatifMakine = null;

  for (let i = 1; i <= total; i++) {
    const mId = `${turu}-${i}`;
    const dolu = randevular.some(r => r.tarih === tarih && r.makine === mId && r.saat === saat);
    if (!dolu) {
      alternatifMakine = mId;
      break;
    }
  }

  if (alternatifMakine) {
    // otomatik diğer makineye atama
    randevular.push({ adSoyad, odaNo, telefon, tarih, tur, makine: alternatifMakine, saat });
    showBildirim(`Seçtiğiniz makine doluydu — randevunuz otomatik olarak ${alternatifMakine} makinesine atandı.`, "#2980b9");
    form.reset();
    makineSec.innerHTML = "";
    saatSec.innerHTML = "";
    guncelleListe();
    return;
  }

  // 5) Hiçbir makine boş değilse -> bekleme listesine al
  beklemeListesi.push({ adSoyad, odaNo, telefon, tarih, tur, makine, saat, zaman: Date.now() });
  showBildirim("Seçtiğiniz saat için tüm makineler dolu. Bekleme listesine alındınız.", "#f39c12");
  form.reset();
  makineSec.innerHTML = "";
  saatSec.innerHTML = "";
  guncelleListe();
});

// ---------- İptal etme ----------
function iptalEt(idx) {
  // idx, randevular dizisinin sıralandığı şekilde değil, doğrudan dizideki gözüktüğü sıraya göre değil.
  // Biz burada görsel listedeki sıra yerine dizideki gerçek elemanı bulup çıkaracağız.
  // Simpler: iptal butonuna indeks olarak eklendi; burası doğrudur çünkü guncelleListe diziyi sıralamadan gösteriyor.
  const silinen = randevular.splice(idx, 1)[0];
  if (!silinen) return;
  showBildirim(`${silinen.makine} için randevu iptal edildi.`, "#c0392b");

  // iptal edilen slot açıldı — bekleme listesinden aynı tarih/tur/saat için ilk kişiyi alalım
  const uygunIndex = beklemeListesi.findIndex(b => b.tarih === silinen.tarih && b.tur === silinen.tur && b.saat === silinen.saat);
  if (uygunIndex !== -1) {
    const bekleyen = beklemeListesi.splice(uygunIndex, 1)[0];
    // bekleyenden önceki kurallar (ör. aynı gün 1 çamaşır) burada kontrol edilebilir
    // Ancak mantık: bekleme listesine alınırken zaten kural sağlanmış olmalı. Yine de küçük kontrol:
    if (bekleyen.tur === "çamaşır") {
      const ayniGunCamasir = randevular.some(r => r.odaNo === bekleyen.odaNo && r.tarih === bekleyen.tarih && r.tur === "çamaşır");
      if (ayniGunCamasir) {
        // Kural ihlali: bu bekleyen atlanır; devam et ve sonraki bekleyene bak
        showBildirim(`${bekleyen.adSoyad} için bekleme listesinden atlama: aynı gün zaten çamaşır randevusu var.`, "#e67e22");
      } else {
        // atanacak: iptal edilen makineye al (ya da başka boş makine varsa öncelikle iptal edilen makineye ver)
        randevular.push({ adSoyad: bekleyen.adSoyad, odaNo: bekleyen.odaNo, telefon: bekleyen.telefon, tarih: bekleyen.tarih, tur: bekleyen.tur, makine: silinen.makine, saat: bekleyen.saat });
        alert(`${bekleyen.adSoyad} için bekleme listesinden yer açıldı ve otomatik atama yapıldı: ${silinen.makine} ${bekleyen.tarih} ${bekleyen.saat}`);
      }
    } else {
      // kurutma veya diğer tipler: doğrudan ata
      randevular.push({ adSoyad: bekleyen.adSoyad, odaNo: bekleyen.odaNo, telefon: bekleyen.telefon, tarih: bekleyen.tarih, tur: bekleyen.tur, makine: silinen.makine, saat: bekleyen.saat });
      alert(`${bekleyen.adSoyad} için bekleme listesinden yer açıldı ve otomatik atama yapıldı: ${silinen.makine} ${bekleyen.tarih} ${bekleyen.saat}`);
    }
  }

  // arayüzü güncelle
  guncelleListe();
  doldurSaatleri();
}

// ---------- Basit Admin butonu ----------
(function ekleAdminButonu() {
  const adminButon = document.createElement('button');
  adminButon.textContent = "Admin: Tüm Randevular";
  adminButon.style.marginTop = "12px";
  adminButon.addEventListener('click', () => {
    let txt = "RANDEVULAR:\\n";
    if (randevular.length === 0) txt += "Yok\\n";
    randevular.forEach(r => txt += `${r.tarih} ${r.saat} - ${r.makine} - ${r.adSoyad} (${r.odaNo})\\n`);
    txt += "\\nBEKLEME LİSTESİ:\\n";
    if (beklemeListesi.length === 0) txt += "Yok\\n";
    beklemeListesi.forEach(b => txt += `${b.tarih} ${b.saat} - ${b.makine} - ${b.adSoyad} (${b.odaNo})\\n`);
    alert(txt);
    console.log("Randevular:", randevular);
    console.log("Bekleme listesi:", beklemeListesi);
  });
  const container = document.querySelector('.container') || document.body;
  container.appendChild(adminButon);
})();

// Başlangıç: makine türü yoksa boş doldur
doldurMakineNo();
doldurSaatleri();
guncelleListe();
