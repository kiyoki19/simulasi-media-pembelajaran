// ===== STATE =====
let dragState = null;
let calcValue = '0';
let openWindows = new Set();
let activeWindow = null;
let infoPanelOpen = false;
let currentMode = 'desktop';

// ===== INTRO =====
function startSimulation() {
    const overlay = document.getElementById('intro-overlay');
    overlay.style.transition = 'opacity 0.5s ease';
    overlay.style.opacity = '0';
    setTimeout(() => {
        overlay.style.display = 'none';
        document.getElementById('mode-tabs').classList.remove('hidden');
        document.getElementById('desktop').classList.remove('hidden');
        updateClock();
        setInterval(updateClock, 1000);
        // Auto open the learn window
        setTimeout(() => openWindow('learn'), 400);
    }, 500);
}

// ===== MODE SWITCHING =====
function switchMode(mode) {
    currentMode = mode;
    document.getElementById('tab-desktop').classList.toggle('active', mode === 'desktop');
    document.getElementById('tab-smartwatch').classList.toggle('active', mode === 'smartwatch');
    document.getElementById('desktop').classList.toggle('hidden', mode !== 'desktop');
    document.getElementById('smartwatch').classList.toggle('hidden', mode !== 'smartwatch');
    // Reset info panel
    closeInfoPanel();
    // Reset smartwatch to home screen
    if (mode === 'smartwatch') {
        swNavigate('home');
        updateSwClock();
    }
}

// ===== SMARTWATCH NAVIGATION =====
function swNavigate(screen) {
    document.querySelectorAll('.sw-screen').forEach(s => s.classList.remove('active'));
    const target = document.getElementById('sw-screen-' + screen);
    if (target) target.classList.add('active');
}

// ===== WINDOW MANAGEMENT =====
function openWindow(name) {
    const winId = 'win-' + name;
    const win = document.getElementById(winId);
    if (!win) return;
    win.classList.remove('hidden');
    setActiveWindow(winId);
    openWindows.add(name);
    updateTaskbar();
    hideAllSubmenus();
}

function closeWindow(winId) {
    const win = document.getElementById(winId);
    if (!win) return;
    win.style.transition = 'opacity 0.2s, transform 0.2s';
    win.style.opacity = '0';
    win.style.transform = 'scale(0.95)';
    setTimeout(() => {
        win.classList.add('hidden');
        win.style.opacity = '';
        win.style.transform = '';
        win.style.transition = '';
        const name = winId.replace('win-', '');
        openWindows.delete(name);
        updateTaskbar();
    }, 200);
}

function minimizeWindow(winId) {
    const win = document.getElementById(winId);
    if (!win) return;
    win.style.transition = 'opacity 0.2s, transform 0.2s';
    win.style.opacity = '0';
    win.style.transform = 'scale(0.9) translateY(20px)';
    setTimeout(() => {
        win.classList.add('hidden');
        win.style.opacity = '';
        win.style.transform = '';
        win.style.transition = '';
    }, 200);
}

function maximizeWindow(winId) {
    const win = document.getElementById(winId);
    if (!win) return;
    if (win.dataset.maximized === 'true') {
        win.style.top = win.dataset.origTop;
        win.style.left = win.dataset.origLeft;
        win.style.width = win.dataset.origWidth;
        win.style.height = win.dataset.origHeight;
        win.dataset.maximized = 'false';
    } else {
        win.dataset.origTop = win.style.top;
        win.dataset.origLeft = win.style.left;
        win.dataset.origWidth = win.style.width;
        win.dataset.origHeight = win.style.height;
        win.style.top = '0';
        win.style.left = '0';
        win.style.width = '100vw';
        win.style.height = 'calc(100vh - 48px)';
        win.dataset.maximized = 'true';
    }
    setActiveWindow(winId);
}

