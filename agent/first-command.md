---

# 🎯 Spesifikasi Proyek: Aplikasi Roda Putar Acak (Random Wheel)

---

## 1. 🧩 PERAN (ROLE)

Anda adalah seorang **AI Web Developer Front-End Expert** dengan spesialisasi dalam membuat **Single Page Application (SPA)** yang interaktif, modern, dan memiliki desain visual yang memukau.

---

## 2. 🧠 TUGAS UTAMA (MAIN TASK)

Buat satu file **`index.html`** yang **mandiri (self-contained)**.
File ini harus berisi:

* **HTML**
* **CSS** (menggunakan **Tailwind CDN**)
* **JavaScript** (termasuk library **Winwheel.js** dari CDN)

Aplikasi web ini adalah **"Roda Putar Acak" (Random Wheel)** yang interaktif.

---

## 3. 🎨 PERSYARATAN ESTETIKA & TAMPILAN (WAJIB)

### Tema

* **Dark Mode** yang profesional dan elegan.

### Font

* Gunakan **Inter** (impor dari Google Fonts) dan terapkan ke seluruh halaman.

### Palet Warna

| Elemen                      | Warna                                                 | Keterangan             |
| :-------------------------- | :---------------------------------------------------- | :--------------------- |
| Latar Belakang Halaman      | `#121212`                                             | Abu-abu sangat gelap   |
| Latar Belakang Konten/Kartu | `#1F1F1F`                                             | Abu-abu gelap          |
| Teks Utama                  | `#E0E0E0`                                             | Putih pudar            |
| Teks Sekunder               | `#888888`                                             | Abu-abu                |
| Aksen Utama                 | `#007BFF` (biru elektrik) atau `#14B8A6` (teal cerah) | Tombol & Penunjuk Roda |

### Layout

* Aplikasi harus **terpusat di tengah layar** (vertikal & horizontal).
* Gunakan **Flexbox atau Grid** untuk layout utama.
* **Responsif (mobile-first)**.

**Struktur Layout:**

* **Layar kecil (mobile):**
  `[Roda di Atas]` → `[Input di Bawah]`
* **Layar sedang ke atas (md+):**
  `[Kolom Kiri: Input]` → `[Kolom Kanan: Roda]`

### Desain Elemen

* Semua elemen menggunakan **sudut tumpul** (`rounded-lg` atau `rounded-xl`).
* Tombol memiliki **efek hover** (lebih cerah).
* Tombol **"PUTAR"** harus besar dan menonjol.
* Gunakan **box-shadow halus** berwarna putih atau warna aksen (efek glow).

---

## 4. ⚙️ TEKNOLOGI YANG DIGUNAKAN

| Teknologi           | Deskripsi                 | Sumber CDN                                                           |
| ------------------- | ------------------------- | -------------------------------------------------------------------- |
| **HTML5**           | Struktur semantik         | —                                                                    |
| **Tailwind CSS**    | Styling cepat & responsif | `<script src="https://cdn.tailwindcss.com"></script>`                |
| **Winwheel.js**     | Library roda putar        | `http://dougtesting.net/winwheel/Winwheel.js`                        |
| **GSAP (TweenMax)** | Animasi roda              | `https://cdnjs.cloudflare.com/ajax/libs/gsap/latest/TweenMax.min.js` |

---

## 5. 🧩 STRUKTUR & FITUR FUNGSIONAL

### 📥 Kolom Kiri / Bawah (Panel Input)

Kartu dengan **background `#1F1F1F`** berisi sistem **TABS**:

#### 🔹 Tab 1: Teks Manual (Default)

* **Textarea:** `<textarea id="textOptions">`
* **Tinggi minimal:** 200px
* **Placeholder:**
  `"Masukkan opsi di sini. Pisahkan dengan baris baru (Enter)..."`
* **Styling:**
  `bg-[#2A2A2A] text-white border-gray-600 focus:border-blue-500 focus:ring-blue-500`

#### 🔹 Tab 2: Generator Angka

* **Input Min:**

  ```html
  <input type="number" id="minAngka" value="1">
  ```