function setActiveWindow(winId) {
    document.querySelectorAll('.window').forEach(w => w.classList.remove('active'));
    const win = document.getElementById(winId);
    if (win) {
        win.classList.add('active');
        activeWindow = winId;
    }
    updateTaskbar();
}

// ===== DRAG =====
function startDrag(e, winId) {
    if (e.target.closest('.win-controls')) return;
    const win = document.getElementById(winId);
    setActiveWindow(winId);
    dragState = {
        el: win,
        offsetX: e.clientX - win.offsetLeft,
        offsetY: e.clientY - win.offsetTop
    };
    e.preventDefault();
}

document.addEventListener('mousemove', (e) => {
    if (!dragState) return;
    let x = e.clientX - dragState.offsetX;
    let y = e.clientY - dragState.offsetY;
    y = Math.max(0, y);
    dragState.el.style.left = x + 'px';
    dragState.el.style.top = y + 'px';
    dragState.el.dataset.maximized = 'false';
});

document.addEventListener('mouseup', () => { dragState = null; });

// ===== TASKBAR =====
function updateTaskbar() {
    const container = document.getElementById('taskbar-apps');
    container.innerHTML = '';
    const labels = { explorer: '📁 Explorer', notepad: '📝 Notepad', settings: '⚙️ Pengaturan', calculator: '🧮 Kalkulator', learn: '📚 Materi' };
    openWindows.forEach(name => {
        const btn = document.createElement('button');
        btn.className = 'taskbar-app' + (activeWindow === 'win-' + name ? ' active' : '');
        btn.textContent = labels[name] || name;
        btn.onclick = () => {
            const win = document.getElementById('win-' + name);
            if (win.classList.contains('hidden')) {
                win.classList.remove('hidden');
                win.style.opacity = '1';
                win.style.transform = '';
            }
            setActiveWindow('win-' + name);
        };
        container.appendChild(btn);
    });
}

// ===== START MENU =====
function toggleStartMenu(e) {
    e.stopPropagation();
    document.getElementById('start-menu').classList.toggle('hidden');
}
function hideStartMenu() { document.getElementById('start-menu').classList.add('hidden'); }

// ===== CONTEXT MENU =====
document.addEventListener('contextmenu', (e) => {
    if (!document.getElementById('desktop').classList.contains('hidden') && e.target.closest('.desktop-bg, .desktop-icons, .desktop')) {
        e.preventDefault();
        const menu = document.getElementById('context-menu');
        menu.classList.remove('hidden');
        menu.style.left = Math.min(e.clientX, window.innerWidth - 200) + 'px';
        menu.style.top = Math.min(e.clientY, window.innerHeight - 200) + 'px';
    }
});
function hideContextMenu() { document.getElementById('context-menu').classList.add('hidden'); }
document.addEventListener('click', (e) => {
    hideContextMenu();
    if (!e.target.closest('.start-menu') && !e.target.closest('.start-btn')) hideStartMenu();
    if (!e.target.closest('.submenu') && !e.target.closest('.menu-item')) hideAllSubmenus();
});

// ===== SUBMENUS =====
function toggleSubmenu(e, id) {
    e.stopPropagation();
    hideAllSubmenus();
    document.getElementById(id).classList.toggle('hidden');
}
function hideAllSubmenus() { document.querySelectorAll('.submenu').forEach(s => s.classList.add('hidden')); }

// ===== TABS =====
function switchTab(btn, tabId) {
    const container = btn.closest('.window-content') || btn.closest('.window').querySelector('.window-content');
    btn.closest('.learn-tabs').querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const parent = btn.closest('.window');
    parent.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
    document.getElementById(tabId).classList.add('active');
}

// ===== CALCULATOR =====
function calcInput(val) {
    if (calcValue === '0' && val !== '.') calcValue = val;
    else calcValue += val;
    document.getElementById('calc-display').textContent = calcValue;
}
function calcClear() {
    calcValue = '0';
    document.getElementById('calc-display').textContent = '0';
}
function calcEqual() {
    try {
        let expr = calcValue.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-');
        let result = Function('"use strict"; return (' + expr + ')')();
        calcValue = String(result);
        document.getElementById('calc-display').textContent = calcValue;
    } catch { document.getElementById('calc-display').textContent = 'Error'; calcValue = '0'; }
}

// ===== QUIZ =====
function checkQuiz() {
    const answers = { q1: 'b', q2: 'c', q3: 'b' };
    let score = 0;
    for (const [q, ans] of Object.entries(answers)) {
        const selected = document.querySelector(`input[name="${q}"]:checked`);
        if (selected && selected.value === ans) score++;
    }
    const resultEl = document.getElementById('quiz-result');
    resultEl.classList.remove('hidden', 'correct', 'wrong');
    if (score === 3) {
        resultEl.className = 'quiz-result correct';
        resultEl.textContent = `🎉 Sempurna! Skor kamu ${score}/3. Kamu sudah memahami dasar-dasar GUI!`;
    } else {
        resultEl.className = 'quiz-result ' + (score >= 2 ? 'correct' : 'wrong');
        resultEl.textContent = `Skor kamu ${score}/3. ${score >= 2 ? 'Bagus!' : 'Coba pelajari lagi materinya ya!'} `;
    }
}

// ===== CLOCK =====
function updateClock() {
    const now = new Date();
    document.getElementById('tray-clock').textContent = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    updateSwClock();
}

function updateSwClock() {
    const now = new Date();
    const timeStr = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    const days = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    const dateStr = days[now.getDay()] + ', ' + now.getDate() + ' ' + months[now.getMonth()];
    const swTime = document.getElementById('sw-time');
    const swTimeSmall = document.getElementById('sw-time-small');
    const swDate = document.getElementById('sw-date');
    if (swTime) swTime.textContent = timeStr;
    if (swTimeSmall) swTimeSmall.textContent = timeStr;
    if (swDate) swDate.textContent = dateStr;
}