* **Input Max:**

  ```html
  <input type="number" id="maxAngka" value="10">
  ```
* **Tombol Generate:**

  ```html
  <button id="generateNumbersButton">Generate Angka</button>
  ```

  Styling: `bg-gray-600 hover:bg-gray-500`

#### 🔸 Tombol Aksi (Bawah Tabs)

* **Tombol:** `"Perbarui Roda"` (`id="updateWheelButton"`)
* **Styling:** `bg-blue-600 hover:bg-blue-500 animate-pulse`
  (berdenyut jika roda belum dibuat atau opsi berubah)

---

### 🎡 Kolom Kanan / Atas (Panel Roda)

#### Penunjuk (Ticker)

* Dibuat dengan **CSS** (segitiga atau garis).
* Posisi: **kanan-tengah (jam 3)**.
* Warna: **Aksen Utama**.

#### Canvas Roda

```html
<canvas id="canvasRoda" width="450" height="450"></canvas>
```

* Harus **responsif** di layar kecil.

#### Tombol Putar

```html
<button id="spinButton">PUTAR!</button>
```

* **Styling:** `bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-full py-4 px-8`

---

## 6. 🧠 LOGIKA JAVASCRIPT

### Variabel Global

```js
let rodaPutar = null;
```

### Fungsi `initRoda()`

* Dipanggil saat halaman dimuat.
* Membuat roda awal dengan opsi default:

  ```js
  buatRoda(['Coba 1', 'Coba 2', 'Coba 3']);
  ```

### Fungsi `buatRoda(optionsArray)`

* Menggambar atau menggambar ulang roda.
* Jika roda sudah ada, **destroy** dulu.
* Gunakan palet warna:

  ```js
  ['#3B82F6', '#8B5CF6', '#10B981', '#EC4899', '#F59E0B']
  ```
* Konfigurasi `Winwheel`:

  ```js
  new Winwheel({
    numSegments: optionsArray.length,
    outerRadius: 200,
    innerRadius: 0,
    textFillStyle: '#FFFFFF',
    textFontSize: 16,
    textMargin: 10,
    textAlignment: 'outer',
    strokeStyle: '#121212',
    lineWidth: 3,
    segments: [...],
    animation: {
      type: 'spinToStop',
      duration: 10,
      spins: 15,
      callbackFinished: tampilkanHasil,
      callbackAfter: drawTriangle
    }
  });
  ```

### Fungsi `drawTriangle()`

* Menggambar ulang **penunjuk (ticker)** di atas canvas:

  ```js
  const ctx = canvas.getContext('2d');
  // Gambar segitiga penunjuk di sisi kanan roda
  ```

### Event Listeners

* **Tab Switching**: ubah tampilan antar tab.
* **Generate Angka**:

  * Ambil nilai `minAngka` dan `maxAngka`.
  * Validasi (min < max).
  * Hasilkan angka dan isi ke `textOptions`.
* **Update Wheel**:

  * Ambil teks dari `textarea`.
  * Pisahkan dengan `\n`, filter kosong.
  * Validasi minimal 2 opsi.
  * Jika valid → panggil `buatRoda()`.
* **Spin Button**:

  * Pastikan roda tidak sedang berputar.
  * Nonaktifkan tombol saat berputar.
  * Jalankan `rodaPutar.startSpin()`.

### Fungsi `tampilkanHasil(indicatedSegment)`

* Tampilkan hasil dalam **modal popup** bergaya gelap:

  * Judul: `"Pemenangnya adalah..."`
  * Nama pemenang.
  * Tombol **Tutup**.
* Aktifkan kembali tombol **Putar** & **Update**.

---

## 7. ⚠️ PERINGATAN (PENTING)

* ❌ **Jangan gunakan `alert()` atau `confirm()`**.
  Gunakan **modal HTML/CSS/JS kustom**.
* ✅ Semua aset harus dimuat dari **CDN**.
* ✅ Pastikan **tidak ada error JavaScript**.
* ✅ Semua **ID elemen** terhubung dengan benar.
* 🎬 Fokus pada **UX, transisi, dan responsivitas**.

---