// ===== INFO PANEL =====
const infoData = {
    icon: { title: '📁 Icon (Ikon)', tag: 'Komponen GUI', desc: '<p><strong>Icon</strong> adalah representasi visual kecil dari file, folder, atau aplikasi. Icon memudahkan pengguna mengenali dan mengakses program tanpa perlu mengetik perintah.</p><p>Biasanya pengguna melakukan <strong>double-click</strong> pada icon untuk membuka file atau aplikasi yang terkait.</p>', example: 'Double-klik icon "File Explorer" untuk membuka jendela penjelajah file.' },
    titlebar: { title: '🪟 Title Bar', tag: 'Komponen Window', desc: '<p><strong>Title Bar</strong> (Bilah Judul) adalah bagian paling atas dari sebuah jendela yang menampilkan nama aplikasi atau dokumen.</p><p>Title bar juga berfungsi sebagai pegangan untuk <strong>menggeser (drag)</strong> jendela ke posisi lain di layar.</p><p>Di ujung kanan title bar terdapat tombol kontrol: Minimize, Maximize, dan Close.</p>', example: 'Klik dan tahan title bar, lalu geser untuk memindahkan jendela.' },
    button: { title: '🔘 Button (Tombol)', tag: 'Komponen GUI', desc: '<p><strong>Button</strong> adalah elemen GUI yang dapat diklik untuk menjalankan suatu aksi atau perintah.</p><p>Tombol biasanya memiliki label teks atau ikon yang menjelaskan fungsinya. Saat diklik, tombol akan mengeksekusi fungsi yang telah ditentukan.</p>', example: 'Klik tombol "Simpan" untuk menyimpan pengaturan.' },
    minimize: { title: '─ Minimize', tag: 'Kontrol Window', desc: '<p><strong>Minimize</strong> menyembunyikan jendela dari layar tanpa menutupnya. Jendela yang diminimize akan muncul sebagai tombol di taskbar.</p><p>Klik tombol di taskbar untuk menampilkan kembali jendela.</p>', example: 'Klik tombol "─" untuk menyembunyikan jendela ke taskbar.' },
    maximize: { title: '□ Maximize', tag: 'Kontrol Window', desc: '<p><strong>Maximize</strong> memperbesar jendela hingga memenuhi seluruh layar. Klik lagi untuk mengembalikan ke ukuran semula (Restore).</p>', example: 'Klik tombol "□" untuk memperbesar jendela ke ukuran penuh.' },
    close: { title: '✕ Close', tag: 'Kontrol Window', desc: '<p><strong>Close</strong> menutup jendela dan mengakhiri aplikasi. Data yang belum disimpan mungkin akan hilang.</p>', example: 'Klik tombol "✕" untuk menutup jendela aplikasi.' },
    toolbar: { title: '🔧 Toolbar', tag: 'Komponen Window', desc: '<p><strong>Toolbar</strong> adalah baris tombol dan kontrol yang menyediakan akses cepat ke fungsi-fungsi yang sering digunakan.</p><p>Toolbar biasanya terletak di bawah menu bar dan berisi tombol navigasi, kolom alamat, dan alat lainnya.</p>', example: 'Gunakan tombol navigasi (← Kembali, → Maju) di toolbar untuk berpindah halaman.' },
    textbox: { title: '📝 Text Box', tag: 'Komponen Input', desc: '<p><strong>Text Box</strong> (Kotak Teks) adalah area input satu baris tempat pengguna bisa mengetik teks. Digunakan untuk mengisi data seperti nama, alamat, pencarian, dan lainnya.</p>', example: 'Ketik nama di kolom "Nama Pengguna" pada jendela Pengaturan.' },
    textarea: { title: '📝 Text Area', tag: 'Komponen Input', desc: '<p><strong>Text Area</strong> mirip dengan Text Box, tetapi mendukung input teks <strong>multi-baris</strong>. Digunakan untuk menulis teks panjang seperti catatan, email, atau kode.</p>', example: 'Ketik teks di area Notepad untuk mencoba komponen Text Area.' },
    menubar: { title: '📋 Menu Bar', tag: 'Komponen Window', desc: '<p><strong>Menu Bar</strong> adalah baris horizontal di bagian atas jendela yang berisi daftar menu. Setiap menu berisi kumpulan perintah terkait.</p><p>Contoh menu umum: File, Edit, Format, View, Help.</p>', example: 'Klik "File" pada menu bar Notepad untuk melihat daftar perintah file.' },
    menuitem: { title: '📋 Menu Item', tag: 'Komponen Menu', desc: '<p><strong>Menu Item</strong> adalah pilihan individu di dalam sebuah menu. Setiap item menjalankan perintah tertentu.</p><p>Menu item sering menampilkan <strong>keyboard shortcut</strong> (pintasan keyboard) di sebelah kanannya.</p>', example: 'Menu item "Save" (Ctrl+S) menyimpan dokumen yang sedang terbuka.' },
    sidebar: { title: '📂 Sidebar', tag: 'Komponen Navigasi', desc: '<p><strong>Sidebar</strong> (Panel Samping) adalah area navigasi vertikal di sisi jendela yang menyediakan akses cepat ke lokasi atau fitur tertentu.</p>', example: 'Klik item "Dokumen" di sidebar untuk menavigasi ke folder Dokumen.' },
    checkbox: { title: '☑️ Checkbox', tag: 'Komponen Input', desc: '<p><strong>Checkbox</strong> (Kotak Centang) memungkinkan pengguna memilih <strong>satu atau lebih</strong> opsi dari daftar. Setiap checkbox bersifat independen.</p><p>Perbedaan dengan Radio Button: Checkbox membolehkan pilihan ganda.</p>', example: 'Centang "Tampilkan Icon Desktop" untuk menampilkan ikon di desktop.' },
    radio: { title: '🔵 Radio Button', tag: 'Komponen Input', desc: '<p><strong>Radio Button</strong> memungkinkan pengguna memilih <strong>tepat satu</strong> opsi dari sekelompok pilihan. Memilih satu radio button akan membatalkan pilihan lainnya.</p><p>Perbedaan dengan Checkbox: Radio button hanya mengizinkan satu pilihan.</p>', example: 'Pilih ukuran font "Kecil", "Sedang", atau "Besar" — hanya satu yang bisa dipilih.' },
    dropdown: { title: '▼ Dropdown', tag: 'Komponen Input', desc: '<p><strong>Dropdown</strong> (Daftar Turun) adalah kontrol yang menampilkan daftar pilihan saat diklik. Pengguna memilih satu opsi dari daftar.</p><p>Dropdown menghemat ruang layar karena daftar tersembunyi sampai diklik.</p>', example: 'Klik dropdown "Tema Warna" untuk memilih skema warna.' },
    slider: { title: '🎚️ Slider', tag: 'Komponen Input', desc: '<p><strong>Slider</strong> (Penggeser) memungkinkan pengguna memilih nilai dari rentang tertentu dengan menggeser indikator.</p><p>Slider ideal untuk pengaturan nilai seperti volume, kecerahan, atau ukuran.</p>', example: 'Geser slider "Kecerahan" untuk mengatur tingkat kecerahan layar.' },
    label: { title: '🏷️ Label', tag: 'Komponen GUI', desc: '<p><strong>Label</strong> adalah teks deskriptif yang menjelaskan fungsi dari elemen GUI lain. Label tidak bersifat interaktif, tetapi membantu pengguna memahami apa yang harus dilakukan.</p>', example: 'Label "Nama Pengguna" menjelaskan bahwa kolom di bawahnya untuk memasukkan nama.' },
    tab: { title: '📑 Tab', tag: 'Komponen Navigasi', desc: '<p><strong>Tab</strong> adalah kontrol navigasi yang memungkinkan pengguna beralih antara beberapa halaman konten dalam satu jendela.</p><p>Tab mengorganisasi konten yang banyak menjadi bagian-bagian yang lebih mudah dikelola.</p>', example: 'Klik tab "Komponen" untuk melihat daftar komponen GUI.' },
    taskbar: { title: '📊 Taskbar', tag: 'Komponen Desktop', desc: '<p><strong>Taskbar</strong> (Bilah Tugas) adalah baris horizontal di bagian bawah desktop yang menampilkan tombol Start, aplikasi yang sedang berjalan, dan system tray.</p><p>Taskbar memudahkan pengguna beralih antar aplikasi yang terbuka.</p>', example: 'Klik ikon aplikasi di taskbar untuk beralih ke jendela tersebut.' },
    startmenu: { title: '⊞ Start Menu', tag: 'Komponen Desktop', desc: '<p><strong>Start Menu</strong> (Menu Mulai) adalah titik akses utama ke semua program dan pengaturan di sistem operasi.</p><p>Diperkenalkan oleh Windows 95, Start Menu menjadi standar navigasi desktop.</p>', example: 'Klik tombol "Mulai" di taskbar untuk membuka daftar aplikasi.' },
    systemtray: { title: '🔔 System Tray', tag: 'Komponen Desktop', desc: '<p><strong>System Tray</strong> (Area Notifikasi) terletak di sudut kanan bawah taskbar. Menampilkan ikon status sistem seperti volume, jaringan, baterai, dan jam.</p>', example: 'Lihat ikon 🔊 untuk volume, 🌐 untuk jaringan, dan jam di system tray.' },
    contextmenu: { title: '📋 Context Menu', tag: 'Komponen GUI', desc: '<p><strong>Context Menu</strong> (Menu Konteks) adalah menu yang muncul saat pengguna melakukan <strong>klik kanan</strong>. Menu ini berisi perintah yang relevan dengan objek yang diklik.</p><p>Context menu juga disebut "right-click menu" atau "popup menu".</p>', example: 'Klik kanan pada area kosong desktop untuk melihat context menu.' },
    // ===== SMARTWATCH INFO =====
    'sw-watchface': { title: '⌚ Watch Face', tag: 'Komponen Smartwatch', desc: '<p><strong>Watch Face</strong> (Tampilan Jam) adalah layar utama smartwatch yang menampilkan waktu, tanggal, dan informasi penting lainnya.</p><p>Watch face bisa dikustomisasi dengan berbagai desain — analog, digital, atau infografis. Ini adalah contoh GUI yang diadaptasi untuk layar kecil.</p>', example: 'Klik watch face untuk melihat penjelasan tentang tampilan utama smartwatch.' },
    'sw-statusbar': { title: '📊 Status Bar', tag: 'Komponen Smartwatch', desc: '<p><strong>Status Bar</strong> pada smartwatch menampilkan informasi penting seperti level baterai, konektivitas, dan waktu dalam ukuran kecil di bagian atas layar.</p><p>Mirip dengan status bar di smartphone dan desktop, tetapi dipadatkan untuk layar yang sangat kecil.</p>', example: 'Lihat ikon baterai dan sinyal di bagian atas layar smartwatch.' },
    'sw-widget': { title: '📱 Widget / Complication', tag: 'Komponen Smartwatch', desc: '<p><strong>Widget</strong> atau <strong>Complication</strong> pada smartwatch adalah elemen kecil yang menampilkan informasi ringkas tanpa perlu membuka aplikasi.</p><p>Contoh: detak jantung, cuaca, langkah, kalori. Istilah "complication" berasal dari dunia jam tangan tradisional untuk fitur tambahan selain penunjuk waktu.</p>', example: 'Klik widget detak jantung ❤️ untuk membuka detail fitness.' },
    'sw-appicon': { title: '📱 App Icon (Ikon Aplikasi)', tag: 'Komponen Smartwatch', desc: '<p><strong>App Icon</strong> pada smartwatch adalah ikon bundar kecil yang mewakili aplikasi. Berbeda dengan desktop yang menggunakan double-click, smartwatch menggunakan <strong>single tap</strong> karena berbasis sentuh.</p><p>App grid smartwatch biasanya menggunakan tata letak grid atau list karena keterbatasan layar.</p>', example: 'Tap ikon aplikasi untuk membuka aplikasi yang diinginkan.' },
    'sw-notification': { title: '🔔 Notification', tag: 'Komponen Smartwatch', desc: '<p><strong>Notification</strong> (Notifikasi) pada smartwatch menampilkan pesan masuk dari ponsel yang terhubung. Notifikasi biasanya ditampilkan dalam bentuk kartu kecil dengan ikon aplikasi dan preview teks.</p><p>GUI smartwatch mengoptimalkan notifikasi agar mudah dibaca sekilas di layar kecil.</p>', example: 'Lihat notifikasi WhatsApp dan Gmail yang masuk ke smartwatch.' },
    'sw-toggle': { title: '🔘 Toggle Switch', tag: 'Komponen Smartwatch', desc: '<p><strong>Toggle Switch</strong> adalah kontrol on/off yang umum digunakan di GUI smartwatch dan mobile. Pengguna mengetuk toggle untuk mengubah status antara aktif dan nonaktif.</p><p>Toggle lebih cocok untuk layar sentuh kecil dibandingkan checkbox karena area sentuhnya lebih besar.</p>', example: 'Tap toggle Wi-Fi untuk mengaktifkan atau menonaktifkan koneksi.' },
    'sw-slider': { title: '🎚️ Slider Smartwatch', tag: 'Komponen Smartwatch', desc: '<p><strong>Slider</strong> pada smartwatch berfungsi sama seperti di desktop — mengatur nilai dalam rentang tertentu. Namun, slider smartwatch biasanya lebih kecil dan dioperasikan dengan sentuhan jari atau digital crown.</p>', example: 'Geser slider kecerahan untuk mengatur tingkat cahaya layar smartwatch.' },
    'sw-crown': { title: '👑 Digital Crown', tag: 'Hardware Smartwatch', desc: '<p><strong>Digital Crown</strong> adalah tombol fisik bulat di sisi smartwatch yang bisa diputar untuk scroll dan ditekan untuk navigasi. Ini adalah contoh bagaimana GUI smartwatch mengkombinasikan input fisik dengan antarmuka grafis.</p><p>Digital Crown memungkinkan kontrol presisi di layar kecil tanpa menutupi tampilan dengan jari.</p>', example: 'Putar crown untuk scroll konten, tekan untuk kembali ke home.' },
    'sw-sidebutton': { title: '⏸️ Side Button', tag: 'Hardware Smartwatch', desc: '<p><strong>Side Button</strong> adalah tombol fisik di sisi smartwatch yang biasanya digunakan untuk mengakses fitur cepat seperti daftar aplikasi terbaru atau pembayaran digital.</p>', example: 'Tekan side button untuk melihat daftar aplikasi yang baru dibuka.' },
    'sw-progressring': { title: '⭕ Progress Ring', tag: 'Komponen Smartwatch', desc: '<p><strong>Progress Ring</strong> (Cincin Progres) adalah elemen GUI khas smartwatch yang menampilkan kemajuan aktivitas dalam bentuk lingkaran. Desain lingkaran sangat cocok untuk layar bulat smartwatch.</p><p>Biasanya ada 3 cincin: Gerak (merah), Latihan (hijau), Berdiri (biru).</p>', example: 'Lihat 3 cincin aktivitas yang menunjukkan progres harian Anda.' },
    'sw-navbutton': { title: '🏠 Navigation Button', tag: 'Komponen Smartwatch', desc: '<p><strong>Navigation Button</strong> pada smartwatch menggantikan taskbar desktop. Karena layar kecil, navigasi menggunakan tombol sederhana untuk berpindah antar layar utama.</p><p>Berbeda dengan desktop yang bisa menampilkan banyak jendela, smartwatch menampilkan satu layar penuh pada satu waktu.</p>', example: 'Tap tombol Home 🏠 untuk kembali ke tampilan jam utama.' },
    'sw-listitem': { title: '📋 List Item', tag: 'Komponen Smartwatch', desc: '<p><strong>List Item</strong> adalah elemen daftar yang umum digunakan di GUI smartwatch untuk menampilkan menu pengaturan dan opsi. Setiap item biasanya menampilkan ikon, label, dan chevron (›) untuk menandakan sub-menu.</p><p>Daftar bisa di-scroll secara vertikal menggunakan sentuhan atau digital crown.</p>', example: 'Tap item "Tampilan Jam" untuk mengubah desain watch face.' }
};

function showInfo(key) {
    const data = infoData[key];
    if (!data) return;
    const body = document.getElementById('info-body');
    body.innerHTML = `<span class="info-tag">${data.tag}</span><h4>${data.title}</h4>${data.desc}<div class="info-example">💡 ${data.example}</div>`;
    if (!infoPanelOpen) toggleInfoPanel();
}

function toggleInfoPanel() {
    const panel = document.getElementById('info-panel');
    infoPanelOpen = !infoPanelOpen;
    panel.classList.toggle('hidden', !infoPanelOpen);
}

function closeInfoPanel() {
    infoPanelOpen = false;
    document.getElementById('info-panel').classList.add('hidden');
}

// ===== WINDOW FOCUS ON CLICK =====
document.addEventListener('mousedown', (e) => {
    const win = e.target.closest('.window');
    if (win && !win.classList.contains('hidden')) {
        setActiveWindow(win.id);
    }
});
