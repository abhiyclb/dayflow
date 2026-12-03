// =========================================================
// 0. アプリバージョン＆PWAアイコン・Manifest・ServiceWorker動的生成
// =========================================================
const APP_VERSION = 'v2.2.7';
const STORAGE_KEY = 'dayflow_pro_artdeco_v5';
const LEGACY_STORAGE_KEYS = ['dayflow_pro_artdeco_v4', 'dayflow_pro_artdeco_v3'];
const PX_PER_MIN = 1.45;
const TOP_BUFFER_PX = 28;

function drawArtDecoAppIconToCanvas(canvas, size) {
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const s = size / 100;

    ctx.save();
    ctx.scale(s, s);

    const bgGrad = ctx.createRadialGradient(50, 45, 5, 50, 50, 65);
    bgGrad.addColorStop(0, '#1A293E');
    bgGrad.addColorStop(1, '#09131F');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 100, 100);

    ctx.strokeStyle = '#C5A059';
    ctx.lineWidth = 2.4;
    ctx.strokeRect(4, 4, 92, 92);

    ctx.strokeStyle = 'rgba(232, 200, 114, 0.45)';
    ctx.lineWidth = 0.8;
    ctx.strokeRect(8, 8, 84, 84);

    ctx.strokeStyle = '#E8C872';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(50, 14);
    ctx.lineTo(86, 50);
    ctx.lineTo(50, 86);
    ctx.lineTo(14, 50);
    ctx.closePath();
    ctx.stroke();

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(50, 50, 22, 0, Math.PI * 2);
    ctx.stroke();

    ctx.lineCap = 'round';
    ctx.strokeStyle = '#F3D98B';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(50, 50);
    ctx.lineTo(41, 41);
    ctx.stroke();

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.moveTo(50, 50);
    ctx.lineTo(62, 37);
    ctx.stroke();

    ctx.fillStyle = '#E8C872';
    ctx.beginPath();
    ctx.arc(50, 50, 2.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
}

function triggerBlobDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function downloadPwaIconPng(size) {
    const canvas = document.createElement('canvas');
    drawArtDecoAppIconToCanvas(canvas, size);
    canvas.toBlob((blob) => {
        if (blob) {
            triggerBlobDownload(blob, `icon-${size}.png`);
            showToast(`icon-${size}.png を保存しました`);
        }
    }, 'image/png');
}

function getPwaManifestContent() {
    return JSON.stringify({
        name: 'DayFlow Pro — Art Deco Daily Planner',
        short_name: 'DayFlow Pro',
        version: APP_VERSION,
        start_url: './index.html',
        display: 'standalone',
        background_color: '#FFFFFF',
        theme_color: '#FFFFFF',
        orientation: 'portrait',
        icons: [
            { src: './icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any maskable' },
            { src: './icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' }
        ]
    }, null, 2);
}

function getPwaServiceWorkerContent() {
    const cacheName = `dayflow-pro-${APP_VERSION}-split`;
    return `const CACHE_NAME = '${cacheName}';
const ASSETS = [
  './',
  './index.html',
  './style.css',
  './style.css?v=2.2.7',
  './app.js',
  './app.js?v=2.2.7',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    fetch(event.request)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy)).catch(() => {});
        return res;
      })
      .catch(() => caches.match(event.request))
  );
});
`;
}

function downloadPwaManifestJson() {
    const blob = new Blob([getPwaManifestContent()], { type: 'application/manifest+json' });
    triggerBlobDownload(blob, 'manifest.json');
    showToast('manifest.json を保存しました');
}

function downloadPwaServiceWorkerJs() {
    const blob = new Blob([getPwaServiceWorkerContent()], { type: 'application/javascript' });
    triggerBlobDownload(blob, 'sw.js');
    showToast(`sw.js (dayflow-pro-${APP_VERSION}-split) を保存しました`);
}

async function downloadPwaSourceFile(filename) {
    try {
        if (filename === 'manifest.json') {
            downloadPwaManifestJson();
            return;
        }
        if (filename === 'sw.js') {
            downloadPwaServiceWorkerJs();
            return;
        }
        const targetUrl = filename === 'index.html'
            ? `./index.html?v=${Date.now()}`
            : `./${filename}?v=${APP_VERSION.replace('v', '')}`;
        const res = await fetch(targetUrl, { cache: 'no-store' });
        if (!res.ok) throw new Error('Fetch failed');
        const text = await res.text();
        const mime = filename.endsWith('.html')
            ? 'text/html;charset=utf-8'
            : (filename.endsWith('.css') ? 'text/css;charset=utf-8' : 'application/javascript;charset=utf-8');
        const blob = new Blob([text], { type: mime });
        triggerBlobDownload(blob, filename);
        showToast(`${filename} を保存しました`);
    } catch (_) {
        if (filename === 'index.html') {
            const htmlDoc = '<!DOCTYPE html>\n' + document.documentElement.outerHTML;
            triggerBlobDownload(new Blob([htmlDoc], { type: 'text/html;charset=utf-8' }), 'index.html');
            showToast('index.html を保存しました');
        } else {
            showToast(`${filename} の取得に失敗しました（オンライン環境でお試しください）`, 'error');
        }
    }
}

async function downloadAllPwaSourceBundle() {
    const files = ['index.html', 'style.css', 'app.js', 'manifest.json', 'sw.js'];
    for (let i = 0; i < files.length; i++) {
        await downloadPwaSourceFile(files[i]);
        await new Promise(r => setTimeout(r, 420));
    }
    showToast('全5ファイルの書き出しが完了しました');
}

function initPwaSupport() {
    try {
        const appleCanvas = document.createElement('canvas');
        drawArtDecoAppIconToCanvas(appleCanvas, 180);
        const appleLink = document.getElementById('dynamic-apple-icon');
        if (appleLink) appleLink.href = appleCanvas.toDataURL('image/png');
    } catch (_) {}

    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
        navigator.serviceWorker.register('./sw.js?v=2.2.7').then((reg) => {
            reg.update().catch(() => {});
        }).catch(() => {});
    }
}

// =========================================================
// 0.1 独立した「タップ音」＆「iPhone実機物理バイブレーション（Taptic）」エンジン
// =========================================================
let lastHapticTimestamp = 0;

function playTapClickSound(style = 'selection') {
    if (typeof state !== 'undefined' && state.tapSoundEnabled === false) return;
    try {
        const ctx = getAudioContext();
        if (!ctx) return;
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';

        if (style === 'tick') {
            osc.frequency.setValueAtTime(1150, now);
            osc.frequency.exponentialRampToValueAtTime(520, now + 0.014);
            gain.gain.setValueAtTime(0.06, now);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.016);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now);
            osc.stop(now + 0.018);
        } else if (style === 'heavy' || style === 'success') {
            osc.frequency.setValueAtTime(680, now);
            osc.frequency.exponentialRampToValueAtTime(1020, now + 0.045);
            gain.gain.setValueAtTime(0.11, now);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now);
            osc.stop(now + 0.06);
        } else {
            osc.frequency.setValueAtTime(880, now);
            osc.frequency.exponentialRampToValueAtTime(440, now + 0.022);
            gain.gain.setValueAtTime(0.08, now);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.025);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now);
            osc.stop(now + 0.028);
        }
    } catch (_) {}
}

function fireSinglePhysicalPulse() {
    try {
        const tapticLabel = document.getElementById('ios-taptic-label');
        if (tapticLabel) {
            tapticLabel.click();
        }
    } catch (_) {}

    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        try {
            navigator.vibrate(14);
        } catch (_) {}
    }
}

function triggerHapticFeedback(style = 'selection') {
    const now = performance.now();
    const minInterval = style === 'tick' ? 35 : 55;
    if (now - lastHapticTimestamp < minInterval) return;
    lastHapticTimestamp = now;

    if (typeof state === 'undefined' || state.tapSoundEnabled !== false) {
        playTapClickSound(style);
    }

    if (typeof state === 'undefined' || state.hapticEnabled !== false) {
        fireSinglePhysicalPulse();
        if (style === 'heavy' || style === 'success') {
            setTimeout(() => {
                fireSinglePhysicalPulse();
            }, 65);
        }
    }
}

function testTapSoundOnly() {
    if (typeof state !== 'undefined' && state.tapSoundEnabled === false) {
        showToast('タップ音がオフになっています', 'error');
        return;
    }
    playTapClickSound('success');
    showToast('タップ音を再生しました');
}

function testPureVibration() {
    if (typeof state !== 'undefined' && state.hapticEnabled === false) {
        showToast('タップ時の振動がオフになっています', 'error');
        return;
    }
    fireSinglePhysicalPulse();
    setTimeout(() => fireSinglePhysicalPulse(), 65);
    showToast('Taptic振動を送信しました');
}

// =========================================================
// 0.5 汎用ドラムロールピッカー（キーボード非起動・完全縦軸ロック）
// =========================================================
const WHEEL_ITEM_H = 44;
let wheelPickerContext = null;

function bindVerticalAxisLock(colEl) {
    if (!colEl) return;
    colEl.addEventListener('touchstart', (e) => {
        if (e.touches.length !== 1) return;
        e.stopPropagation();
    }, { passive: true });

    colEl.addEventListener('touchmove', (e) => {
        if (e.touches.length !== 1) return;
        e.stopPropagation();
        if (colEl.scrollLeft !== 0) colEl.scrollLeft = 0;
    }, { passive: true });

    colEl.addEventListener('wheel', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const delta = e.deltaY > 0 ? WHEEL_ITEM_H : -WHEEL_ITEM_H;
        colEl.scrollTop += delta;
    }, { passive: false });
}

function openWheelPicker({ title, columns, onConfirm }) {
    wheelPickerContext = {
        columns,
        onConfirm,
        lastIndices: columns.map(col => {
            const idx = col.options.findIndex(o => o.value === col.selectedValue);
            return idx >= 0 ? idx : 0;
        })
    };
    document.getElementById('wheel-picker-title').textContent = title || '値を選択';

    const colsContainer = document.getElementById('wheel-picker-columns');
    colsContainer.innerHTML = columns.map((col, cIdx) => {
        const optionsHtml = col.options.map((opt, oIdx) => `
            <div class="wheel-item text-lg font-mono font-bold text-[#415A77]"
                 data-col="${cIdx}" data-idx="${oIdx}"
                 onclick="scrollWheelColumnToIndex(${cIdx}, ${oIdx}, true)">
                ${escapeHTML(opt.label)}
            </div>
        `).join('');

        const suffixHtml = col.suffix
            ? `<span class="text-sm font-extrabold text-[#0D1B2A] shrink-0 pointer-events-none">${escapeHTML(col.suffix)}</span>`
            : '';

        return `
            <div class="flex items-center gap-1.5">
                <div id="wheel-col-${cIdx}" class="wheel-scroll-col ${col.widthClass || 'w-24'}" onscroll="onWheelColumnScroll(${cIdx})">
                    <div style="height: 88px; flex-shrink: 0;"></div>
                    ${optionsHtml}
                    <div style="height: 88px; flex-shrink: 0;"></div>
                </div>
                ${suffixHtml}
            </div>
        `;
    }).join('');

    document.getElementById('wheel-picker-sheet').classList.remove('hidden');

    requestAnimationFrame(() => {
        columns.forEach((col, cIdx) => {
            const colEl = document.getElementById(`wheel-col-${cIdx}`);
            bindVerticalAxisLock(colEl);
            const foundIdx = col.options.findIndex(o => o.value === col.selectedValue);
            const targetIdx = foundIdx >= 0 ? foundIdx : 0;
            if (colEl) {
                colEl.scrollTop = targetIdx * WHEEL_ITEM_H;
                updateWheelColumnHighlight(cIdx, targetIdx);
            }
        });
    });
}

function scrollWheelColumnToIndex(cIdx, oIdx, smooth = true) {
    const el = document.getElementById(`wheel-col-${cIdx}`);
    if (!el) return;
    if (smooth) {
        el.scrollTo({
            top: oIdx * WHEEL_ITEM_H,
            behavior: 'smooth'
        });
    } else {
        el.scrollTop = oIdx * WHEEL_ITEM_H;
    }
    updateWheelColumnHighlight(cIdx, oIdx);
}

function onWheelColumnScroll(cIdx) {
    const el = document.getElementById(`wheel-col-${cIdx}`);
    if (!el || !wheelPickerContext) return;
    if (el.scrollLeft !== 0) el.scrollLeft = 0;
    const maxIdx = wheelPickerContext.columns[cIdx].options.length - 1;
    const idx = Math.max(0, Math.min(maxIdx, Math.round(el.scrollTop / WHEEL_ITEM_H)));
    if (wheelPickerContext.lastIndices && wheelPickerContext.lastIndices[cIdx] !== idx) {
        wheelPickerContext.lastIndices[cIdx] = idx;
        triggerHapticFeedback('tick');
    }
    updateWheelColumnHighlight(cIdx, idx);
}

function updateWheelColumnHighlight(cIdx, activeIdx) {
    const el = document.getElementById(`wheel-col-${cIdx}`);
    if (!el) return;
    const items = el.querySelectorAll('.wheel-item');
    items.forEach((item, idx) => {
        if (idx === activeIdx) {
            item.className = 'wheel-item text-xl font-mono font-extrabold text-[#0D1B2A] scale-105';
        } else if (Math.abs(idx - activeIdx) === 1) {
            item.className = 'wheel-item text-base font-mono font-bold text-[#415A77] opacity-75';
        } else {
            item.className = 'wheel-item text-sm font-mono font-semibold text-[#94A3B8] opacity-45';
        }
    });
}

function confirmWheelPicker() {
    if (!wheelPickerContext) return;
    triggerHapticFeedback('medium');
    const selectedValues = wheelPickerContext.columns.map((col, cIdx) => {
        const el = document.getElementById(`wheel-col-${cIdx}`);
        const maxIdx = col.options.length - 1;
        const idx = el ? Math.max(0, Math.min(maxIdx, Math.round(el.scrollTop / WHEEL_ITEM_H))) : 0;
        return col.options[idx].value;
    });
    const cb = wheelPickerContext.onConfirm;
    closeWheelPicker();
    if (typeof cb === 'function') cb(selectedValues);
}

function closeWheelPicker() {
    document.getElementById('wheel-picker-sheet').classList.add('hidden');
    wheelPickerContext = null;
}

function buildNumberOptions(min, max, step = 1, padZero = false) {
    const opts = [];
    for (let v = min; v <= max; v += step) {
        opts.push({
            value: v,
            label: padZero ? String(v).padStart(2, '0') : String(v)
        });
    }
    return opts;
}

function openSingleFocusPicker() {
    const current = state.timerConfig.singleMin || 25;
    openWheelPicker({
        title: 'フォーカス時間を選択',
        columns: [
            {
                options: buildNumberOptions(1, 240, 1, false),
                selectedValue: current,
                suffix: '分',
                widthClass: 'w-28'
            }
        ],
        onConfirm: ([mins]) => {
            setSingleFocusMinutes(mins);
        }
    });
}

function openPomodoroFieldPicker(field) {
    const cfg = state.timerConfig.pomodoro;
    const meta = {
        workMin: { title: '集中時間を選択', min: 1, max: 180, suffix: '分' },
        shortBreakMin: { title: '小休憩時間を選択', min: 1, max: 60, suffix: '分' },
        sets: { title: 'セット数を選択', min: 1, max: 12, suffix: '回' },
        longBreakMin: { title: 'セット後休憩を選択', min: 1, max: 120, suffix: '分' }
    }[field];
    if (!meta) return;

    openWheelPicker({
        title: meta.title,
        columns: [
            {
                options: buildNumberOptions(meta.min, meta.max, 1, false),
                selectedValue: cfg[field],
                suffix: meta.suffix,
                widthClass: 'w-28'
            }
        ],
        onConfirm: ([val]) => {
            updatePomodoroCustomField(field, val);
        }
    });
}

function openQuickLaterDurationPicker() {
    const current = parseInt(document.getElementById('quick-later-duration').value, 10) || 30;
    openWheelPicker({
        title: '所要時間を選択',
        columns: [
            {
                options: buildNumberOptions(5, 240, 5, false),
                selectedValue: current,
                suffix: '分',
                widthClass: 'w-28'
            }
        ],
        onConfirm: ([mins]) => {
            document.getElementById('quick-later-duration').value = String(mins);
            document.getElementById('quick-later-dur-label').textContent = `${mins}分`;
        }
    });
}

function openLaterModalDurationPicker() {
    const current = parseInt(document.getElementById('edit-later-dur').value, 10) || 30;
    openWheelPicker({
        title: '目安の所要時間を選択',
        columns: [
            {
                options: buildNumberOptions(5, 360, 5, false),
                selectedValue: current,
                suffix: '分',
                widthClass: 'w-28'
            }
        ],
        onConfirm: ([mins]) => {
            document.getElementById('edit-later-dur').value = String(mins);
            document.getElementById('edit-later-dur-display').textContent = `${mins}分`;
        }
    });
}

function openFormTimePicker(prefix, fieldType) {
    const hiddenId = `edit-${prefix}-${fieldType}`;
    const currentStr = document.getElementById(hiddenId).value || '09:00';
    const [curH, curM] = currentStr.split(':').map(Number);

    const hourOpts = buildNumberOptions(0, 23, 1, true);
    const minOpts = buildNumberOptions(0, 55, 5, true);
    const snappedM = Math.min(55, Math.round((curM || 0) / 5) * 5);

    openWheelPicker({
        title: fieldType === 'start' ? '開始時刻を選択' : '終了時刻を選択',
        columns: [
            { options: hourOpts, selectedValue: curH || 0, suffix: '時', widthClass: 'w-20' },
            { options: minOpts, selectedValue: snappedM, suffix: '分', widthClass: 'w-20' }
        ],
        onConfirm: ([h, m]) => {
            const formatted = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
            document.getElementById(hiddenId).value = formatted;
            syncFormTime(prefix);
        }
    });
}

function openFormDurationPicker(prefix) {
    const current = parseInt(document.getElementById(`edit-${prefix}-dur`).value, 10) || 30;
    openWheelPicker({
        title: '任意分数を選択',
        columns: [
            {
                options: buildNumberOptions(5, 720, 5, false),
                selectedValue: current,
                suffix: '分',
                widthClass: 'w-28'
            }
        ],
        onConfirm: ([mins]) => {
            document.getElementById(`edit-${prefix}-dur`).value = String(mins);
            syncFormTime(prefix);
        }
    });
}

// =========================================================
// 1. 状態管理・永続化 (LocalStorage) & リッチカテゴリ定義
// =========================================================
function getTodayStr() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const JEWEL_PALETTE = [
    { key: 'sapphire', name: 'ロイヤルサファイア', hex: '#1D4ED8' },
    { key: 'emerald', name: 'ディープエメラルド', hex: '#047857' },
    { key: 'burgundy', name: 'インペリアルバーガンディ', hex: '#BE123C' },
    { key: 'amber', name: 'バーニッシュドアンバー', hex: '#B45309' },
    { key: 'amethyst', name: 'ロイヤルアメジスト', hex: '#6D28D9' },
    { key: 'teal', name: 'ディープティール', hex: '#0F766E' },
    { key: 'midnight', name: 'ミッドナイトネイビー', hex: '#0D1B2A' },
    { key: 'terracotta', name: 'テラコッタローズ', hex: '#C2410C' }
];

const RECURRING_TINTS = {
    champagne: { name: 'シャンパンクリーム', bg: '#FDF9F0', border: '#DFC793', swatch: '#F5E6C4' },
    sapphire: { name: 'ソフトサファイア', bg: '#EFF6FF', border: '#93C5FD', swatch: '#DBEAFE' },
    emerald: { name: 'ソフトエメラルド', bg: '#ECFDF5', border: '#6EE7B7', swatch: '#D1FAE5' },
    burgundy: { name: 'ソフトバーガンディ', bg: '#FFF1F2', border: '#FDA4AF', swatch: '#FFE4E6' },
    amethyst: { name: 'ソフトアメジスト', bg: '#F5F3FF', border: '#C4B5FD', swatch: '#EDE9FE' },
    bronze: { name: 'ウォームブロンズ', bg: '#FFFBEB', border: '#FCD34D', swatch: '#FEF3C7' }
};

const ICON_GROUPS = [
    {
        title: '生活',
        icons: [
            { key: 'sun', label: '太陽', paths: '<circle cx="12" cy="12" r="4"/><line x1="12" y1="2" x2="12" y2="5"/><line x1="12" y1="19" x2="12" y2="22"/><line x1="4.93" y1="4.93" x2="7.05" y2="7.05"/><line x1="16.95" y1="16.95" x2="19.07" y2="19.07"/><line x1="2" y1="12" x2="5" y2="12"/><line x1="19" y1="12" x2="22" y2="12"/><line x1="4.93" y1="19.07" x2="7.05" y2="16.95"/><line x1="16.95" y1="7.05" x2="19.07" y2="4.93"/>' },
            { key: 'moon', label: '月', paths: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>' },
            { key: 'bed', label: '睡眠', paths: '<path d="M2 4v16"/><path d="M2 8h18a2 2 0 0 1 2 2v10"/><path d="M2 17h20"/><path d="M6 8v9"/>' },
            { key: 'home', label: '家', paths: '<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>' },
            { key: 'utensils', label: '食事', paths: '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2v0a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>' },
            { key: 'coffee', label: 'カフェ', paths: '<path d="M18 8h1a4 4 0 0 1 0 8h-1"/><path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z"/><line x1="6" y1="1" x2="6" y2="4"/><line x1="10" y1="1" x2="10" y2="4"/><line x1="14" y1="1" x2="14" y2="4"/>' },
            { key: 'cart', label: '買い物', paths: '<circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/>' },
            { key: 'shirt', label: '衣類', paths: '<path d="M20.38 3.46L16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z"/>' },
            { key: 'water', label: '水分', paths: '<path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/>' },
            { key: 'gift', label: 'ギフト', paths: '<polyline points="20 12 20 22 4 22 4 12"/><rect x="2" y="7" width="20" height="5"/><line x1="12" y1="22" x2="12" y2="7"/><path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z"/><path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"/>' }
        ]
    },
    {
        title: '仕事・学習',
        icons: [
            { key: 'briefcase', label: '仕事', paths: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>' },
            { key: 'monitor', label: 'PC作業', paths: '<rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/>' },
            { key: 'book', label: '読書', paths: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>' },
            { key: 'graduation', label: '学習', paths: '<path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/>' },
            { key: 'chart', label: '分析', paths: '<line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>' },
            { key: 'lightbulb', label: 'アイデア', paths: '<path d="M9 18h6"/><path d="M10 22h4"/><path d="M15.09 14c.18-.98.65-1.74 1.41-2.5A4.65 4.65 0 0 0 18 8 6 6 0 0 0 6 8c0 1 .23 2.23 1.5 3.5A4.61 4.61 0 0 1 8.91 14"/>' },
            { key: 'pen', label: '執筆', paths: '<path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>' },
            { key: 'users', label: '会議', paths: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>' }
        ]
    },
    {
        title: '健康・クリエイティブ',
        icons: [
            { key: 'heartpulse', label: 'ヘルス', paths: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>' },
            { key: 'dumbbell', label: '運動', paths: '<path d="M6.5 6.5h11"/><path d="M6.5 17.5h11"/><path d="M4 9v6"/><path d="M20 9v6"/><path d="M2 10.5v3"/><path d="M22 10.5v3"/><line x1="12" y1="6.5" x2="12" y2="17.5"/>' },
            { key: 'heart', label: 'ケア', paths: '<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>' },
            { key: 'leaf', label: '自然', paths: '<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>' },
            { key: 'brush', label: 'アート', paths: '<path d="M9.06 11.9l8.07-8.06a2.85 2.85 0 1 1 4.03 4.03l-8.06 8.08"/><path d="M7.07 14.94c-1.66 0-3 1.35-3 3.02 0 1.33-2.5 1.52-2 2.02 1.08 1.1 2.49 2.02 4 2.02 2.2 0 4-1.8 4-4.04a3.01 3.01 0 0 0-3-3.02z"/>' },
            { key: 'music', label: '音楽', paths: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>' },
            { key: 'star', label: '重要', paths: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>' },
            { key: 'clock', label: '時計', paths: '<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/>' }
        ]
    }
];

const ICON_MAP = {};
ICON_GROUPS.forEach(g => g.icons.forEach(ic => { ICON_MAP[ic.key] = ic; }));

function renderCustomIconSvg(iconKey, sizeClass = 'w-4 h-4', colorClass = '') {
    const ic = ICON_MAP[iconKey];
    if (!ic) {
        return `<span class="inline-block w-2.5 h-2.5 rotate-45 border-[1.8px] border-[#0D1B2A] bg-white"></span>`;
    }
    return `<svg class="${sizeClass} ${colorClass}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${ic.paths}</svg>`;
}

const DEFAULT_CATEGORIES = {
    work: { label: '仕事・学習', barColor: '#1D4ED8' },
    routine: { label: '生活・ルーティン', barColor: '#047857' },
    break: { label: '休憩・リフレッシュ', barColor: '#BE123C' },
    important: { label: '予定・その他', barColor: '#B45309' }
};

let state = {
    activeTab: 'home',
    activeDate: getTodayStr(),
    timelineViewMode: 'week',
    timelineRangeMode: 'day',
    categoryFilter: 'all',
    selectedTaskId: null,
    laterExpanded: true,
    recordPeriod: 'day',
    focusLinkedTaskId: '',
    timerConfig: {
        mode: 'single',
        singleMin: 25,
        pomodoro: {
            workMin: 25,
            shortBreakMin: 5,
            sets: 4,
            longBreakMin: 15,
            presetKey: 'classic'
        }
    },
    expandedTemplateFolders: { 'tpl-1': true },
    expandedRecurringFolders: { daily: true, weekday: true, weekend: true, custom: true },
    categories: JSON.parse(JSON.stringify(DEFAULT_CATEGORIES)),
    alarmEnabled: true,
    tapSoundEnabled: true,
    hapticEnabled: true,
    alarmTone: 'chime',
    triggeredAlarms: {},
    tasksByDate: {},
    laterTasks: [
        { id: 'lat-1', title: '経費精算レポート提出', icon: 'chart', durationMin: 30, category: 'work', alarm: true, memo: '今月分の領収書を添付', subtasks: [{ id: 's1', text: '領収書スキャン', done: true }, { id: 's2', text: '申請フォーム入力', done: false }] },
        { id: 'lat-2', title: '読書・インプット時間', icon: 'book', durationMin: 45, category: 'break', alarm: true, memo: 'デザイン思考の本', subtasks: [] },
        { id: 'lat-3', title: 'デスク周りの整理整頓', icon: 'home', durationMin: 20, category: 'routine', alarm: false, memo: '', subtasks: [] }
    ],
    recurringRules: [
        { id: 'rec-1', title: 'モーニングルーティン＆白湯', icon: 'sun', cardTint: 'champagne', startMin: 7 * 60 + 30, durationMin: 30, category: 'routine', pattern: 'daily', weekdays: [], active: true, alarm: true, exceptions: [] },
        { id: 'rec-2', title: 'ディープワーク（最重要タスク）', icon: 'monitor', cardTint: 'sapphire', startMin: 9 * 60, durationMin: 90, category: 'work', pattern: 'weekday', weekdays: [], active: true, alarm: true, exceptions: [] }
    ],
    customTemplates: [
        {
            id: 'tpl-1',
            name: '充実の午前集中セット',
            items: [
                { title: '1日のタスク整理・優先順位付け', icon: 'pen', startMin: 8 * 60 + 30, durationMin: 30, category: 'routine' },
                { title: 'コア業務・クリエイティブ作業', icon: 'briefcase', startMin: 9 * 60, durationMin: 120, category: 'work' },
                { title: 'コーヒーブレイク＆散歩', icon: 'coffee', startMin: 11 * 60, durationMin: 30, category: 'break' }
            ]
        }
    ]
};

function loadState() {
    try {
        let raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) {
            for (const legacyKey of LEGACY_STORAGE_KEYS) {
                raw = localStorage.getItem(legacyKey);
                if (raw) break;
            }
        }
        if (raw) {
            const parsed = JSON.parse(raw);
            state = { ...state, ...parsed, selectedTaskId: null };
            if (parsed.categories && Object.keys(parsed.categories).length > 0) {
                state.categories = parsed.categories;
            } else {
                state.categories = JSON.parse(JSON.stringify(DEFAULT_CATEGORIES));
            }
            state.timerConfig = {
                mode: (parsed.timerConfig && parsed.timerConfig.mode) || 'single',
                singleMin: (parsed.timerConfig && parsed.timerConfig.singleMin) || 25,
                pomodoro: {
                    workMin: 25,
                    shortBreakMin: 5,
                    sets: 4,
                    longBreakMin: 15,
                    presetKey: 'classic',
                    ...(parsed.timerConfig && parsed.timerConfig.pomodoro ? parsed.timerConfig.pomodoro : {})
                }
            };
            state.expandedTemplateFolders = parsed.expandedTemplateFolders || {};
            state.expandedRecurringFolders = parsed.expandedRecurringFolders || { daily: true, weekday: true, weekend: true, custom: true };
            state.recurringRules = (state.recurringRules || []).map(r => ({
                cardTint: 'champagne',
                icon: '',
                exceptions: [],
                ...r
            }));
        }
    } catch (e) {
        console.warn('State load fallback:', e);
    }
    ensureDayInitialized(state.activeDate);
}

function saveState() {
    try {
        const toSave = { ...state, selectedTaskId: null };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
    } catch (e) {
        console.warn('State save error:', e);
    }
}

function getFirstCategoryKey() {
    const keys = Object.keys(state.categories);
    return keys.length > 0 ? keys[0] : 'work';
}

function ensureDayInitialized(dateStr) {
    if (!state.tasksByDate[dateStr]) {
        state.tasksByDate[dateStr] = [];
        if (dateStr === getTodayStr() && Object.keys(state.tasksByDate).length === 1) {
            state.tasksByDate[dateStr].push(
                {
                    id: 'init-1',
                    title: 'プロジェクト企画書レビュー',
                    icon: 'briefcase',
                    startMin: 9 * 60,
                    durationMin: 90,
                    category: 'work',
                    completed: false,
                    alarm: true,
                    memo: '第2四半期のロードマップ確認',
                    subtasks: [
                        { id: 'sub-a', text: '数値目標のチェック', done: true },
                        { id: 'sub-b', text: 'スケジュール案の修正', done: false }
                    ]
                },
                {
                    id: 'init-2',
                    title: 'チーム朝会ミーティング',
                    icon: 'users',
                    startMin: 9 * 60 + 30,
                    durationMin: 45,
                    category: 'important',
                    completed: false,
                    alarm: true,
                    memo: 'オンライン会議リンク',
                    subtasks: []
                },
                {
                    id: 'init-3',
                    title: 'ランチ＆リフレッシュ散歩',
                    icon: 'utensils',
                    startMin: 12 * 60 + 30,
                    durationMin: 60,
                    category: 'break',
                    completed: false,
                    alarm: true,
                    memo: '',
                    subtasks: []
                }
            );
        }
    }
    applyRecurringRulesToDate(dateStr);
}

function applyRecurringRulesToDate(dateStr) {
    const d = parseDateStr(dateStr);
    const dow = d.getDay();
    const list = state.tasksByDate[dateStr] || [];
    state.recurringRules.forEach(rule => {
        if (!rule.active) return;
        if (Array.isArray(rule.exceptions) && rule.exceptions.includes(dateStr)) return;

        let match = false;
        if (rule.pattern === 'daily') match = true;
        else if (rule.pattern === 'weekday') match = (dow >= 1 && dow <= 5);
        else if (rule.pattern === 'weekend') match = (dow === 0 || dow === 6);
        else if (rule.pattern === 'custom') match = Array.isArray(rule.weekdays) && rule.weekdays.includes(dow);

        const existingIdx = list.findIndex(t => t.recurringRuleId === rule.id);
        if (match) {
            if (existingIdx === -1) {
                list.push({
                    id: 'rec-inst-' + rule.id + '-' + dateStr,
                    recurringRuleId: rule.id,
                    isRecurringOccurrence: true,
                    cardTint: rule.cardTint || 'champagne',
                    icon: rule.icon || '',
                    title: rule.title,
                    startMin: rule.startMin,
                    durationMin: rule.durationMin,
                    category: state.categories[rule.category] ? rule.category : getFirstCategoryKey(),
                    completed: false,
                    alarm: rule.alarm !== false,
                    memo: '繰り返しタスク',
                    subtasks: []
                });
            } else {
                list[existingIdx].isRecurringOccurrence = true;
                list[existingIdx].cardTint = rule.cardTint || 'champagne';
                if (!list[existingIdx].icon && rule.icon) list[existingIdx].icon = rule.icon;
            }
        }
    });
    state.tasksByDate[dateStr] = list;
}

// =========================================================
// 2. 日本の国民の祝日・振替休日判定ユーティリティ
// =========================================================
function nthWeekdayOfMonth(year, month, weekday, n) {
    const firstDay = new Date(year, month - 1, 1).getDay();
    const diff = (weekday - firstDay + 7) % 7;
    return 1 + diff + (n - 1) * 7;
}

function getJapaneseHolidayName(dateObj) {
    const y = dateObj.getFullYear();
    const m = dateObj.getMonth() + 1;
    const d = dateObj.getDate();
    const dow = dateObj.getDay();

    const fixed = {
        '1-1': '元日',
        '2-11': '建国記念の日',
        '2-23': '天皇誕生日',
        '4-29': '昭和の日',
        '5-3': '憲法記念日',
        '5-4': 'みどりの日',
        '5-5': 'こどもの日',
        '8-11': '山の日',
        '11-3': '文化の日',
        '11-23': '勤労感謝の日'
    };
    if (fixed[`${m}-${d}`]) return fixed[`${m}-${d}`];

    if (m === 1 && d === nthWeekdayOfMonth(y, 1, 1, 2)) return '成人の日';
    if (m === 7 && d === nthWeekdayOfMonth(y, 7, 1, 3)) return '海の日';
    if (m === 9 && d === nthWeekdayOfMonth(y, 9, 1, 3)) return '敬老の日';
    if (m === 10 && d === nthWeekdayOfMonth(y, 10, 1, 2)) return 'スポーツの日';

    const vernal = Math.floor(20.8431 + 0.242194 * (y - 1980) - Math.floor((y - 1980) / 4));
    const autumnal = Math.floor(23.2488 + 0.242194 * (y - 1980) - Math.floor((y - 1980) / 4));
    if (m === 3 && d === vernal) return '春分の日';
    if (m === 9 && d === autumnal) return '秋分の日';

    if (dow === 1) {
        const yesterday = new Date(y, m - 1, d - 1);
        if (getJapaneseHolidayName(yesterday)) return '振替休日';
    }
    if (m === 5 && d === 6) {
        if ([3, 4, 5].some(day => new Date(y, 4, day).getDay() === 0)) return '振替休日';
    }
    return null;
}

function isRedDay(dateObj) {
    const dow = dateObj.getDay();
    return dow === 0 || dow === 6 || Boolean(getJapaneseHolidayName(dateObj));
}

// =========================================================
// 3. 日付・時刻・テキストユーティリティ
// =========================================================
function parseDateStr(str) {
    const [y, m, d] = str.split('-').map(Number);
    return new Date(y, m - 1, d);
}

function formatDateStr(d) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function formatMinutesToHHMM(mins, padHour = true) {
    const clamped = Math.max(0, Math.min(24 * 60, Math.round(mins)));
    const h = Math.floor(clamped / 60);
    const m = clamped % 60;
    const hStr = padHour ? String(h).padStart(2, '0') : String(h);
    return `${hStr}:${String(m).padStart(2, '0')}`;
}

function formatMinutesCompact(mins) {
    return formatMinutesToHHMM(mins, false);
}

function parseHHMMToMinutes(str) {
    if (!str) return 0;
    const [h, m] = str.split(':').map(Number);
    return (h || 0) * 60 + (m || 0);
}

function escapeHTML(str) {
    return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function showToast(msg, type = 'info') {
    const container = document.getElementById('toast-container');
    const el = document.createElement('div');
    const bg = type === 'error'
        ? 'bg-[#DC2626] text-white'
        : 'bg-[#0D1B2A] text-white border border-[#C5A059]';
    el.className = `${bg} px-4 py-2.5 rounded-xl text-xs font-bold tracking-wide shadow-lg pointer-events-auto transition-all duration-300 flex items-center gap-2`;
    el.innerHTML = `<span class="w-2 h-2 rotate-45 bg-[#E8C872] shrink-0"></span><span>${escapeHTML(msg)}</span>`;
    container.appendChild(el);
    setTimeout(() => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(-8px)';
        setTimeout(() => el.remove(), 300);
    }, 2500);
}

// =========================================================
// 4. Web Audio API アラーム音生成・通知エンジン（タップ音・振動とは完全分離）
// =========================================================
let audioCtx = null;
function getAudioContext() {
    if (!audioCtx) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
}

function playAlarmSound(phase = 'start') {
    try {
        const ctx = getAudioContext();
        if (!ctx) return;
        const now = ctx.currentTime;
        const tone = state.alarmTone || 'chime';

        const notes = phase === 'start'
            ? (tone === 'bell' ? [523.25, 659.25] : tone === 'soft' ? [440, 554.37] : [587.33, 880])
            : (tone === 'bell' ? [659.25, 523.25, 392.0] : tone === 'soft' ? [554.37, 440] : [880, 659.25, 587.33]);

        notes.forEach((freq, idx) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = tone === 'bell' ? 'triangle' : 'sine';
            osc.frequency.setValueAtTime(freq, now + idx * 0.18);

            gain.gain.setValueAtTime(0.001, now + idx * 0.18);
            gain.gain.exponentialRampToValueAtTime(0.18, now + idx * 0.18 + 0.03);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.18 + 0.55);

            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now + idx * 0.18);
            osc.stop(now + idx * 0.18 + 0.6);
        });
    } catch (e) {
        console.warn('Audio play blocked:', e);
    }
}

function checkScheduledAlarms(nowDate) {
    if (!state.alarmEnabled) return;
    const today = getTodayStr();
    const tasks = state.tasksByDate[today] || [];
    const currentMin = nowDate.getHours() * 60 + nowDate.getMinutes();
    const sec = nowDate.getSeconds();
    if (sec > 2) return;

    tasks.forEach(t => {
        if (t.alarm === false || t.completed) return;
        const startKey = `${today}_${t.id}_start_${t.startMin}`;
        const endMin = t.startMin + t.durationMin;
        const endKey = `${today}_${t.id}_end_${endMin}`;

        if (currentMin === t.startMin && !state.triggeredAlarms[startKey]) {
            state.triggeredAlarms[startKey] = true;
            playAlarmSound('start');
            showToast(`開始時刻: ${t.title}`);
        }
        if (currentMin === endMin && !state.triggeredAlarms[endKey]) {
            state.triggeredAlarms[endKey] = true;
            playAlarmSound('end');
            showToast(`終了時刻: ${t.title}`);
        }
    });
}

// =========================================================
// 5. 高コントラスト・アナログ時計文字盤の初期化＆60fps針更新
// =========================================================
function initAnalogClockTicks() {
    const group = document.getElementById('clock-ticks-group');
    if (!group) return;
    let svgParts = '';
    const majorHours = [12, 3, 6, 9];

    for (let i = 0; i < 60; i++) {
        const angle = i * 6;
        const isHour = i % 5 === 0;
        const hourNum = i === 0 ? 12 : i / 5;

        svgParts += `<line x1="100" y1="17.5" x2="100" y2="${isHour ? 24 : 22.5}" stroke="${isHour ? '#FFF3C4' : '#E8C872'}" stroke-width="${isHour ? 1.9 : 0.95}" stroke-opacity="${isHour ? 1 : 0.85}" transform="rotate(${angle} 100 100)"/>`;

        if (isHour) {
            svgParts += `<circle cx="100" cy="13.8" r="1.75" fill="#FFF8E7" transform="rotate(${angle} 100 100)"/>`;
            if (!majorHours.includes(hourNum)) {
                svgParts += `<rect x="98.5" y="27.5" width="3" height="10" rx="0.7" fill="#F3D98B" transform="rotate(${angle} 100 100)"/>`;
            }
        }
    }
    group.innerHTML = svgParts;
}

let lastUiMinute = -1;
function animateClockFrame() {
    const now = new Date();
    const h = now.getHours();
    const m = now.getMinutes();
    const s = now.getSeconds();
    const ms = now.getMilliseconds();

    const secAngle = (s + ms / 1000) * 6;
    const minAngle = (m + s / 60) * 6;
    const hourAngle = ((h % 12) + m / 60) * 30;

    const hHand = document.getElementById('clock-hour-hand');
    const mHand = document.getElementById('clock-minute-hand');
    const sHand = document.getElementById('clock-second-hand');
    if (hHand) hHand.style.transform = `rotate(${hourAngle}deg)`;
    if (mHand) mHand.style.transform = `rotate(${minAngle}deg)`;
    if (sHand) sHand.style.transform = `rotate(${secAngle}deg)`;

    const secEl = document.getElementById('home-digital-sec');
    if (secEl) secEl.textContent = `:${String(s).padStart(2, '0')}`;

    if (m !== lastUiMinute) {
        lastUiMinute = m;
        updateClockAndHomeStatus(now);
    }
    checkScheduledAlarms(now);
    requestAnimationFrame(animateClockFrame);
}

function updateClockAndHomeStatus(now = new Date()) {
    const h = now.getHours();
    const m = now.getMinutes();
    const weekdays = ['日', '月', '火', '水', '木', '金', '土'];
    const wdStr = weekdays[now.getDay()];
    const holiday = getJapaneseHolidayName(now);
    const red = isRedDay(now);

    const dialWd = document.getElementById('clock-dial-weekday');
    const dialDay = document.getElementById('clock-dial-day');
    if (dialWd) {
        dialWd.textContent = wdStr;
        dialWd.setAttribute('fill', red ? '#DC2626' : '#0D1B2A');
    }
    if (dialDay) {
        dialDay.textContent = String(now.getDate());
        dialDay.setAttribute('fill', red ? '#DC2626' : '#0D1B2A');
    }

    const dateEl = document.getElementById('home-date-text');
    if (dateEl) {
        dateEl.textContent = `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日 (${wdStr})`;
        dateEl.className = red ? 'text-xs font-extrabold tracking-wide text-[#DC2626]' : 'text-xs font-extrabold tracking-wide text-[#0D1B2A]';
    }
    const holBadge = document.getElementById('home-holiday-badge');
    if (holBadge) {
        if (holiday) {
            holBadge.textContent = holiday;
            holBadge.classList.remove('hidden');
        } else {
            holBadge.classList.add('hidden');
        }
    }

    const hmEl = document.getElementById('home-digital-hm');
    if (hmEl) hmEl.textContent = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;

    updateTimelineNowLine(now);
}

// =========================================================
// 6. フォーカス＆ポモドーロハイブリッドタイマー
// =========================================================
const POMODORO_PRESETS = {
    classic: { workMin: 25, shortBreakMin: 5, sets: 4, longBreakMin: 15 },
    deep: { workMin: 50, shortBreakMin: 10, sets: 2, longBreakMin: 20 },
    sprint: { workMin: 15, shortBreakMin: 3, sets: 4, longBreakMin: 10 }
};

let timerRuntime = {
    remainSec: 25 * 60,
    intervalId: null,
    phase: 'work',
    currentSet: 1
};

function stopTimerInterval() {
    if (timerRuntime.intervalId) {
        clearInterval(timerRuntime.intervalId);
        timerRuntime.intervalId = null;
    }
    const btn = document.getElementById('btn-focus-toggle');
    if (btn) btn.textContent = '開始';
}

function setTimerMode(mode) {
    stopTimerInterval();
    state.timerConfig.mode = mode;
    if (mode === 'single') {
        timerRuntime.remainSec = (state.timerConfig.singleMin || 25) * 60;
    } else {
        timerRuntime.phase = 'work';
        timerRuntime.currentSet = 1;
        timerRuntime.remainSec = (state.timerConfig.pomodoro.workMin || 25) * 60;
    }
    saveState();
    renderFocusPomodoroUI();
}

function setSingleFocusMinutes(mins) {
    stopTimerInterval();
    const clamped = Math.max(1, Math.min(300, parseInt(mins, 10) || 25));
    state.timerConfig.mode = 'single';
    state.timerConfig.singleMin = clamped;
    timerRuntime.remainSec = clamped * 60;
    saveState();
    renderFocusPomodoroUI();
}

function applyPomodoroPreset(presetKey) {
    const preset = POMODORO_PRESETS[presetKey];
    if (!preset) return;
    stopTimerInterval();
    state.timerConfig.mode = 'pomodoro';
    state.timerConfig.pomodoro = {
        ...preset,
        presetKey
    };
    timerRuntime.phase = 'work';
    timerRuntime.currentSet = 1;
    timerRuntime.remainSec = preset.workMin * 60;
    saveState();
    renderFocusPomodoroUI();
}

function togglePomodoroCustomDrawer() {
    const drawer = document.getElementById('pomo-custom-drawer');
    if (!drawer) return;
    drawer.classList.toggle('hidden');
}

function updatePomodoroCustomField(field, rawVal) {
    const num = parseInt(rawVal, 10);
    if (isNaN(num)) return;
    const limits = {
        workMin: [1, 180],
        shortBreakMin: [1, 60],
        sets: [1, 12],
        longBreakMin: [1, 120]
    };
    const [minV, maxV] = limits[field] || [1, 120];
    const clamped = Math.max(minV, Math.min(maxV, num));

    stopTimerInterval();
    state.timerConfig.pomodoro[field] = clamped;
    state.timerConfig.pomodoro.presetKey = 'custom';
    timerRuntime.phase = 'work';
    timerRuntime.currentSet = 1;
    timerRuntime.remainSec = state.timerConfig.pomodoro.workMin * 60;
    saveState();
    renderFocusPomodoroUI();
}

function advancePomodoroPhase(manualSkip = false) {
    const cfg = state.timerConfig.pomodoro;
    if (timerRuntime.phase === 'work') {
        if (timerRuntime.currentSet < cfg.sets) {
            timerRuntime.phase = 'shortBreak';
            timerRuntime.remainSec = cfg.shortBreakMin * 60;
            if (!manualSkip) {
                if (state.alarmEnabled) playAlarmSound('end');
                showToast(`セット ${timerRuntime.currentSet}/${cfg.sets} 完了！小休憩（${cfg.shortBreakMin}分）に入ります`);
            }
        } else {
            timerRuntime.phase = 'longBreak';
            timerRuntime.remainSec = cfg.longBreakMin * 60;
            if (!manualSkip) {
                if (state.alarmEnabled) playAlarmSound('end');
                showToast(`全${cfg.sets}セット完了！セット後休憩（${cfg.longBreakMin}分）に入ります`);
            }
        }
    } else if (timerRuntime.phase === 'shortBreak') {
        timerRuntime.currentSet += 1;
        timerRuntime.phase = 'work';
        timerRuntime.remainSec = cfg.workMin * 60;
        if (!manualSkip) {
            if (state.alarmEnabled) playAlarmSound('start');
            showToast(`休憩終了！セット ${timerRuntime.currentSet}/${cfg.sets} の集中を開始します`);
        }
    } else {
        timerRuntime.phase = 'work';
        timerRuntime.currentSet = 1;
        timerRuntime.remainSec = cfg.workMin * 60;
        if (!manualSkip) {
            stopTimerInterval();
            if (state.alarmEnabled) playAlarmSound('end');
            showToast('ポモドーロ1サイクルがすべて完了しました！');
        }
    }
    renderFocusPomodoroUI();
}

function skipPomodoroPhase() {
    triggerHapticFeedback('medium');
    advancePomodoroPhase(true);
    showToast('次のフェーズへ切り替えました');
}

function renderFocusPomodoroUI() {
    const isPomo = state.timerConfig.mode === 'pomodoro';
    const btnSingle = document.getElementById('btn-timer-mode-single');
    const btnPomo = document.getElementById('btn-timer-mode-pomodoro');
    const panelSingle = document.getElementById('timer-panel-single');
    const panelPomo = document.getElementById('timer-panel-pomodoro');

    if (btnSingle && btnPomo && panelSingle && panelPomo) {
        if (isPomo) {
            btnPomo.className = 'px-2 py-1 rounded-md bg-[#0D1B2A] text-white whitespace-nowrap';
            btnSingle.className = 'px-2 py-1 rounded-md text-[#415A77] whitespace-nowrap';
            panelSingle.classList.add('hidden');
            panelPomo.classList.remove('hidden');
        } else {
            btnSingle.className = 'px-2 py-1 rounded-md bg-[#0D1B2A] text-white whitespace-nowrap';
            btnPomo.className = 'px-2 py-1 rounded-md text-[#415A77] whitespace-nowrap';
            panelPomo.classList.add('hidden');
            panelSingle.classList.remove('hidden');
        }
    }

    const singleMin = state.timerConfig.singleMin || 25;
    const singleLbl = document.getElementById('single-custom-min-label');
    if (singleLbl) singleLbl.textContent = `${singleMin}分`;
    document.querySelectorAll('.single-focus-chip').forEach(btn => {
        const m = Number(btn.getAttribute('data-single-min'));
        btn.className = m === singleMin
            ? 'single-focus-chip px-2.5 py-1.5 rounded-lg text-[11px] font-bold border border-[#0D1B2A] bg-[#0D1B2A] text-white whitespace-nowrap'
            : 'single-focus-chip px-2.5 py-1.5 rounded-lg text-[11px] font-bold border border-[#E2E6ED] bg-[#F8F9FB] text-[#0D1B2A] whitespace-nowrap';
    });

    const pCfg = state.timerConfig.pomodoro;
    ['classic', 'deep', 'sprint'].forEach(key => {
        const chip = document.getElementById(`pomo-preset-${key}`);
        if (!chip) return;
        const active = pCfg.presetKey === key;
        chip.className = active
            ? 'pomo-preset-chip py-1.5 px-1 rounded-lg text-[11px] font-bold border border-[#0D1B2A] bg-[#0D1B2A] text-white text-center whitespace-nowrap truncate'
            : 'pomo-preset-chip py-1.5 px-1 rounded-lg text-[11px] font-bold border border-[#E2E6ED] bg-[#F8F9FB] text-[#0D1B2A] text-center whitespace-nowrap truncate';
    });

    const wLbl = document.getElementById('pomo-val-work');
    const sLbl = document.getElementById('pomo-val-short');
    const setsLbl = document.getElementById('pomo-val-sets');
    const lLbl = document.getElementById('pomo-val-long');
    if (wLbl) wLbl.textContent = `${pCfg.workMin}分`;
    if (sLbl) sLbl.textContent = `${pCfg.shortBreakMin}分`;
    if (setsLbl) setsLbl.textContent = `${pCfg.sets}回`;
    if (lLbl) lLbl.textContent = `${pCfg.longBreakMin}分`;

    const phaseBadge = document.getElementById('pomo-phase-badge');
    const setText = document.getElementById('pomo-set-text');
    const setDots = document.getElementById('pomo-set-dots');
    if (phaseBadge && setText && setDots) {
        if (timerRuntime.phase === 'work') {
            phaseBadge.textContent = '集中タイム';
            phaseBadge.className = 'px-2 py-0.5 rounded-md bg-[#0D1B2A] text-[#E8C872] text-[10px] font-extrabold tracking-wide whitespace-nowrap';
        } else if (timerRuntime.phase === 'shortBreak') {
            phaseBadge.textContent = '小休憩';
            phaseBadge.className = 'px-2 py-0.5 rounded-md bg-[#047857] text-white text-[10px] font-extrabold tracking-wide whitespace-nowrap';
        } else {
            phaseBadge.textContent = 'セット後休憩';
            phaseBadge.className = 'px-2 py-0.5 rounded-md bg-[#C5A059] text-[#0D1B2A] text-[10px] font-extrabold tracking-wide whitespace-nowrap';
        }
        setText.textContent = `セット ${timerRuntime.currentSet} / ${pCfg.sets}`;

        let dotsHtml = '';
        for (let i = 1; i <= pCfg.sets; i++) {
            const done = i < timerRuntime.currentSet || (i === timerRuntime.currentSet && timerRuntime.phase !== 'work');
            const current = i === timerRuntime.currentSet && timerRuntime.phase === 'work';
            const cls = done
                ? 'bg-[#C5A059] border-[#C5A059]'
                : (current ? 'bg-[#0D1B2A] border-[#0D1B2A]' : 'bg-white border-[#CBD5E1]');
            dotsHtml += `<span class="w-2 h-2 rotate-45 border ${cls}"></span>`;
        }
        setDots.innerHTML = dotsHtml;
    }

    renderFocusTimerDisplay();
}

function renderFocusTimerDisplay() {
    const m = Math.floor(timerRuntime.remainSec / 60);
    const s = timerRuntime.remainSec % 60;
    const el = document.getElementById('focus-timer-display');
    if (el) el.textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;

    const subEl = document.getElementById('focus-timer-subcaption');
    if (subEl) {
        if (state.timerConfig.mode === 'pomodoro') {
            const p = state.timerConfig.pomodoro;
            subEl.textContent = `集中${p.workMin}分 / 休憩${p.shortBreakMin}分 ×${p.sets}（長${p.longBreakMin}分）`;
        } else {
            subEl.textContent = `単発フォーカス（${state.timerConfig.singleMin || 25}分）`;
        }
    }
}

function onFocusTaskSelectChange() {
    const sel = document.getElementById('focus-task-select');
    state.focusLinkedTaskId = sel ? sel.value : '';
    saveState();
}

function toggleFocusTimer() {
    const btn = document.getElementById('btn-focus-toggle');
    if (timerRuntime.intervalId) {
        triggerHapticFeedback('light');
        clearInterval(timerRuntime.intervalId);
        timerRuntime.intervalId = null;
        btn.textContent = '再開';
    } else {
        if (state.alarmEnabled) getAudioContext();
        triggerHapticFeedback('medium');
        btn.textContent = '一時停止';
        timerRuntime.intervalId = setInterval(() => {
            if (timerRuntime.remainSec > 0) {
                timerRuntime.remainSec--;
                renderFocusTimerDisplay();
            } else if (state.timerConfig.mode === 'pomodoro') {
                advancePomodoroPhase(false);
            } else {
                stopTimerInterval();
                if (state.alarmEnabled) playAlarmSound('end');
                showToast('フォーカスセッションが完了しました');
            }
        }, 1000);
    }
}

function resetFocusTimer() {
    stopTimerInterval();
    if (state.timerConfig.mode === 'pomodoro') {
        timerRuntime.phase = 'work';
        timerRuntime.currentSet = 1;
        timerRuntime.remainSec = (state.timerConfig.pomodoro.workMin || 25) * 60;
    } else {
        timerRuntime.remainSec = (state.timerConfig.singleMin || 25) * 60;
    }
    renderFocusPomodoroUI();
}

// =========================================================
// 7. タブ切替＆画面制御
// =========================================================
function switchTab(tabName) {
    state.activeTab = tabName;
    state.selectedTaskId = null;
    document.querySelectorAll('.tab-view').forEach(sec => sec.classList.add('hidden'));
    const activeSec = document.getElementById(`view-${tabName}`);
    if (activeSec) activeSec.classList.remove('hidden');

    ['home', 'timeline', 'record', 'settings'].forEach(t => {
        const btn = document.getElementById(`nav-tab-${t}`);
        if (!btn) return;
        const bar = btn.querySelector('.nav-active-bar');
        if (t === tabName) {
            btn.className = 'relative flex flex-col items-center justify-center gap-0.5 text-[#0D1B2A] font-bold';
            if (bar) bar.classList.remove('hidden');
        } else {
            btn.className = 'relative flex flex-col items-center justify-center gap-0.5 text-[#415A77] font-medium';
            if (bar) bar.classList.add('hidden');
        }
    });

    if (tabName === 'settings') navigateSettingsBack();
    if (tabName === 'home') renderHomeSummary();
    if (tabName === 'timeline') renderTimelineAll();
    if (tabName === 'record') renderRecordAnalytics();
    saveState();
}

function renderHomeSummary() {
    const today = getTodayStr();
    ensureDayInitialized(today);
    const tasks = state.tasksByDate[today] || [];
    const total = tasks.length;
    const done = tasks.filter(t => t.completed).length;
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;

    document.getElementById('home-progress-text').textContent = `${pct}% (${done}/${total})`;
    document.getElementById('home-progress-bar').style.width = `${pct}%`;

    const now = new Date();
    const nowMin = now.getHours() * 60 + now.getMinutes();
    const sorted = [...tasks].sort((a, b) => a.startMin - b.startMin);

    const currentTask = sorted.find(t => !t.completed && nowMin >= t.startMin && nowMin < t.startMin + t.durationMin);
    const nextTask = sorted.find(t => !t.completed && t.startMin > nowMin);

    document.getElementById('home-now-title').textContent = currentTask ? currentTask.title : '現在進行中の予定はありません';
    document.getElementById('home-now-time').textContent = currentTask ? `${formatMinutesToHHMM(currentTask.startMin)}〜` : '--:--';

    const focusSel = document.getElementById('focus-task-select');
    if (focusSel) {
        const incomplete = sorted.filter(t => !t.completed);
        focusSel.innerHTML = `<option value="">フリー集中セッション</option>` + incomplete.map(t =>
            `<option value="${t.id}">${formatMinutesToHHMM(t.startMin)} ${escapeHTML(t.title)}</option>`
        ).join('');
        if (state.focusLinkedTaskId && incomplete.some(t => t.id === state.focusLinkedTaskId)) {
            focusSel.value = state.focusLinkedTaskId;
        } else if (currentTask) {
            focusSel.value = currentTask.id;
        }
    }

    document.getElementById('home-next-title').textContent = nextTask ? nextTask.title : '以降の予定はありません';
    document.getElementById('home-next-time').textContent = nextTask ? `${formatMinutesToHHMM(nextTask.startMin)}〜` : '--:--';
}

// =========================================================
// 8. タイムライン＆週間ストリップ＆月カレンダー描画
// =========================================================
function shiftActiveDate(delta) {
    state.selectedTaskId = null;
    const d = parseDateStr(state.activeDate);
    if (state.timelineViewMode === 'month') {
        d.setMonth(d.getMonth() + delta);
    } else {
        d.setDate(d.getDate() + delta);
    }
    state.activeDate = formatDateStr(d);
    ensureDayInitialized(state.activeDate);
    renderTimelineAll();
    saveState();
}

function goToToday() {
    state.selectedTaskId = null;
    state.activeDate = getTodayStr();
    ensureDayInitialized(state.activeDate);
    renderTimelineAll();
    saveState();
}

function selectTimelineDate(dateStr) {
    state.selectedTaskId = null;
    state.activeDate = dateStr;
    ensureDayInitialized(dateStr);
    renderTimelineAll();
    saveState();
}

function toggleTimelineViewMode() {
    state.selectedTaskId = null;
    state.timelineViewMode = state.timelineViewMode === 'week' ? 'month' : 'week';
    renderTimelineAll();
    saveState();
}

function setTimelineRangeMode(mode) {
    state.timelineRangeMode = mode;
    renderTimelineAll();
    saveState();
}

function setCategoryFilter(catKey) {
    state.categoryFilter = catKey;
    renderTimelineAll();
}

function deselectTimelineCard(e) {
    if (e && e.target && e.target.closest('.timeline-task-card')) return;
    if (state.selectedTaskId) {
        state.selectedTaskId = null;
        renderTimelineCanvas();
    }
}

function renderTimelineAll() {
    const d = parseDateStr(state.activeDate);
    const weekdays = ['日', '月', '火', '水', '木', '金', '土'];
    const holiday = getJapaneseHolidayName(d);
    const red = isRedDay(d);

    const dayEl = document.getElementById('tl-header-day');
    const myEl = document.getElementById('tl-header-month-year');
    const wdEl = document.getElementById('tl-header-weekday');
    const holEl = document.getElementById('tl-header-holiday');

    dayEl.textContent = String(d.getDate());
    dayEl.className = `text-3xl font-extrabold tracking-tight leading-none ${red ? 'text-[#DC2626]' : 'text-[#0D1B2A]'}`;
    myEl.textContent = `${d.getMonth() + 1}月 ${d.getFullYear()}`;
    wdEl.textContent = `(${weekdays[d.getDay()]})`;
    wdEl.className = `text-xs font-bold ${red ? 'text-[#DC2626]' : 'text-[#415A77]'}`;

    if (holiday) {
        holEl.textContent = holiday;
        holEl.classList.remove('hidden');
    } else {
        holEl.classList.add('hidden');
    }

    document.getElementById('btn-range-day').className = state.timelineRangeMode === 'day'
        ? 'px-2.5 py-1 rounded-md bg-[#0D1B2A] text-white whitespace-nowrap'
        : 'px-2.5 py-1 rounded-md text-[#415A77] whitespace-nowrap';
    document.getElementById('btn-range-full').className = state.timelineRangeMode === 'full'
        ? 'px-2.5 py-1 rounded-md bg-[#0D1B2A] text-white whitespace-nowrap'
        : 'px-2.5 py-1 rounded-md text-[#415A77] whitespace-nowrap';

    const isMonth = state.timelineViewMode === 'month';
    const scrollBox = document.getElementById('timeline-scroll-container');
    const monthBox = document.getElementById('timeline-month-view');
    const weekStrip = document.getElementById('timeline-week-strip');
    const subToolbar = document.getElementById('timeline-sub-toolbar');
    const laterDock = document.getElementById('later-dock');
    const fabBtn = document.getElementById('timeline-fab-add');
    const toggleBtn = document.getElementById('btn-toggle-month-view');

    if (isMonth) {
        scrollBox.classList.add('hidden');
        weekStrip.classList.add('hidden');
        subToolbar.classList.add('hidden');
        laterDock.classList.add('hidden');
        fabBtn.classList.add('hidden');
        monthBox.classList.remove('hidden');
        toggleBtn.className = 'w-9 h-9 rounded-xl bg-[#0D1B2A] text-[#E8C872] border border-[#C5A059] flex items-center justify-center active:opacity-85';
        renderMonthCalendarView();
    } else {
        monthBox.classList.add('hidden');
        scrollBox.classList.remove('hidden');
        weekStrip.classList.remove('hidden');
        subToolbar.classList.remove('hidden');
        laterDock.classList.remove('hidden');
        fabBtn.classList.remove('hidden');
        toggleBtn.className = 'w-9 h-9 rounded-xl bg-[#F8F9FB] border border-[#E2E6ED] text-[#0D1B2A] flex items-center justify-center active:opacity-75';
        renderWeekStrip();
        renderCategoryFilterPills();
        renderLaterDock();
        renderTimelineCanvas();
    }
}

function renderWeekStrip() {
    const container = document.getElementById('timeline-week-strip');
    const current = parseDateStr(state.activeDate);
    const dayOfWeek = current.getDay();
    const diffToMon = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const monday = new Date(current.getFullYear(), current.getMonth(), current.getDate() + diffToMon);
    const wdLabels = ['月', '火', '水', '木', '金', '土', '日'];

    let html = '';
    for (let i = 0; i < 7; i++) {
        const cellDate = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
        const cellStr = formatDateStr(cellDate);
        const isSelected = cellStr === state.activeDate;
        const red = isRedDay(cellDate);

        const labelColor = red ? 'text-[#DC2626]' : 'text-[#415A77]';
        const numClass = isSelected
            ? 'bg-[#0D1B2A] text-white border border-[#C5A059]'
            : (red ? 'text-[#DC2626] hover:bg-rose-50' : 'text-[#0D1B2A] hover:bg-[#F8F9FB]');

        html += `
            <button type="button" onclick="selectTimelineDate('${cellStr}')" class="flex flex-col items-center py-1 rounded-xl transition-colors">
                <span class="text-[10px] font-bold ${labelColor} mb-1">${wdLabels[i]}</span>
                <span class="w-8 h-8 rounded-full flex items-center justify-center text-xs font-extrabold ${numClass}">${cellDate.getDate()}</span>
            </button>
        `;
    }
    container.innerHTML = html;
}

function renderCategoryFilterPills() {
    const el = document.getElementById('timeline-category-filters');
    const items = [{ key: 'all', label: 'すべて', color: null }];
    Object.keys(state.categories).forEach(k => {
        items.push({ key: k, label: state.categories[k].label, color: state.categories[k].barColor });
    });
    el.innerHTML = items.map(it => {
        const active = state.categoryFilter === it.key;
        const dotHtml = it.color ? `<span class="w-2 h-2 rounded-full shrink-0" style="background-color:${it.color}"></span>` : '';
        return `<button type="button" onclick="setCategoryFilter('${it.key}')" class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors whitespace-nowrap ${active ? 'bg-[#0D1B2A] text-white border-[#C5A059]/70' : 'bg-[#F8F9FB] text-[#415A77] border-[#E2E6ED] hover:border-[#0D1B2A]'}">${dotHtml}<span>${escapeHTML(it.label)}</span></button>`;
    }).join('');
}

// =========================================================
// 9. 月カレンダービュー描画
// =========================================================
function renderMonthCalendarView() {
    const active = parseDateStr(state.activeDate);
    const year = active.getFullYear();
    const month = active.getMonth();
    const firstOfMonth = new Date(year, month, 1);
    const startOffset = (firstOfMonth.getDay() + 6) % 7;
    const gridStart = new Date(year, month, 1 - startOffset);

    const gridEl = document.getElementById('month-calendar-grid');
    let cellsHtml = '';

    for (let i = 0; i < 35; i++) {
        const cellDate = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i);
        const cellStr = formatDateStr(cellDate);
        const isCurrentMonth = cellDate.getMonth() === month;
        const isSelected = cellStr === state.activeDate;
        const red = isRedDay(cellDate);

        ensureDayInitialized(cellStr);
        const dayTasks = [...(state.tasksByDate[cellStr] || [])].sort((a, b) => a.startMin - b.startMin);

        const numColor = !isCurrentMonth
            ? (red ? 'text-rose-300' : 'text-slate-300')
            : (red ? 'text-[#DC2626]' : 'text-[#0D1B2A]');

        const previewItems = dayTasks.slice(0, 3).map(t => {
            const cat = state.categories[t.category] || Object.values(state.categories)[0] || { barColor: '#1D4ED8' };
            return `
                <div class="flex items-center gap-0.5 text-[9px] leading-tight truncate font-semibold text-[#0D1B2A]">
                    <span class="w-[2.5px] h-2.5 shrink-0" style="background-color:${cat.barColor}"></span>
                    <span class="truncate">${escapeHTML(t.title)}</span>
                </div>
            `;
        }).join('');

        const moreHtml = dayTasks.length > 3 ? `<div class="text-[8px] font-bold text-[#415A77] leading-none">+${dayTasks.length - 3}</div>` : '';

        cellsHtml += `
            <div onclick="selectTimelineDate('${cellStr}')" class="border-r border-b border-[#E2E6ED] p-1 flex flex-col gap-0.5 cursor-pointer overflow-hidden ${isSelected ? 'bg-[#F7F1E3]/65 ring-1 ring-inset ring-[#C5A059]' : 'bg-white hover:bg-[#F8F9FB]'}">
                <div class="text-center text-[11px] font-extrabold ${numColor}">${cellDate.getDate()}</div>
                <div class="space-y-0.5 overflow-hidden">${previewItems}${moreHtml}</div>
            </div>
        `;
    }
    gridEl.innerHTML = cellsHtml;

    const weekdays = ['日', '月', '火', '水', '木', '金', '土'];
    const hol = getJapaneseHolidayName(active);
    document.getElementById('month-selected-date-label').textContent =
        `${year}年${month + 1}月${active.getDate()}日 (${weekdays[active.getDay()]})${hol ? '・' + hol : ''}`;

    const listEl = document.getElementById('month-selected-events-list');
    const selectedTasks = [...(state.tasksByDate[state.activeDate] || [])].sort((a, b) => a.startMin - b.startMin);
    if (selectedTasks.length === 0) {
        listEl.innerHTML = `<p class="text-xs text-[#415A77] text-center py-6">この日の予定はありません</p>`;
    } else {
        listEl.innerHTML = selectedTasks.map(t => {
            const cat = state.categories[t.category] || Object.values(state.categories)[0] || { barColor: '#1D4ED8', label: '' };
            return `
                <div onclick="openEditTaskModal('${t.id}')" class="deco-surface rounded-xl px-3 py-2 flex items-center gap-3 cursor-pointer hover:border-[#C5A059]">
                    <div class="text-[11px] font-mono font-bold text-[#415A77] w-11 shrink-0 leading-tight">
                        <div class="text-[#0D1B2A]">${formatMinutesToHHMM(t.startMin)}</div>
                        <div>${formatMinutesToHHMM(t.startMin + t.durationMin)}</div>
                    </div>
                    <span class="w-[3px] h-7 shrink-0" style="background-color:${cat.barColor}"></span>
                    <div class="min-w-0 flex-1">
                        <p class="text-xs font-bold text-[#0D1B2A] truncate">${escapeHTML(t.title)}</p>
                        <p class="text-[10px] text-[#415A77] truncate">${escapeHTML(t.memo || cat.label)}</p>
                    </div>
                </div>
            `;
        }).join('');
    }
}

// =========================================================
// 10. ビジュアルタイムライン本体
// =========================================================
function getRangeBounds() {
    const startHour = state.timelineRangeMode === 'full' ? 0 : 6;
    const endHour = 24;
    return { startMin: startHour * 60, endMin: endHour * 60, startHour, endHour };
}

function computeOverlapLayout(tasks) {
    const sorted = [...tasks].sort((a, b) => a.startMin - b.startMin || b.durationMin - a.durationMin);
    const clusters = [];
    let currentCluster = [];
    let clusterEnd = -1;

    sorted.forEach(task => {
        const tEnd = task.startMin + task.durationMin;
        if (currentCluster.length === 0 || task.startMin < clusterEnd) {
            currentCluster.push(task);
            clusterEnd = Math.max(clusterEnd, tEnd);
        } else {
            clusters.push(currentCluster);
            currentCluster = [task];
            clusterEnd = tEnd;
        }
    });
    if (currentCluster.length > 0) clusters.push(currentCluster);

    const layoutMap = {};
    clusters.forEach(cluster => {
        const cols = [];
        cluster.forEach(task => {
            let placedCol = -1;
            for (let c = 0; c < cols.length; c++) {
                if (cols[c] <= task.startMin) {
                    placedCol = c;
                    cols[c] = task.startMin + task.durationMin;
                    break;
                }
            }
            if (placedCol === -1) {
                placedCol = cols.length;
                cols.push(task.startMin + task.durationMin);
            }
            layoutMap[task.id] = { colIndex: placedCol, totalCols: 1 };
        });
        const total = cols.length;
        cluster.forEach(task => {
            layoutMap[task.id].totalCols = total;
        });
    });
    return layoutMap;
}

function computeFreeTimeGaps(visibleTasks, rangeStart, rangeEnd) {
    const sorted = [...visibleTasks].sort((a, b) => a.startMin - b.startMin);
    const gaps = [];
    let cursor = rangeStart;

    sorted.forEach(t => {
        if (t.startMin - cursor >= 30) {
            gaps.push({ start: cursor, end: t.startMin });
        }
        cursor = Math.max(cursor, t.startMin + t.durationMin);
    });
    if (rangeEnd - cursor >= 30) {
        gaps.push({ start: cursor, end: rangeEnd });
    }
    return gaps;
}

function renderTimelineCanvas() {
    const { startMin, endMin, startHour, endHour } = getRangeBounds();
    const totalMinutes = endMin - startMin;
    const dockHeight = state.laterExpanded ? 150 : 56;
    const bottomSpacerPx = dockHeight + 60;
    const totalHeightPx = TOP_BUFFER_PX + totalMinutes * PX_PER_MIN + bottomSpacerPx;

    const canvas = document.getElementById('timeline-canvas');
    canvas.style.height = `${totalHeightPx}px`;

    const gridLayer = document.getElementById('timeline-grid-layer');
    let gridHtml = '';
    for (let h = startHour; h < endHour; h++) {
        const y = TOP_BUFFER_PX + (h * 60 - startMin) * PX_PER_MIN;
        gridHtml += `<div class="absolute left-[74px] right-3 border-t border-[#E2E6ED]/65" style="top:${y}px;"></div>`;
    }
    const end24Y = TOP_BUFFER_PX + totalMinutes * PX_PER_MIN;
    gridHtml += `
        <div class="absolute left-0 right-0 border-t-[1.5px] border-[#0D1B2A]/25" style="top:${end24Y}px;">
            <div class="ml-[74px] mr-3 mt-1.5 px-3 py-1 rounded-lg bg-white border border-dashed border-[#CBD5E1] text-[10px] font-bold text-[#415A77] text-center">
                24:00 — 1日の終了
            </div>
        </div>
    `;
    gridLayer.innerHTML = gridHtml;

    const allTasks = state.tasksByDate[state.activeDate] || [];
    const visibleTasks = allTasks.filter(t => {
        if (t.startMin + t.durationMin <= startMin || t.startMin >= endMin) return false;
        if (state.categoryFilter !== 'all' && t.category !== state.categoryFilter) return false;
        return true;
    });
    const gaps = computeFreeTimeGaps(visibleTasks, startMin, endMin);

    const railLayer = document.getElementById('timeline-rail-layer');
    let railHtml = `<div class="absolute left-[56px] w-[1.5px] bg-[#DCE2EC]" style="top:${TOP_BUFFER_PX}px; height:${totalMinutes * PX_PER_MIN}px;"></div>`;

    const timeEntries = [];
    const taskStartMinuteSet = new Set();

    const tasksByStart = {};
    visibleTasks.forEach(t => {
        const clampedStart = Math.max(startMin, t.startMin);
        if (!tasksByStart[clampedStart]) tasksByStart[clampedStart] = [];
        tasksByStart[clampedStart].push(t);
        taskStartMinuteSet.add(clampedStart);
    });

    Object.keys(tasksByStart).map(Number).forEach(stMin => {
        const group = tasksByStart[stMin];
        const primaryTask = group[0];
        const y = TOP_BUFFER_PX + (stMin - startMin) * PX_PER_MIN + 15;
        timeEntries.push({
            minute: stMin,
            y,
            priority: 3,
            type: 'task',
            task: primaryTask,
            label: formatMinutesCompact(stMin)
        });
    });

    gaps.forEach(g => {
        if (taskStartMinuteSet.has(g.start)) return;
        const y = TOP_BUFFER_PX + (g.start - startMin) * PX_PER_MIN + 12;
        timeEntries.push({
            minute: g.start,
            y,
            priority: 2,
            type: 'gap',
            label: formatMinutesCompact(g.start)
        });
    });

    for (let h = startHour; h <= endHour; h++) {
        const m = h * 60;
        const y = TOP_BUFFER_PX + (m - startMin) * PX_PER_MIN;
        timeEntries.push({
            minute: m,
            y,
            priority: 1,
            type: 'hour',
            label: `${h}:00`
        });
    }

    timeEntries.sort((a, b) => b.priority - a.priority || a.minute - b.minute);
    const acceptedEntries = [];
    timeEntries.forEach(cand => {
        const tooClose = acceptedEntries.some(ex => ex.minute === cand.minute || Math.abs(ex.y - cand.y) < 15);
        if (!tooClose) {
            acceptedEntries.push(cand);
        }
    });

    acceptedEntries.forEach(entry => {
        if (entry.type === 'task') {
            const t = entry.task;
            const cat = state.categories[t.category] || Object.values(state.categories)[0] || { barColor: '#1D4ED8' };
            const hasRecStyle = Boolean(t.recurringRuleId || t.isRecurringOccurrence || t.cardTint);
            let nodeSvg = '';
            if (t.completed) {
                nodeSvg = `<svg class="w-3.5 h-3.5 text-[#E8C872]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`;
            } else if (t.icon && ICON_MAP[t.icon]) {
                nodeSvg = renderCustomIconSvg(t.icon, 'w-3.5 h-3.5', 'text-[#0D1B2A]');
            } else {
                nodeSvg = `<span class="w-2.5 h-2.5 rotate-45" style="${hasRecStyle ? 'background-color:#C5A059;' : `border:1.8px solid ${cat.barColor}; background:#FFFFFF;`}"></span>`;
            }
            const nodeStyle = t.completed
                ? 'bg-[#0D1B2A] border-[#0D1B2A]'
                : (t.icon && ICON_MAP[t.icon] ? 'bg-white border-[#C5A059]' : 'bg-white border-[#CBD5E1]');

            railHtml += `
                <span class="absolute left-0 w-[39px] text-right font-mono text-[11px] font-extrabold text-[#0D1B2A] leading-none -translate-y-1/2" style="top:${entry.y}px;">${entry.label}</span>
                <div class="absolute left-[43px] w-[26px] h-[26px] rounded-full border ${nodeStyle} flex items-center justify-center shadow-2xs" style="top:${entry.y - 13}px;">
                    ${nodeSvg}
                </div>
            `;
        } else {
            const textStyle = entry.type === 'gap'
                ? 'text-[#415A77] font-bold'
                : 'text-[#8D99AE] font-semibold';
            const dotStyle = entry.type === 'gap'
                ? 'w-2 h-2 bg-[#94A3B8]'
                : 'w-1.5 h-1.5 bg-[#CBD5E1]';
            railHtml += `
                <span class="absolute left-0 w-[44px] text-right font-mono text-[10px] ${textStyle} leading-none -translate-y-1/2" style="top:${entry.y}px;">${entry.label}</span>
                <span class="absolute left-[56px] -translate-x-1/2 -translate-y-1/2 rounded-full ${dotStyle}" style="top:${entry.y}px;"></span>
            `;
        }
    });

    railLayer.innerHTML = railHtml;

    renderFreeTimeGapCards(gaps, startMin);

    const layoutMap = computeOverlapLayout(visibleTasks);
    const cardsLayer = document.getElementById('timeline-cards-layer');
    cardsLayer.innerHTML = visibleTasks.map(t => {
        const clampedStart = Math.max(startMin, t.startMin);
        const clampedEnd = Math.min(endMin, t.startMin + t.durationMin);
        const topPx = TOP_BUFFER_PX + (clampedStart - startMin) * PX_PER_MIN;
        const heightPx = Math.max(25, (clampedEnd - clampedStart) * PX_PER_MIN - 2);

        const { colIndex, totalCols } = layoutMap[t.id] || { colIndex: 0, totalCols: 1 };
        const widthPct = 100 / totalCols;
        const leftPct = colIndex * widthPct;

        const cat = state.categories[t.category] || Object.values(state.categories)[0] || { barColor: '#1D4ED8' };
        const subtasks = t.subtasks || [];
        const doneSub = subtasks.filter(s => s.done).length;
        const isSelected = state.selectedTaskId === t.id;

        const hasRecurringTint = Boolean(t.recurringRuleId || t.isRecurringOccurrence || t.cardTint);
        const tintObj = hasRecurringTint ? (RECURRING_TINTS[t.cardTint || 'champagne'] || RECURRING_TINTS.champagne) : null;
        const cardBgStyle = t.completed
            ? 'background-color:#F8F9FB; border-color:#E2E6ED;'
            : (tintObj ? `background-color:${tintObj.bg}; border-color:${tintObj.border};` : 'background-color:#FFFFFF; border-color:#E2E6ED;');

        const isCompact = heightPx < 46;
        const showSubtasks = heightPx >= 48 && subtasks.length > 0;
        const showMemo = heightPx >= 78 && Boolean(t.memo);
        const titleSizeClass = totalCols >= 3 ? 'text-[11px]' : (isCompact ? 'text-xs' : 'text-[13px]');

        const titleIconHtml = (t.icon && ICON_MAP[t.icon])
            ? `<span class="w-5 h-5 rounded-md bg-white/90 border border-[#E2E6ED] text-[#0D1B2A] flex items-center justify-center shrink-0">${renderCustomIconSvg(t.icon, 'w-3 h-3')}</span>`
            : '';

        const recurringBadgeHtml = hasRecurringTint && totalCols === 1 && !isCompact
            ? `<span class="inline-flex items-center gap-0.5 text-[9px] font-extrabold text-[#8A6D3B] bg-white/85 px-1.5 py-0.5 rounded border border-[#C5A059]/45 shrink-0">↻ 定期</span>`
            : '';

        const subtaskHtml = showSubtasks ? `
            <div class="mt-1 space-y-0.5 overflow-hidden">
                ${subtasks.slice(0, heightPx >= 95 ? 3 : 1).map(st => `
                    <div class="flex items-center gap-1.5 text-[11px] leading-tight ${st.done ? 'line-through text-slate-400' : 'text-[#415A77] font-medium'} truncate">
                        <span class="w-1.5 h-1.5 rotate-45 shrink-0 ${st.done ? 'bg-[#C5A059]' : 'border border-[#415A77]'}"></span>
                        <span class="truncate">${escapeHTML(st.text)}</span>
                    </div>
                `).join('')}
                ${subtasks.length > (heightPx >= 95 ? 3 : 1) ? `<div class="text-[10px] font-semibold text-[#415A77]">他 ${subtasks.length - (heightPx >= 95 ? 3 : 1)}件 (${doneSub}/${subtasks.length})</div>` : ''}
            </div>
        ` : '';

        const memoHtml = showMemo ? `
            <p class="mt-1 text-[11px] text-[#415A77] truncate">${escapeHTML(t.memo)}</p>
        ` : '';

        const resizeGripHtml = isSelected ? `
            <div data-resize-id="${t.id}" class="timeline-resize-grip absolute left-2 right-2 -bottom-3 h-8 flex items-center justify-end pr-2 cursor-ns-resize z-30" title="上下ドラッグで終了時刻を調整">
                <span class="px-2.5 py-1 rounded-full bg-[#0D1B2A] text-[#E8C872] border border-[#C5A059] text-[10px] font-bold shadow-md flex items-center gap-1">
                    <span>↕ 長さ調整</span>
                </span>
            </div>
        ` : '';

        return `
            <div data-task-id="${t.id}"
                 style="top:${topPx}px; height:${heightPx}px; left:calc(74px + (100% - 84px) * ${leftPct / 100}); width:calc((100% - 84px) * ${widthPct / 100} - 2px); ${cardBgStyle}"
                 class="timeline-task-card absolute rounded-xl border ${t.completed ? 'opacity-65' : ''} ${isSelected ? 'card-selected-state' : 'shadow-2xs'} transition-shadow flex flex-col justify-between px-2.5 ${isCompact ? 'py-1' : 'py-1.5'} cursor-pointer">
                <span class="absolute left-0 top-1.5 bottom-1.5 w-[3.5px] rounded-r-sm" style="background-color:${cat.barColor}"></span>

                <div class="pl-1.5 min-w-0 flex-1 flex flex-col justify-start overflow-hidden">
                    <div class="flex items-center justify-between gap-1.5">
                        <div class="flex items-center gap-1.5 min-w-0 flex-1">
                            ${titleIconHtml}
                            <span class="font-extrabold ${titleSizeClass} text-[#0D1B2A] leading-snug truncate ${t.completed ? 'line-through text-slate-500' : ''}">${escapeHTML(t.title)}</span>
                        </div>
                        <div class="flex items-center gap-1 shrink-0">
                            ${recurringBadgeHtml}
                            <button type="button" onclick="event.stopPropagation(); toggleTaskComplete('${t.id}')" class="w-[18px] h-[18px] rounded-[5px] border flex items-center justify-center transition-colors ${t.completed ? 'bg-[#0D1B2A] border-[#C5A059] text-[#E8C872]' : 'border-[#CBD5E1] bg-white hover:border-[#0D1B2A]'}" title="完了切替">
                                ${t.completed ? '<svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>' : ''}
                            </button>
                        </div>
                    </div>

                    ${!isCompact && totalCols <= 2 ? `
                        <div class="flex items-center gap-1.5 mt-0.5">
                            <span class="text-[11px] font-mono font-semibold text-[#415A77] whitespace-nowrap">${formatMinutesToHHMM(t.startMin)} - ${formatMinutesToHHMM(t.startMin + t.durationMin)}</span>
                        </div>
                    ` : ''}

                    ${subtaskHtml}
                    ${memoHtml}
                </div>

                ${resizeGripHtml}
            </div>
        `;
    }).join('');

    updateTimelineNowLine(new Date());
}

function renderFreeTimeGapCards(gaps, rangeStart) {
    const gapsLayer = document.getElementById('timeline-gaps-layer');

    gapsLayer.innerHTML = gaps.map(g => {
        const dur = g.end - g.start;
        const h = Math.floor(dur / 60);
        const m = dur % 60;
        const label = h > 0 ? (m > 0 ? `${h}時間${m}分の空き時間` : `${h}時間の空き時間`) : `${m}分の空き時間`;
        const topPx = TOP_BUFFER_PX + (g.start - rangeStart) * PX_PER_MIN + 2;
        const heightPx = Math.max(22, dur * PX_PER_MIN - 4);

        return `
            <div onclick="openNewTaskAtGap(${g.start}, ${Math.min(60, dur)})"
                 style="top:${topPx}px; height:${heightPx}px; left:74px; right:12px;"
                 class="pointer-events-auto absolute rounded-xl border border-dashed border-[#CBD5E1] bg-white/55 hover:bg-white hover:border-[#C5A059] px-3 flex items-center justify-between cursor-pointer transition-colors group">
                <span class="text-[11px] font-semibold text-[#415A77] group-hover:text-[#0D1B2A]">＋ ${label}</span>
                <span class="text-[10px] font-mono text-[#415A77]/80">${formatMinutesToHHMM(g.start)} - ${formatMinutesToHHMM(g.end)}</span>
            </div>
        `;
    }).join('');
}

function updateTimelineNowLine(now = new Date()) {
    const line = document.getElementById('timeline-now-line');
    if (!line) return;
    if (state.activeDate !== getTodayStr() || state.timelineViewMode !== 'week') {
        line.classList.add('hidden');
        return;
    }
    const { startMin, endMin } = getRangeBounds();
    const nowMin = now.getHours() * 60 + now.getMinutes();
    if (nowMin < startMin || nowMin > endMin) {
        line.classList.add('hidden');
        return;
    }
    const topPx = TOP_BUFFER_PX + (nowMin - startMin) * PX_PER_MIN;
    line.style.top = `${topPx}px`;
    line.classList.remove('hidden');
}

// =========================================================
// 11. 繰り返しタスク時間変更確認ロジック
// =========================================================
let pendingRecurringTimeChange = null;

function promptRecurringTimeChange(task, newStartMin, newDurationMin) {
    pendingRecurringTimeChange = {
        taskId: task.id,
        recurringRuleId: task.recurringRuleId,
        dateStr: state.activeDate,
        newStartMin,
        newDurationMin
    };
    const subEl = document.getElementById('rec-action-sheet-subtitle');
    if (subEl) {
        subEl.textContent = `「${task.title}」(${formatMinutesToHHMM(newStartMin)}〜${formatMinutesToHHMM(newStartMin + newDurationMin)})`;
    }
    document.getElementById('recurring-action-sheet').classList.remove('hidden');
}

function applyRecurringTimeAction(scope) {
    const info = pendingRecurringTimeChange;
    document.getElementById('recurring-action-sheet').classList.add('hidden');
    pendingRecurringTimeChange = null;
    if (!info) return;

    const tasks = state.tasksByDate[info.dateStr] || [];
    const target = tasks.find(t => t.id === info.taskId);
    if (target) {
        target.startMin = info.newStartMin;
        target.durationMin = info.newDurationMin;
    }

    if (scope === 'single') {
        const rule = state.recurringRules.find(r => r.id === info.recurringRuleId);
        if (rule) {
            if (!Array.isArray(rule.exceptions)) rule.exceptions = [];
            if (!rule.exceptions.includes(info.dateStr)) {
                rule.exceptions.push(info.dateStr);
            }
        }
        if (target) {
            delete target.recurringRuleId;
            target.isRecurringOccurrence = true;
        }
        showToast('この予定のみ時間を変更しました');
    } else if (scope === 'future') {
        const rule = state.recurringRules.find(r => r.id === info.recurringRuleId);
        if (rule) {
            rule.startMin = info.newStartMin;
            rule.durationMin = info.newDurationMin;
        }
        Object.keys(state.tasksByDate).forEach(dStr => {
            if (dStr >= info.dateStr) {
                (state.tasksByDate[dStr] || []).forEach(inst => {
                    if (inst.recurringRuleId === info.recurringRuleId) {
                        inst.startMin = info.newStartMin;
                        inst.durationMin = info.newDurationMin;
                    }
                });
            }
        });
        showToast('今後の繰り返し予定も更新しました');
    }

    saveState();
    renderTimelineCanvas();
    renderHomeSummary();
}

function cancelRecurringTimeAction() {
    document.getElementById('recurring-action-sheet').classList.add('hidden');
    pendingRecurringTimeChange = null;
    renderTimelineCanvas();
}

// =========================================================
// 12. タイムライン操作（iOS Safari / PWA 完全対応・連続追従リサイズ＆長押しD&D）
// =========================================================
let pointerGesture = {
    mode: 'idle',
    source: null,
    taskId: null,
    pointerId: null,
    startX: 0,
    startY: 0,
    lastClientX: 0,
    lastClientY: 0,
    origStartMin: 0,
    origDurationMin: 0,
    lastSnappedValue: null,
    holdTimer: null,
    cardEl: null,
    ghostEl: null
};
let lastTapTracker = { taskId: null, time: 0 };

function lockTouchScrollContainers(locked) {
    const scrollContainer = document.getElementById('timeline-scroll-container');
    const laterList = document.getElementById('later-cards-list');
    if (scrollContainer) {
        if (locked) {
            scrollContainer.classList.add('gesture-touch-locked');
            scrollContainer.style.touchAction = 'none';
        } else {
            scrollContainer.classList.remove('gesture-touch-locked');
            scrollContainer.style.touchAction = 'pan-y';
        }
    }
    if (laterList) {
        if (locked) {
            laterList.classList.add('gesture-touch-locked');
            laterList.style.touchAction = 'none';
        } else {
            laterList.classList.remove('gesture-touch-locked');
            laterList.style.touchAction = 'pan-x';
        }
    }
}

function updateActiveDragOrResize(clientX, clientY) {
    if (pointerGesture.mode === 'idle') return;
    pointerGesture.lastClientX = clientX;
    pointerGesture.lastClientY = clientY;

    const dx = clientX - pointerGesture.startX;
    const dy = clientY - pointerGesture.startY;

    if (pointerGesture.mode === 'pending') {
        if (Math.hypot(dx, dy) > 10) {
            cancelPendingHold();
        }
        return;
    }

    if (pointerGesture.mode === 'resizing') {
        const deltaMin = Math.round((dy / PX_PER_MIN) / 15) * 15;
        const newDur = Math.max(15, Math.min(24 * 60 - pointerGesture.origStartMin, pointerGesture.origDurationMin + deltaMin));
        if (pointerGesture.cardEl) {
            pointerGesture.cardEl.style.height = `${Math.max(25, newDur * PX_PER_MIN - 2)}px`;
            pointerGesture.cardEl.dataset.previewDur = String(newDur);
        }
        if (pointerGesture.lastSnappedValue !== newDur) {
            pointerGesture.lastSnappedValue = newDur;
            triggerHapticFeedback('tick');
        }
        return;
    }

    if (pointerGesture.mode === 'dragging') {
        const { startMin, endMin } = getRangeBounds();
        const snapMins = 15;

        if (pointerGesture.source === 'timeline') {
            const deltaMin = Math.round((dy / PX_PER_MIN) / snapMins) * snapMins;
            const clampedStart = Math.max(startMin, Math.min(endMin - pointerGesture.origDurationMin, pointerGesture.origStartMin + deltaMin));
            if (pointerGesture.cardEl) {
                pointerGesture.cardEl.style.top = `${TOP_BUFFER_PX + (clampedStart - startMin) * PX_PER_MIN}px`;
                pointerGesture.cardEl.dataset.previewStart = String(clampedStart);
            }
            if (pointerGesture.lastSnappedValue !== clampedStart) {
                pointerGesture.lastSnappedValue = clampedStart;
                triggerHapticFeedback('tick');
            }
        } else if (pointerGesture.source === 'later' && pointerGesture.ghostEl) {
            pointerGesture.ghostEl.style.left = `${clientX - 75}px`;
            pointerGesture.ghostEl.style.top = `${clientY - 26}px`;

            const scrollContainer = document.getElementById('timeline-scroll-container');
            if (scrollContainer) {
                const rect = scrollContainer.getBoundingClientRect();
                if (clientY >= rect.top && clientY <= rect.bottom) {
                    const relY = clientY - rect.top + scrollContainer.scrollTop - TOP_BUFFER_PX;
                    const rawMin = startMin + relY / PX_PER_MIN;
                    const snappedStart = Math.max(startMin, Math.min(endMin - pointerGesture.origDurationMin, Math.round(rawMin / 15) * 15));
                    const timeBadge = pointerGesture.ghostEl.querySelector('.ghost-time-preview');
                    if (timeBadge) {
                        timeBadge.textContent = `${formatMinutesToHHMM(snappedStart)}〜`;
                    }
                    if (pointerGesture.lastSnappedValue !== snappedStart) {
                        pointerGesture.lastSnappedValue = snappedStart;
                        triggerHapticFeedback('tick');
                    }
                }
            }
        }
    }
}

function finalizeGestureAt(clientX, clientY) {
    if (pointerGesture.mode === 'idle') return;

    const finalX = Number.isFinite(clientX) ? clientX : pointerGesture.lastClientX;
    const finalY = Number.isFinite(clientY) ? clientY : pointerGesture.lastClientY;

    const mode = pointerGesture.mode;
    const source = pointerGesture.source;
    const taskId = pointerGesture.taskId;
    const cardEl = pointerGesture.cardEl;

    cancelPendingHold();
    lockTouchScrollContainers(false);
    document.getElementById('later-drop-hint').classList.add('hidden');

    if (mode === 'pending') {
        const now = Date.now();
        if (source === 'timeline') {
            if (lastTapTracker.taskId === taskId && (now - lastTapTracker.time) < 340) {
                lastTapTracker = { taskId: null, time: 0 };
                openEditTaskModal(taskId);
            } else {
                lastTapTracker = { taskId, time: now };
                state.selectedTaskId = (state.selectedTaskId === taskId) ? null : taskId;
                renderTimelineCanvas();
            }
        } else if (source === 'later') {
            openEditLaterTaskModal(taskId);
        }
    } else if (mode === 'resizing' && cardEl) {
        const finalDur = Number(cardEl.dataset.previewDur || pointerGesture.origDurationMin);
        const tasks = state.tasksByDate[state.activeDate] || [];
        const task = tasks.find(t => t.id === taskId);
        if (task && finalDur !== pointerGesture.origDurationMin) {
            if (task.recurringRuleId) {
                promptRecurringTimeChange(task, task.startMin, finalDur);
            } else {
                task.durationMin = finalDur;
                saveState();
                renderHomeSummary();
                showToast(`終了時刻を ${formatMinutesToHHMM(task.startMin + finalDur)} に変更`);
            }
        }
        renderTimelineCanvas();
    } else if (mode === 'dragging') {
        if (source === 'timeline' && cardEl) {
            cardEl.classList.remove('card-lifting');
            const dockRect = document.getElementById('later-dock').getBoundingClientRect();
            if (finalY >= dockRect.top - 10) {
                moveTimelineTaskToLater(taskId);
            } else {
                const finalStart = Number(cardEl.dataset.previewStart ?? pointerGesture.origStartMin);
                const tasks = state.tasksByDate[state.activeDate] || [];
                const task = tasks.find(t => t.id === taskId);
                if (task && finalStart !== pointerGesture.origStartMin) {
                    if (task.recurringRuleId) {
                        promptRecurringTimeChange(task, finalStart, task.durationMin);
                    } else {
                        task.startMin = finalStart;
                        saveState();
                        renderHomeSummary();
                        showToast(`${formatMinutesToHHMM(finalStart)} に移動しました`);
                    }
                }
                renderTimelineCanvas();
            }
        } else if (source === 'later') {
            removeFloatingDragGhost();
            const scrollContainer = document.getElementById('timeline-scroll-container');
            const dockEl = document.getElementById('later-dock');
            const rect = scrollContainer.getBoundingClientRect();
            const dockRect = dockEl ? dockEl.getBoundingClientRect() : { top: window.innerHeight };

            if (finalY >= rect.top - 10 && finalY < dockRect.top + 8) {
                const { startMin, endMin } = getRangeBounds();
                const relY = finalY - rect.top + scrollContainer.scrollTop - TOP_BUFFER_PX;
                const rawMin = startMin + relY / PX_PER_MIN;
                const snappedStart = Math.max(startMin, Math.min(endMin - pointerGesture.origDurationMin, Math.round(rawMin / 15) * 15));
                scheduleLaterTaskToTimeline(taskId, snappedStart);
            }
        }
    }

    pointerGesture = {
        mode: 'idle',
        source: null,
        taskId: null,
        pointerId: null,
        startX: 0,
        startY: 0,
        lastClientX: 0,
        lastClientY: 0,
        origStartMin: 0,
        origDurationMin: 0,
        lastSnappedValue: null,
        holdTimer: null,
        cardEl: null,
        ghostEl: null
    };
}

function initTimelinePointerHandlers() {
    const timelineCardsLayer = document.getElementById('timeline-cards-layer');
    const laterCardsList = document.getElementById('later-cards-list');

    timelineCardsLayer.addEventListener('pointerdown', (e) => {
        if (e.target.closest('button')) return;
        const grip = e.target.closest('.timeline-resize-grip');
        const card = e.target.closest('.timeline-task-card');
        if (!card) return;

        const taskId = card.getAttribute('data-task-id');
        const tasks = state.tasksByDate[state.activeDate] || [];
        const task = tasks.find(t => t.id === taskId);
        if (!task) return;

        pointerGesture.pointerId = e.pointerId;
        pointerGesture.taskId = taskId;
        pointerGesture.source = 'timeline';
        pointerGesture.startX = e.clientX;
        pointerGesture.startY = e.clientY;
        pointerGesture.lastClientX = e.clientX;
        pointerGesture.lastClientY = e.clientY;
        pointerGesture.origStartMin = task.startMin;
        pointerGesture.origDurationMin = task.durationMin;
        pointerGesture.lastSnappedValue = grip ? task.durationMin : task.startMin;
        pointerGesture.cardEl = card;

        if (grip) {
            e.preventDefault();
            e.stopPropagation();
            pointerGesture.mode = 'resizing';
            lockTouchScrollContainers(true);
            triggerHapticFeedback('medium');
            try { grip.setPointerCapture(e.pointerId); } catch (_) {}
            return;
        }

        pointerGesture.mode = 'pending';
        card.classList.add('holding-feedback');
        pointerGesture.holdTimer = setTimeout(() => {
            if (pointerGesture.mode === 'pending') {
                pointerGesture.mode = 'dragging';
                lockTouchScrollContainers(true);
                card.classList.remove('holding-feedback');
                card.classList.add('card-lifting');
                document.getElementById('later-drop-hint').classList.remove('hidden');
                triggerHapticFeedback('heavy');
                try { card.setPointerCapture(pointerGesture.pointerId); } catch (_) {}
            }
        }, 350);
    });

    laterCardsList.addEventListener('pointerdown', (e) => {
        if (e.target.closest('button')) return;
        const chip = e.target.closest('.later-task-chip');
        if (!chip) return;

        const taskId = chip.getAttribute('data-later-id');
        const task = state.laterTasks.find(t => t.id === taskId);
        if (!task) return;

        pointerGesture.pointerId = e.pointerId;
        pointerGesture.taskId = taskId;
        pointerGesture.source = 'later';
        pointerGesture.startX = e.clientX;
        pointerGesture.startY = e.clientY;
        pointerGesture.lastClientX = e.clientX;
        pointerGesture.lastClientY = e.clientY;
        pointerGesture.origDurationMin = task.durationMin || 30;
        pointerGesture.lastSnappedValue = null;
        pointerGesture.cardEl = chip;
        pointerGesture.mode = 'pending';

        chip.classList.add('holding-feedback');
        pointerGesture.holdTimer = setTimeout(() => {
            if (pointerGesture.mode === 'pending') {
                pointerGesture.mode = 'dragging';
                lockTouchScrollContainers(true);
                chip.classList.remove('holding-feedback');
                triggerHapticFeedback('heavy');
                createFloatingDragGhost(task, pointerGesture.lastClientX, pointerGesture.lastClientY);
                try { chip.setPointerCapture(pointerGesture.pointerId); } catch (_) {}
            }
        }, 350);
    });

    // iOS Safari / PWA でタッチ移動中にブラウザ側スクロール介入を完全に防ぐ専用タッチリスナー
    window.addEventListener('touchmove', (e) => {
        if (pointerGesture.mode === 'resizing' || pointerGesture.mode === 'dragging') {
            if (e.cancelable) e.preventDefault();
            if (e.touches && e.touches.length > 0) {
                updateActiveDragOrResize(e.touches[0].clientX, e.touches[0].clientY);
            }
        } else if (pointerGesture.mode === 'pending' && e.touches && e.touches.length > 0) {
            updateActiveDragOrResize(e.touches[0].clientX, e.touches[0].clientY);
        }
    }, { passive: false });

    window.addEventListener('touchend', (e) => {
        if (pointerGesture.mode === 'idle') return;
        const touch = (e.changedTouches && e.changedTouches[0]) || null;
        if (touch) {
            finalizeGestureAt(touch.clientX, touch.clientY);
        } else {
            finalizeGestureAt(pointerGesture.lastClientX, pointerGesture.lastClientY);
        }
    }, { passive: true });

    window.addEventListener('pointermove', (e) => {
        if (pointerGesture.mode === 'idle') return;
        if (pointerGesture.pointerId !== null && e.pointerId !== pointerGesture.pointerId) return;
        if ((pointerGesture.mode === 'resizing' || pointerGesture.mode === 'dragging') && e.cancelable) {
            e.preventDefault();
        }
        updateActiveDragOrResize(e.clientX, e.clientY);
    }, { passive: false });

    window.addEventListener('pointerup', (e) => {
        if (pointerGesture.mode === 'idle') return;
        if (pointerGesture.pointerId !== null && e.pointerId !== pointerGesture.pointerId) return;
        finalizeGestureAt(e.clientX, e.clientY);
    });

    window.addEventListener('pointercancel', (e) => {
        if (pointerGesture.mode === 'idle') return;
        if (pointerGesture.pointerId !== null && e.pointerId !== pointerGesture.pointerId) return;
        // iOS Safari が pointercancel を発火した場合でも、ドラッグ/リサイズ成立中なら現在位置で確定する
        if (pointerGesture.mode === 'dragging' || pointerGesture.mode === 'resizing') {
            finalizeGestureAt(pointerGesture.lastClientX, pointerGesture.lastClientY);
        } else {
            cancelPendingHold();
            lockTouchScrollContainers(false);
            pointerGesture.mode = 'idle';
        }
    });
}

function cancelPendingHold() {
    if (pointerGesture.holdTimer) {
        clearTimeout(pointerGesture.holdTimer);
        pointerGesture.holdTimer = null;
    }
    if (pointerGesture.cardEl) {
        pointerGesture.cardEl.classList.remove('holding-feedback');
    }
}

function createFloatingDragGhost(task, x, y) {
    removeFloatingDragGhost();
    const ghost = document.createElement('div');
    ghost.className = 'fixed z-[80] px-3.5 py-2 rounded-xl bg-[#0D1B2A] text-white border-[1.5px] border-[#C5A059] shadow-2xl text-xs font-bold pointer-events-none flex items-center gap-2';
    ghost.style.left = `${x - 75}px`;
    ghost.style.top = `${y - 26}px`;
    ghost.innerHTML = `<span class="w-2 h-2 rotate-45 bg-[#E8C872] shrink-0"></span><span class="ghost-time-preview font-mono text-[#E8C872]">配置先</span><span>${escapeHTML(task.title)} (${task.durationMin}分)</span>`;
    document.body.appendChild(ghost);
    pointerGesture.ghostEl = ghost;
}

function removeFloatingDragGhost() {
    if (pointerGesture.ghostEl) {
        pointerGesture.ghostEl.remove();
        pointerGesture.ghostEl = null;
    }
}

// =========================================================
// 13. 「あとでやる」ドック＆タスク操作
// =========================================================
function toggleLaterDockExpand() {
    state.laterExpanded = !state.laterExpanded;
    renderLaterDock();
    renderTimelineCanvas();
    saveState();
}

function renderLaterDock() {
    const body = document.getElementById('later-dock-body');
    const chevron = document.getElementById('later-chevron-icon');
    const fab = document.getElementById('timeline-fab-add');
    document.getElementById('later-count-badge').textContent = String(state.laterTasks.length);

    if (state.laterExpanded) {
        body.classList.remove('hidden');
        chevron.style.transform = 'rotate(0deg)';
        if (fab) fab.style.bottom = '154px';
    } else {
        body.classList.add('hidden');
        chevron.style.transform = 'rotate(180deg)';
        if (fab) fab.style.bottom = '64px';
    }

    const listEl = document.getElementById('later-cards-list');
    if (state.laterTasks.length === 0) {
        listEl.innerHTML = `<p class="text-[11px] text-[#415A77] py-2">待機中のタスクはありません</p>`;
        return;
    }

    listEl.innerHTML = state.laterTasks.map(t => {
        const cat = state.categories[t.category] || Object.values(state.categories)[0] || { barColor: '#1D4ED8' };
        const iconHtml = (t.icon && ICON_MAP[t.icon])
            ? `<span class="w-5 h-5 rounded bg-white border border-[#E2E6ED] text-[#0D1B2A] flex items-center justify-center shrink-0">${renderCustomIconSvg(t.icon, 'w-3 h-3')}</span>`
            : '';
        return `
            <div data-later-id="${t.id}"
                 class="later-task-chip shrink-0 bg-[#F8F9FB] hover:bg-white border border-[#E2E6ED] hover:border-[#C5A059] rounded-xl px-3 py-2 flex items-center gap-2 cursor-pointer select-none transition-colors">
                <span class="w-[3px] h-5 shrink-0" style="background-color:${cat.barColor}"></span>
                ${iconHtml}
                <div class="max-w-[145px]">
                    <p class="text-xs font-bold text-[#0D1B2A] truncate">${escapeHTML(t.title)}</p>
                    <p class="text-[10px] font-mono text-[#415A77]">${t.durationMin}分・長押し配置</p>
                </div>
                <button type="button" onclick="event.stopPropagation(); quickPlaceLaterTask('${t.id}')" class="ml-1 px-2 py-1 rounded-lg bg-[#0D1B2A] text-[#E8C872] text-[10px] font-bold hover:opacity-85 whitespace-nowrap" title="空き時間へ自動配置">配置</button>
            </div>
        `;
    }).join('');
}

function quickAddLaterTask(e) {
    e.preventDefault();
    const input = document.getElementById('quick-later-input');
    const durSel = document.getElementById('quick-later-duration');
    const title = input.value.trim();
    if (!title) return;

    state.laterTasks.unshift({
        id: 'lat-' + Date.now(),
        title,
        icon: '',
        durationMin: Number(durSel.value) || 30,
        category: getFirstCategoryKey(),
        alarm: true,
        memo: '',
        subtasks: []
    });
    input.value = '';
    saveState();
    renderLaterDock();
    showToast('「あとでやる」に追加しました');
}

function quickPlaceLaterTask(laterId) {
    const task = state.laterTasks.find(t => t.id === laterId);
    if (!task) return;
    const { startMin, endMin } = getRangeBounds();
    const existing = [...(state.tasksByDate[state.activeDate] || [])].sort((a, b) => a.startMin - b.startMin);

    let candidate = Math.max(startMin, 9 * 60);
    for (const ex of existing) {
        if (candidate + task.durationMin <= ex.startMin) break;
        candidate = Math.max(candidate, ex.startMin + ex.durationMin);
    }
    if (candidate + task.durationMin > endMin) candidate = startMin;
    scheduleLaterTaskToTimeline(laterId, candidate);
}

function scheduleLaterTaskToTimeline(laterId, startMin) {
    const idx = state.laterTasks.findIndex(t => t.id === laterId);
    if (idx === -1) return;
    const [item] = state.laterTasks.splice(idx, 1);

    ensureDayInitialized(state.activeDate);
    state.tasksByDate[state.activeDate].push({
        ...item,
        id: 'task-' + Date.now(),
        startMin,
        completed: false
    });
    saveState();
    renderLaterDock();
    renderTimelineCanvas();
    renderHomeSummary();
    showToast(`${formatMinutesToHHMM(startMin)} にスケジュール配置しました`);
}

function moveTimelineTaskToLater(taskId) {
    const list = state.tasksByDate[state.activeDate] || [];
    const idx = list.findIndex(t => t.id === taskId);
    if (idx === -1) return;
    const [task] = list.splice(idx, 1);

    if (task.recurringRuleId) {
        const rule = state.recurringRules.find(r => r.id === task.recurringRuleId);
        if (rule) {
            if (!Array.isArray(rule.exceptions)) rule.exceptions = [];
            if (!rule.exceptions.includes(state.activeDate)) rule.exceptions.push(state.activeDate);
        }
    }

    state.selectedTaskId = null;
    state.laterTasks.unshift({
        id: 'lat-' + Date.now(),
        title: task.title,
        icon: task.icon || '',
        durationMin: task.durationMin,
        category: task.category,
        alarm: task.alarm !== false,
        memo: task.memo || '',
        subtasks: task.subtasks || []
    });
    saveState();
    renderLaterDock();
    renderTimelineCanvas();
    renderHomeSummary();
    showToast('「あとでやる」へ戻しました');
}

function toggleTaskComplete(taskId) {
    const list = state.tasksByDate[state.activeDate] || [];
    const task = list.find(t => t.id === taskId);
    if (!task) return;
    task.completed = !task.completed;
    triggerHapticFeedback(task.completed ? 'success' : 'light');
    saveState();
    renderTimelineCanvas();
    renderHomeSummary();
}

// =========================================================
// 14. アイコン選択ピッカー制御
// =========================================================
let activeIconPickerTarget = 'task';

function updateIconPreviewBox(target, iconKey) {
    const hiddenEl = document.getElementById(target === 'task' ? 'edit-task-icon' : (target === 'rec' ? 'edit-rec-icon' : 'tpl-item-icon'));
    const previewEl = document.getElementById(target === 'task' ? 'task-icon-preview' : (target === 'rec' ? 'rec-icon-preview' : 'tpl-icon-preview'));
    if (hiddenEl) hiddenEl.value = iconKey || '';
    if (previewEl) {
        previewEl.innerHTML = renderCustomIconSvg(iconKey, target === 'tpl' ? 'w-4 h-4' : 'w-5 h-5');
    }
}

function openIconPicker(target) {
    activeIconPickerTarget = target;
    const currentKey = document.getElementById(target === 'task' ? 'edit-task-icon' : (target === 'rec' ? 'edit-rec-icon' : 'tpl-item-icon')).value || '';
    const container = document.getElementById('icon-picker-groups');

    container.innerHTML = ICON_GROUPS.map(group => `
        <div class="space-y-2.5">
            <p class="text-xs font-extrabold text-[#415A77] tracking-wide">${escapeHTML(group.title)}</p>
            <div class="grid grid-cols-5 gap-2.5">
                ${group.icons.map(ic => {
                    const selected = ic.key === currentKey;
                    return `
                        <button type="button" onclick="selectCustomIcon('${ic.key}')"
                                class="h-12 rounded-2xl border flex flex-col items-center justify-center gap-0.5 transition-all ${selected ? 'bg-[#0D1B2A] text-[#E8C872] border-[#C5A059] shadow-sm scale-105' : 'bg-[#F8F9FB] text-[#0D1B2A] border-[#E2E6ED] hover:border-[#0D1B2A]'}"
                                title="${escapeHTML(ic.label)}">
                            ${renderCustomIconSvg(ic.key, 'w-5 h-5')}
                        </button>
                    `;
                }).join('')}
            </div>
        </div>
    `).join('');

    document.getElementById('icon-picker-sheet').classList.remove('hidden');
}

function selectCustomIcon(iconKey) {
    triggerHapticFeedback('selection');
    updateIconPreviewBox(activeIconPickerTarget, iconKey);
    closeIconPicker();
}

function clearSelectedIcon() {
    updateIconPreviewBox(activeIconPickerTarget, '');
    closeIconPicker();
}

function closeIconPicker() {
    document.getElementById('icon-picker-sheet').classList.add('hidden');
}

// =========================================================
// 15. 統一フォーム制御（ピッカー連動＆開始・終了・所要時間の双方向計算）
// =========================================================
const formEndModes = { task: 'duration', rec: 'duration', tpl: 'duration' };
let modalSubtasksBuffer = [];

function populateCategorySelect(selectId, selectedKey) {
    const sel = document.getElementById(selectId);
    if (!sel) return;
    const keys = Object.keys(state.categories);
    sel.innerHTML = keys.map(k => `<option value="${k}">${escapeHTML(state.categories[k].label)}</option>`).join('');
    sel.value = state.categories[selectedKey] ? selectedKey : getFirstCategoryKey();
}

function setFormEndMode(prefix, mode) {
    formEndModes[prefix] = mode;
    const btnDur = document.getElementById(`${prefix}-mode-dur`);
    const btnEnd = document.getElementById(`${prefix}-mode-end`);
    const previewBox = document.getElementById(`${prefix}-preview-end-box`);
    const manualBox = document.getElementById(`${prefix}-manual-end-box`);
    const chipsPanel = document.getElementById(`${prefix}-chips-panel`);
    const manualSummary = document.getElementById(`${prefix}-manual-summary`);

    if (mode === 'duration') {
        btnDur.className = 'px-2.5 py-1 rounded-md bg-[#0D1B2A] text-white whitespace-nowrap';
        btnEnd.className = 'px-2.5 py-1 rounded-md text-[#415A77] whitespace-nowrap';
        previewBox.classList.remove('hidden');
        manualBox.classList.add('hidden');
        chipsPanel.classList.remove('hidden');
        manualSummary.classList.add('hidden');
    } else {
        btnEnd.className = 'px-2.5 py-1 rounded-md bg-[#0D1B2A] text-white whitespace-nowrap';
        btnDur.className = 'px-2.5 py-1 rounded-md text-[#415A77] whitespace-nowrap';
        previewBox.classList.add('hidden');
        manualBox.classList.remove('hidden');
        chipsPanel.classList.add('hidden');
        manualSummary.classList.remove('hidden');
    }
    syncFormTime(prefix);
}

function pickFormDurChip(prefix, mins) {
    document.getElementById(`edit-${prefix}-dur`).value = String(mins);
    syncFormTime(prefix);
}

function syncFormTime(prefix) {
    const startVal = document.getElementById(`edit-${prefix}-start`).value || '09:00';
    const endHidden = document.getElementById(`edit-${prefix}-end`);
    const durHidden = document.getElementById(`edit-${prefix}-dur`);
    const startMin = parseHHMMToMinutes(startVal);

    const startDisp = document.getElementById(`${prefix}-start-display`);
    if (startDisp) startDisp.textContent = startVal;

    if (formEndModes[prefix] === 'duration') {
        const dur = Math.max(5, Math.min(720, parseInt(durHidden.value, 10) || 30));
        durHidden.value = String(dur);
        const endMin = Math.min(24 * 60, startMin + dur);
        const endFormatted = formatMinutesToHHMM(endMin);
        endHidden.value = endFormatted;
        document.getElementById(`${prefix}-auto-end-label`).textContent = endFormatted;
        document.getElementById(`${prefix}-auto-dur-label`).textContent = `${dur}分`;

        const durDisp = document.getElementById(`${prefix}-dur-display`);
        if (durDisp) durDisp.textContent = `${dur}分`;

        const endDisp = document.getElementById(`${prefix}-end-display`);
        if (endDisp) endDisp.textContent = endFormatted;

        document.querySelectorAll(`.${prefix}-chip-btn`).forEach(btn => {
            const m = Number(btn.getAttribute('data-min'));
            btn.className = m === dur
                ? `${prefix}-chip-btn py-1 rounded-md border border-[#0D1B2A] bg-[#0D1B2A] text-xs font-bold text-white`
                : `${prefix}-chip-btn py-1 rounded-md border border-[#E2E6ED] bg-white text-xs font-bold text-[#0D1B2A]`;
        });
    } else {
        let endMin = parseHHMMToMinutes(endHidden.value);
        if (endMin <= startMin) {
            endMin = Math.min(24 * 60, startMin + 30);
            endHidden.value = formatMinutesToHHMM(endMin);
        }
        const endDisp = document.getElementById(`${prefix}-end-display`);
        if (endDisp) endDisp.textContent = endHidden.value;

        const dur = Math.max(5, endMin - startMin);
        durHidden.value = String(dur);
        document.getElementById(`${prefix}-manual-dur-label`).textContent = `${dur}分`;
    }
}

// --- 予定追加・編集モーダル ---
function openTaskModalAtDefaultTime() {
    const now = new Date();
    const rounded = Math.ceil((now.getHours() * 60 + now.getMinutes()) / 15) * 15;
    openNewTaskAtGap(Math.max(6 * 60, Math.min(22 * 60, rounded)), 60);
}

function openNewTaskAtGap(startMin, defaultDur = 60) {
    document.getElementById('task-modal-heading').textContent = '新しい予定を追加';
    document.getElementById('edit-task-id').value = '';
    document.getElementById('edit-task-is-later').value = 'false';
    document.getElementById('edit-task-title').value = '';
    updateIconPreviewBox('task', '');
    document.getElementById('edit-task-start').value = formatMinutesToHHMM(startMin);
    document.getElementById('edit-task-dur').value = String(defaultDur);
    populateCategorySelect('edit-task-category', getFirstCategoryKey());
    document.getElementById('edit-task-alarm').checked = true;
    document.getElementById('edit-task-memo').value = '';
    modalSubtasksBuffer = [];
    renderModalSubtasks();

    document.getElementById('task-time-block').classList.remove('hidden');
    document.getElementById('task-later-dur-block').classList.add('hidden');
    document.getElementById('btn-delete-task').classList.add('hidden');
    setFormEndMode('task', 'duration');
    document.getElementById('task-modal').classList.remove('hidden');
}

function openEditTaskModal(taskId) {
    const list = state.tasksByDate[state.activeDate] || [];
    const task = list.find(t => t.id === taskId);
    if (!task) return;

    document.getElementById('task-modal-heading').textContent = '予定を編集';
    document.getElementById('edit-task-id').value = task.id;
    document.getElementById('edit-task-is-later').value = 'false';
    document.getElementById('edit-task-title').value = task.title;
    updateIconPreviewBox('task', task.icon || '');
    document.getElementById('edit-task-start').value = formatMinutesToHHMM(task.startMin);
    document.getElementById('edit-task-end').value = formatMinutesToHHMM(task.startMin + task.durationMin);
    document.getElementById('edit-task-dur').value = String(task.durationMin);
    populateCategorySelect('edit-task-category', task.category);
    document.getElementById('edit-task-alarm').checked = task.alarm !== false;
    document.getElementById('edit-task-memo').value = task.memo || '';
    modalSubtasksBuffer = JSON.parse(JSON.stringify(task.subtasks || []));
    renderModalSubtasks();

    document.getElementById('task-time-block').classList.remove('hidden');
    document.getElementById('task-later-dur-block').classList.add('hidden');
    document.getElementById('btn-delete-task').classList.remove('hidden');
    setFormEndMode('task', 'duration');
    document.getElementById('task-modal').classList.remove('hidden');
}

function openEditLaterTaskModal(laterId) {
    const task = state.laterTasks.find(t => t.id === laterId);
    if (!task) return;

    document.getElementById('task-modal-heading').textContent = 'あとでやるタスクを編集';
    document.getElementById('edit-task-id').value = task.id;
    document.getElementById('edit-task-is-later').value = 'true';
    document.getElementById('edit-task-title').value = task.title;
    updateIconPreviewBox('task', task.icon || '');
    const dur = task.durationMin || 30;
    document.getElementById('edit-later-dur').value = String(dur);
    document.getElementById('edit-later-dur-display').textContent = `${dur}分`;
    populateCategorySelect('edit-task-category', task.category);
    document.getElementById('edit-task-alarm').checked = task.alarm !== false;
    document.getElementById('edit-task-memo').value = task.memo || '';
    modalSubtasksBuffer = JSON.parse(JSON.stringify(task.subtasks || []));
    renderModalSubtasks();

    document.getElementById('task-time-block').classList.add('hidden');
    document.getElementById('task-later-dur-block').classList.remove('hidden');
    document.getElementById('btn-delete-task').classList.remove('hidden');
    document.getElementById('task-modal').classList.remove('hidden');
}

function closeTaskModal() {
    document.getElementById('task-modal').classList.add('hidden');
}

function renderModalSubtasks() {
    const container = document.getElementById('modal-subtasks-list');
    if (modalSubtasksBuffer.length === 0) {
        container.innerHTML = `<p class="text-[11px] text-[#415A77]">サブタスクはまだありません</p>`;
        return;
    }
    container.innerHTML = modalSubtasksBuffer.map((st, idx) => `
        <div class="flex items-center justify-between gap-2 bg-white px-2.5 py-1.5 rounded-lg border border-[#E2E6ED] text-xs">
            <label class="flex items-center gap-2 flex-1 min-w-0 cursor-pointer">
                <input type="checkbox" ${st.done ? 'checked' : ''} onchange="modalSubtasksBuffer[${idx}].done = this.checked" class="accent-[#0D1B2A]">
                <span class="truncate ${st.done ? 'line-through text-slate-400' : 'text-[#0D1B2A] font-medium'}">${escapeHTML(st.text)}</span>
            </label>
            <button type="button" onclick="modalSubtasksBuffer.splice(${idx}, 1); renderModalSubtasks();" class="text-slate-400 hover:text-[#DC2626] font-bold px-1">×</button>
        </div>
    `).join('');
}

function addSubtaskBuffer() {
    const inp = document.getElementById('new-subtask-input');
    const text = inp.value.trim();
    if (!text) return;
    modalSubtasksBuffer.push({ id: 'sub-' + Date.now(), text, done: false });
    inp.value = '';
    renderModalSubtasks();
}

function saveTaskModal(e) {
    e.preventDefault();
    const id = document.getElementById('edit-task-id').value;
    const isLater = document.getElementById('edit-task-is-later').value === 'true';
    const title = document.getElementById('edit-task-title').value.trim();
    const icon = document.getElementById('edit-task-icon').value || '';
    const category = document.getElementById('edit-task-category').value;
    const alarm = document.getElementById('edit-task-alarm').checked;
    const memo = document.getElementById('edit-task-memo').value.trim();
    if (!title) return;

    if (isLater) {
        const dur = Math.max(5, Math.min(360, parseInt(document.getElementById('edit-later-dur').value, 10) || 30));
        const target = state.laterTasks.find(t => t.id === id);
        if (target) {
            Object.assign(target, { title, icon, durationMin: dur, category, alarm, memo, subtasks: modalSubtasksBuffer });
        }
        saveState();
        closeTaskModal();
        renderLaterDock();
        showToast('タスクを更新しました');
        return;
    }

    const startMin = parseHHMMToMinutes(document.getElementById('edit-task-start').value);
    const dur = Math.max(5, Math.min(24 * 60 - startMin, parseInt(document.getElementById('edit-task-dur').value, 10) || 30));

    ensureDayInitialized(state.activeDate);
    const list = state.tasksByDate[state.activeDate];
    if (id) {
        const existing = list.find(t => t.id === id);
        if (existing) {
            const timeChanged = existing.startMin !== startMin || existing.durationMin !== dur;
            Object.assign(existing, { title, icon, category, alarm, memo, subtasks: modalSubtasksBuffer });
            if (existing.recurringRuleId && timeChanged) {
                saveState();
                closeTaskModal();
                renderTimelineAll();
                promptRecurringTimeChange(existing, startMin, dur);
                return;
            }
            existing.startMin = startMin;
            existing.durationMin = dur;
        }
        showToast('予定を更新しました');
    } else {
        list.push({
            id: 'task-' + Date.now(),
            title,
            icon,
            startMin,
            durationMin: dur,
            category,
            completed: false,
            alarm,
            memo,
            subtasks: modalSubtasksBuffer
        });
        showToast('新しい予定を追加しました');
    }
    saveState();
    closeTaskModal();
    renderTimelineAll();
    renderHomeSummary();
}

function deleteCurrentModalTask() {
    const id = document.getElementById('edit-task-id').value;
    const isLater = document.getElementById('edit-task-is-later').value === 'true';
    if (!id) return;

    if (isLater) {
        state.laterTasks = state.laterTasks.filter(t => t.id !== id);
        saveState();
        closeTaskModal();
        renderLaterDock();
    } else {
        const list = state.tasksByDate[state.activeDate] || [];
        const target = list.find(t => t.id === id);
        if (target && target.recurringRuleId) {
            const rule = state.recurringRules.find(r => r.id === target.recurringRuleId);
            if (rule) {
                if (!Array.isArray(rule.exceptions)) rule.exceptions = [];
                if (!rule.exceptions.includes(state.activeDate)) rule.exceptions.push(state.activeDate);
            }
        }
        state.tasksByDate[state.activeDate] = list.filter(t => t.id !== id);
        state.selectedTaskId = null;
        saveState();
        closeTaskModal();
        renderTimelineAll();
        renderHomeSummary();
    }
    showToast('削除しました');
}

// =========================================================
// 16. 設定画面 階層ドリルダウン＆機能実装
// =========================================================
const SETTINGS_TITLES = {
    root: '設定',
    pwa: 'PWA・ホーム画面追加ガイド',
    categories: 'カテゴリ名のカスタム設定',
    recurring: '繰り返しタスク管理',
    templates: 'テンプレート管理',
    calendar: 'iCloud / OSカレンダー選択同期',
    alarms: 'アラーム音・タップ音・振動設定',
    backup: 'データ管理・バックアップ',
    guide: '操作ガイド'
};

function openSettingsSubpage(pageKey) {
    document.getElementById('settings-page-root').classList.add('hidden');
    ['pwa', 'categories', 'recurring', 'templates', 'calendar', 'alarms', 'backup', 'guide'].forEach(k => {
        const el = document.getElementById(`settings-page-${k}`);
        if (el) el.classList.add('hidden');
    });

    const target = document.getElementById(`settings-page-${pageKey}`);
    if (target) target.classList.remove('hidden');

    const backBtn = document.getElementById('btn-settings-back');
    backBtn.classList.remove('hidden');
    backBtn.classList.add('inline-flex');
    document.getElementById('settings-header-title').textContent = SETTINGS_TITLES[pageKey] || '設定';
    document.getElementById('settings-content-area').scrollTop = 0;

    if (pageKey === 'pwa') {
        const prevCanvas = document.getElementById('pwa-icon-preview-canvas');
        if (prevCanvas) drawArtDecoAppIconToCanvas(prevCanvas, 96);
    }
    if (pageKey === 'categories') renderCategoriesSettingsForm();
    if (pageKey === 'recurring') renderRecurringSettingsList();
    if (pageKey === 'templates') renderTemplatesSettingsList();
    if (pageKey === 'alarms') {
        document.getElementById('setting-alarm-enabled').checked = state.alarmEnabled !== false;
        document.getElementById('setting-tap-sound-enabled').checked = state.tapSoundEnabled !== false;
        document.getElementById('setting-haptic-enabled').checked = state.hapticEnabled !== false;
        document.getElementById('setting-alarm-tone').value = state.alarmTone || 'chime';
    }
}

function navigateSettingsBack() {
    ['pwa', 'categories', 'recurring', 'templates', 'calendar', 'alarms', 'backup', 'guide'].forEach(k => {
        const el = document.getElementById(`settings-page-${k}`);
        if (el) el.classList.add('hidden');
    });
    document.getElementById('settings-page-root').classList.remove('hidden');
    const backBtn = document.getElementById('btn-settings-back');
    backBtn.classList.add('hidden');
    backBtn.classList.remove('inline-flex');
    document.getElementById('settings-header-title').textContent = '設定';
}

// --- A. カテゴリカスタム設定 ---
let editingCategoriesDraft = {};

function renderCategoriesSettingsForm() {
    editingCategoriesDraft = JSON.parse(JSON.stringify(state.categories));
    drawCategoriesDraftList();
}

function drawCategoriesDraftList() {
    const form = document.getElementById('settings-categories-form');
    const keys = Object.keys(editingCategoriesDraft);
    form.innerHTML = keys.map((k, idx) => {
        const cat = editingCategoriesDraft[k];
        const swatches = JEWEL_PALETTE.map(p => `
            <button type="button" onclick="selectDraftCategoryColor('${k}', '${p.hex}')"
                    class="w-6 h-6 rounded-full border-2 transition-transform ${cat.barColor === p.hex ? 'border-[#0D1B2A] scale-110' : 'border-transparent opacity-80 hover:opacity-100'}"
                    style="background-color:${p.hex}" title="${p.name}"></button>
        `).join('');

        const delBtn = keys.length > 1
            ? `<button type="button" onclick="removeDraftCategory('${k}')" class="px-2 py-1 rounded-lg text-xs font-bold text-[#DC2626] hover:bg-rose-50">削除</button>`
            : '';

        return `
            <div class="deco-surface rounded-2xl p-3.5 space-y-2.5">
                <div class="flex items-center justify-between gap-2">
                    <div class="flex items-center gap-2 flex-1 min-w-0">
                        <span class="w-3.5 h-3.5 rounded-full shrink-0" style="background-color:${cat.barColor}"></span>
                        <input type="text" value="${escapeHTML(cat.label)}"
                               oninput="editingCategoriesDraft['${k}'].label = this.value"
                               placeholder="カテゴリ名を入力"
                               class="flex-1 min-w-0 rounded-xl border border-[#E2E6ED] px-3 py-1.5 text-sm font-bold text-[#0D1B2A]">
                    </div>
                    ${delBtn}
                </div>
                <div class="flex items-center justify-between pt-1">
                    <span class="text-[11px] font-semibold text-[#415A77]">カラー ${idx + 1}</span>
                    <div class="flex items-center gap-1.5">${swatches}</div>
                </div>
            </div>
        `;
    }).join('');
}

function selectDraftCategoryColor(catKey, hex) {
    if (!editingCategoriesDraft[catKey]) return;
    editingCategoriesDraft[catKey].barColor = hex;
    drawCategoriesDraftList();
}

function addNewCustomCategory() {
    const newKey = 'cat_' + Date.now();
    const paletteItem = JEWEL_PALETTE[Object.keys(editingCategoriesDraft).length % JEWEL_PALETTE.length];
    editingCategoriesDraft[newKey] = {
        label: '新規カテゴリ',
        barColor: paletteItem.hex
    };
    drawCategoriesDraftList();
}

function removeDraftCategory(catKey) {
    if (Object.keys(editingCategoriesDraft).length <= 1) {
        showToast('最低1つのカテゴリが必要です', 'error');
        return;
    }
    delete editingCategoriesDraft[catKey];
    drawCategoriesDraftList();
}

function saveCategoryCustomizations() {
    const cleaned = {};
    Object.keys(editingCategoriesDraft).forEach(k => {
        const lbl = (editingCategoriesDraft[k].label || '').trim();
        if (lbl) {
            cleaned[k] = {
                label: lbl,
                barColor: editingCategoriesDraft[k].barColor || '#1D4ED8'
            };
        }
    });
    if (Object.keys(cleaned).length === 0) {
        showToast('カテゴリ名を入力してください', 'error');
        return;
    }
    state.categories = cleaned;
    const fallbackKey = getFirstCategoryKey();
    Object.keys(state.tasksByDate).forEach(dateStr => {
        (state.tasksByDate[dateStr] || []).forEach(t => {
            if (!state.categories[t.category]) t.category = fallbackKey;
        });
    });
    state.laterTasks.forEach(t => {
        if (!state.categories[t.category]) t.category = fallbackKey;
    });
    state.recurringRules.forEach(r => {
        if (!state.categories[r.category]) r.category = fallbackKey;
    });
    state.categoryFilter = 'all';

    saveState();
    showToast('カテゴリ設定を保存しました');
}

// --- B. 繰り返しタスク管理 ---
const PATTERN_FOLDER_META = [
    { key: 'daily', label: '毎日ルーティン' },
    { key: 'weekday', label: '平日（月〜金）' },
    { key: 'weekend', label: '週末（土日）' },
    { key: 'custom', label: '曜日指定' }
];

function toggleRecurringFolder(patternKey) {
    state.expandedRecurringFolders[patternKey] = !(state.expandedRecurringFolders[patternKey] !== false);
    saveState();
    renderRecurringSettingsList();
}

function renderRecurringSettingsList() {
    const el = document.getElementById('settings-recurring-list');
    if (state.recurringRules.length === 0) {
        el.innerHTML = `<div class="deco-surface rounded-2xl p-6 text-center text-xs text-[#415A77]">繰り返しタスクはまだ登録されていません</div>`;
        return;
    }

    const wdNames = ['日', '月', '火', '水', '木', '金', '土'];
    el.innerHTML = PATTERN_FOLDER_META.map(folder => {
        const rulesInFolder = state.recurringRules.filter(r => r.pattern === folder.key);
        if (rulesInFolder.length === 0) return '';
        const isExpanded = state.expandedRecurringFolders[folder.key] !== false;

        const itemsHtml = rulesInFolder.map(r => {
            const cat = state.categories[r.category] || Object.values(state.categories)[0] || { barColor: '#1D4ED8', label: '' };
            const tintObj = RECURRING_TINTS[r.cardTint || 'champagne'] || RECURRING_TINTS.champagne;
            const subDetail = r.pattern === 'custom'
                ? ` (${(r.weekdays || []).map(w => wdNames[w]).join('・')})`
                : '';
            const iconBadge = (r.icon && ICON_MAP[r.icon])
                ? `<span class="w-6 h-6 rounded-lg bg-white border border-[#E2E6ED] text-[#0D1B2A] flex items-center justify-center shrink-0">${renderCustomIconSvg(r.icon, 'w-3.5 h-3.5')}</span>`
                : '';

            return `
                <div class="px-4 py-3 flex items-center justify-between gap-2 bg-white">
                    <div class="flex items-center gap-2.5 min-w-0 flex-1 cursor-pointer" onclick="openRecurringModal('${r.id}')">
                        <span class="w-4 h-7 rounded-md border shrink-0" style="background-color:${tintObj.swatch}; border-color:${tintObj.border};"></span>
                        ${iconBadge}
                        <div class="min-w-0 flex-1">
                            <p class="text-sm font-bold text-[#0D1B2A] truncate">${escapeHTML(r.title)}</p>
                            <p class="text-xs text-[#415A77]">${formatMinutesToHHMM(r.startMin)} - ${formatMinutesToHHMM(r.startMin + r.durationMin)} ・ ${escapeHTML(cat.label)}${subDetail}</p>
                        </div>
                    </div>
                    <div class="flex items-center gap-2 shrink-0">
                        <button type="button" onclick="openRecurringModal('${r.id}')" class="px-2.5 py-1 rounded-lg bg-[#F8F9FB] border border-[#E2E6ED] hover:border-[#0D1B2A] text-[11px] font-bold text-[#0D1B2A]">編集</button>
                        <input type="checkbox" ${r.active ? 'checked' : ''} onchange="toggleRecurringRule('${r.id}', this.checked)" class="w-5 h-5 accent-[#0D1B2A]">
                    </div>
                </div>
            `;
        }).join('');

        return `
            <div class="deco-surface rounded-2xl overflow-hidden">
                <div onclick="toggleRecurringFolder('${folder.key}')" class="px-4 py-3 bg-[#F8F9FB] flex items-center justify-between cursor-pointer select-none">
                    <div class="flex items-center gap-2">
                        <svg class="w-4 h-4 text-[#C5A059] transition-transform ${isExpanded ? 'rotate-90' : ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>
                        <span class="text-sm font-extrabold text-[#0D1B2A]">${escapeHTML(folder.label)}</span>
                        <span class="px-2 py-0.5 rounded-md bg-white border border-[#E2E6ED] text-[11px] font-mono font-bold text-[#415A77]">${rulesInFolder.length}</span>
                    </div>
                    <span class="text-[11px] font-bold text-[#415A77]">${isExpanded ? '折りたたむ' : '展開'}</span>
                </div>
                ${isExpanded ? `<div class="divide-y divide-[#E2E6ED] border-t border-[#E2E6ED]">${itemsHtml}</div>` : ''}
            </div>
        `;
    }).join('');
}

function selectRecurringCardTint(tintKey) {
    document.getElementById('edit-rec-tint').value = tintKey;
    const tintObj = RECURRING_TINTS[tintKey] || RECURRING_TINTS.champagne;
    document.getElementById('rec-tint-name-label').textContent = tintObj.name;

    const container = document.getElementById('rec-tint-swatches');
    container.innerHTML = Object.keys(RECURRING_TINTS).map(k => {
        const item = RECURRING_TINTS[k];
        const active = k === tintKey;
        return `
            <button type="button" onclick="selectRecurringCardTint('${k}')"
                    style="background-color:${item.swatch}; border-color:${active ? '#0D1B2A' : item.border};"
                    class="h-8 rounded-xl border-2 flex items-center justify-center transition-transform ${active ? 'scale-105 shadow-xs' : 'opacity-85 hover:opacity-100'}"
                    title="${item.name}">
                ${active ? '<span class="w-2 h-2 rotate-45 bg-[#0D1B2A]"></span>' : ''}
            </button>
        `;
    }).join('');
}

function openRecurringModal(ruleId = null) {
    const existing = ruleId ? state.recurringRules.find(r => r.id === ruleId) : null;
    document.getElementById('rec-modal-heading').textContent = existing ? '繰り返しタスクを編集' : '繰り返しタスク作成';
    document.getElementById('edit-rec-id').value = existing ? existing.id : '';
    document.getElementById('edit-rec-title').value = existing ? existing.title : '';
    updateIconPreviewBox('rec', existing ? (existing.icon || '') : '');
    selectRecurringCardTint(existing ? (existing.cardTint || 'champagne') : 'champagne');

    document.getElementById('edit-rec-start').value = existing ? formatMinutesToHHMM(existing.startMin) : '08:00';
    document.getElementById('edit-rec-end').value = existing ? formatMinutesToHHMM(existing.startMin + existing.durationMin) : '08:30';
    document.getElementById('edit-rec-dur').value = existing ? String(existing.durationMin) : '30';
    populateCategorySelect('edit-rec-category', existing ? existing.category : getFirstCategoryKey());

    const pat = existing ? existing.pattern : 'daily';
    document.getElementById('edit-rec-pattern').value = pat;
    const wds = existing && Array.isArray(existing.weekdays) ? existing.weekdays : [];
    document.querySelectorAll('.rec-wd-input').forEach(cb => {
        cb.checked = wds.includes(Number(cb.value));
    });

    const delBtn = document.getElementById('btn-delete-rec');
    if (existing) delBtn.classList.remove('hidden');
    else delBtn.classList.add('hidden');

    toggleRecWeekdaysBox();
    setFormEndMode('rec', 'duration');
    document.getElementById('recurring-modal').classList.remove('hidden');
}

function closeRecurringModal() {
    document.getElementById('recurring-modal').classList.add('hidden');
}

function toggleRecWeekdaysBox() {
    const pat = document.getElementById('edit-rec-pattern').value;
    document.getElementById('rec-weekdays-box').classList.toggle('hidden', pat !== 'custom');
}

function saveRecurringModal(e) {
    e.preventDefault();
    const id = document.getElementById('edit-rec-id').value;
    const title = document.getElementById('edit-rec-title').value.trim();
    const icon = document.getElementById('edit-rec-icon').value || '';
    const cardTint = document.getElementById('edit-rec-tint').value || 'champagne';
    const startMin = parseHHMMToMinutes(document.getElementById('edit-rec-start').value);
    const durationMin = Math.max(5, Math.min(24 * 60 - startMin, parseInt(document.getElementById('edit-rec-dur').value, 10) || 30));
    const category = document.getElementById('edit-rec-category').value;
    const pattern = document.getElementById('edit-rec-pattern').value;
    const weekdays = Array.from(document.querySelectorAll('.rec-wd-input:checked')).map(cb => Number(cb.value));
    if (!title) return;

    if (id) {
        const rule = state.recurringRules.find(r => r.id === id);
        if (rule) {
            Object.assign(rule, { title, icon, cardTint, startMin, durationMin, category, pattern, weekdays });
        }
        Object.keys(state.tasksByDate).forEach(dStr => {
            (state.tasksByDate[dStr] || []).forEach(inst => {
                if (inst.recurringRuleId === id) {
                    inst.title = title;
                    inst.icon = icon;
                    inst.cardTint = cardTint;
                    inst.startMin = startMin;
                    inst.durationMin = durationMin;
                    inst.category = category;
                }
            });
        });
        showToast('繰り返しタスクを更新しました');
    } else {
        state.recurringRules.push({
            id: 'rec-' + Date.now(),
            title,
            icon,
            cardTint,
            startMin,
            durationMin,
            category,
            pattern,
            weekdays,
            active: true,
            alarm: true,
            exceptions: []
        });
        showToast('繰り返しタスクを追加しました');
    }

    state.expandedRecurringFolders[pattern] = true;
    applyRecurringRulesToDate(state.activeDate);
    saveState();
    closeRecurringModal();
    renderRecurringSettingsList();
}

function deleteCurrentRecurringModal() {
    const id = document.getElementById('edit-rec-id').value;
    if (!id) return;
    deleteRecurringRule(id);
    closeRecurringModal();
}

function toggleRecurringRule(id, active) {
    const r = state.recurringRules.find(item => item.id === id);
    if (r) r.active = active;
    if (active) applyRecurringRulesToDate(state.activeDate);
    saveState();
}

function deleteRecurringRule(id) {
    state.recurringRules = state.recurringRules.filter(item => item.id !== id);
    saveState();
    renderRecurringSettingsList();
    showToast('繰り返しルールを削除しました');
}

// --- C. テンプレート管理 ---
let tplItemsBuffer = [];

function toggleTemplateFolder(tplId) {
    state.expandedTemplateFolders[tplId] = !state.expandedTemplateFolders[tplId];
    saveState();
    renderTemplatesSettingsList();
}

function renderTemplatesSettingsList() {
    const el = document.getElementById('settings-templates-list');
    if (state.customTemplates.length === 0) {
        el.innerHTML = `<div class="deco-surface rounded-2xl p-6 text-center text-xs text-[#415A77]">テンプレートはまだありません</div>`;
        return;
    }
    el.innerHTML = state.customTemplates.map(tpl => {
        const isExpanded = Boolean(state.expandedTemplateFolders[tpl.id]);
        const itemsHtml = tpl.items.map((it, idx) => {
            const cat = state.categories[it.category] || Object.values(state.categories)[0] || { barColor: '#1D4ED8', label: '' };
            const endMin = Math.min(24 * 60, it.startMin + it.durationMin);
            const iconBadge = (it.icon && ICON_MAP[it.icon])
                ? `<span class="w-5 h-5 rounded bg-[#F8F9FB] border border-[#E2E6ED] text-[#0D1B2A] flex items-center justify-center shrink-0">${renderCustomIconSvg(it.icon, 'w-3 h-3')}</span>`
                : '';

            return `
                <div class="px-4 py-2.5 flex items-center justify-between gap-2 bg-white">
                    <div class="flex items-center gap-2.5 min-w-0 flex-1">
                        <span class="w-[3px] h-6 shrink-0" style="background-color:${cat.barColor}"></span>
                        ${iconBadge}
                        <div class="min-w-0 flex-1">
                            <p class="text-xs font-bold text-[#0D1B2A] truncate">${escapeHTML(it.title)}</p>
                            <p class="text-[11px] font-mono text-[#415A77]">${formatMinutesToHHMM(it.startMin)} 〜 ${formatMinutesToHHMM(endMin)}（${it.durationMin}分）</p>
                        </div>
                    </div>
                    <button type="button" onclick="applySingleTemplateItemToTimeline('${tpl.id}', ${idx})" class="px-2.5 py-1.5 rounded-lg bg-[#F8F9FB] border border-[#E2E6ED] hover:border-[#0D1B2A] text-[11px] font-bold text-[#0D1B2A] shrink-0 whitespace-nowrap">
                        ＋ 個別登録
                    </button>
                </div>
            `;
        }).join('');

        return `
            <div class="deco-surface rounded-2xl overflow-hidden">
                <div onclick="toggleTemplateFolder('${tpl.id}')" class="px-4 py-3 bg-[#F8F9FB] flex items-center justify-between gap-2 cursor-pointer select-none">
                    <div class="flex items-center gap-2 min-w-0 flex-1">
                        <svg class="w-4 h-4 text-[#C5A059] transition-transform shrink-0 ${isExpanded ? 'rotate-90' : ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>
                        <div class="min-w-0 flex-1">
                            <h4 class="text-sm font-extrabold text-[#0D1B2A] truncate">${escapeHTML(tpl.name)}</h4>
                            <p class="text-[11px] text-[#415A77]">${tpl.items.length}件の予定セット</p>
                        </div>
                    </div>
                    <div class="flex items-center gap-1.5 shrink-0" onclick="event.stopPropagation()">
                        <button type="button" onclick="applyCustomTemplate('${tpl.id}')" class="px-2.5 py-1.5 rounded-lg bg-[#0D1B2A] text-white border border-[#C5A059]/70 text-[11px] font-bold whitespace-nowrap">一括反映</button>
                        <button type="button" onclick="openTemplateModal('${tpl.id}')" class="px-2.5 py-1.5 rounded-lg bg-white border border-[#E2E6ED] hover:border-[#0D1B2A] text-[#0D1B2A] text-[11px] font-bold whitespace-nowrap">編集</button>
                        <button type="button" onclick="deleteCustomTemplate('${tpl.id}')" class="px-2 py-1.5 rounded-lg text-[11px] font-bold text-[#DC2626] hover:bg-rose-50 whitespace-nowrap">削除</button>
                    </div>
                </div>
                ${isExpanded ? `<div class="divide-y divide-[#E2E6ED] border-t border-[#E2E6ED]">${itemsHtml}</div>` : ''}
            </div>
        `;
    }).join('');
}

function applySingleTemplateItemToTimeline(tplId, itemIdx) {
    const tpl = state.customTemplates.find(t => t.id === tplId);
    if (!tpl || !tpl.items[itemIdx]) return;
    const it = tpl.items[itemIdx];
    ensureDayInitialized(state.activeDate);
    state.tasksByDate[state.activeDate].push({
        id: 'tpl-single-' + Date.now(),
        title: it.title,
        icon: it.icon || '',
        startMin: it.startMin,
        durationMin: it.durationMin,
        category: state.categories[it.category] ? it.category : getFirstCategoryKey(),
        completed: false,
        alarm: true,
        memo: `${tpl.name} より登録`,
        subtasks: []
    });
    saveState();
    renderHomeSummary();
    showToast(`「${it.title}」(${formatMinutesToHHMM(it.startMin)}〜${formatMinutesToHHMM(it.startMin + it.durationMin)}) を登録しました`);
}

function openTemplateModal(tplId = null) {
    const existing = tplId ? state.customTemplates.find(t => t.id === tplId) : null;
    document.getElementById('tpl-modal-heading').textContent = existing ? 'テンプレートを編集' : 'テンプレート作成';
    document.getElementById('edit-tpl-id').value = existing ? existing.id : '';
    document.getElementById('edit-tpl-name').value = existing ? existing.name : '';
    document.getElementById('tpl-item-title').value = '';
    updateIconPreviewBox('tpl', '');
    document.getElementById('edit-tpl-start').value = '09:00';
    document.getElementById('edit-tpl-dur').value = '30';
    populateCategorySelect('tpl-item-category', getFirstCategoryKey());
    tplItemsBuffer = existing ? JSON.parse(JSON.stringify(existing.items)) : [];
    setFormEndMode('tpl', 'duration');
    renderTplBufferList();
    document.getElementById('template-modal').classList.remove('hidden');
}

function closeTemplateModal() {
    document.getElementById('template-modal').classList.add('hidden');
}

function renderTplBufferList() {
    const el = document.getElementById('tpl-buffer-list');
    if (tplItemsBuffer.length === 0) {
        el.innerHTML = `<p class="text-[11px] text-[#415A77]">まだ予定が追加されていません</p>`;
        return;
    }
    el.innerHTML = tplItemsBuffer.map((it, idx) => {
        const endMin = Math.min(24 * 60, it.startMin + it.durationMin);
        return `
            <div class="flex items-center justify-between bg-white px-2.5 py-1.5 rounded-lg border border-[#E2E6ED] text-xs gap-2">
                <span class="truncate font-semibold text-[#0D1B2A]">${formatMinutesToHHMM(it.startMin)}〜${formatMinutesToHHMM(endMin)} ${escapeHTML(it.title)} (${it.durationMin}分)</span>
                <button type="button" onclick="tplItemsBuffer.splice(${idx}, 1); renderTplBufferList();" class="text-[#DC2626] font-bold px-1 shrink-0">削除</button>
            </div>
        `;
    }).join('');
}

function addTemplateBufferItem() {
    const titleInput = document.getElementById('tpl-item-title');
    const title = titleInput.value.trim();
    if (!title) {
        showToast('予定名を入力してください', 'error');
        return;
    }
    const icon = document.getElementById('tpl-item-icon').value || '';
    const startMin = parseHHMMToMinutes(document.getElementById('edit-tpl-start').value);
    const durationMin = Math.max(5, parseInt(document.getElementById('edit-tpl-dur').value, 10) || 30);
    const category = document.getElementById('tpl-item-category').value;

    tplItemsBuffer.push({ title, icon, startMin, durationMin, category });
    titleInput.value = '';
    updateIconPreviewBox('tpl', '');

    const nextStart = Math.min(23 * 60, startMin + durationMin);
    document.getElementById('edit-tpl-start').value = formatMinutesToHHMM(nextStart);
    syncFormTime('tpl');
    renderTplBufferList();
}

function saveTemplateModal(e) {
    e.preventDefault();
    const id = document.getElementById('edit-tpl-id').value;
    const name = document.getElementById('edit-tpl-name').value.trim();
    if (!name || tplItemsBuffer.length === 0) {
        showToast('セット名と1件以上の予定を入力してください', 'error');
        return;
    }

    if (id) {
        const existing = state.customTemplates.find(t => t.id === id);
        if (existing) {
            existing.name = name;
            existing.items = tplItemsBuffer;
        }
        state.expandedTemplateFolders[id] = true;
        showToast('テンプレートを更新しました');
    } else {
        const newId = 'tpl-' + Date.now();
        state.customTemplates.push({
            id: newId,
            name,
            items: tplItemsBuffer
        });
        state.expandedTemplateFolders[newId] = true;
        showToast('テンプレートを作成しました');
    }
    saveState();
    closeTemplateModal();
    renderTemplatesSettingsList();
}

function applyCustomTemplate(tplId) {
    const tpl = state.customTemplates.find(t => t.id === tplId);
    if (!tpl) return;
    ensureDayInitialized(state.activeDate);
    tpl.items.forEach((it, idx) => {
        state.tasksByDate[state.activeDate].push({
            id: `tpl-${Date.now()}-${idx}`,
            title: it.title,
            icon: it.icon || '',
            startMin: it.startMin,
            durationMin: it.durationMin,
            category: state.categories[it.category] ? it.category : getFirstCategoryKey(),
            completed: false,
            alarm: true,
            memo: `テンプレート: ${tpl.name}`,
            subtasks: []
        });
    });
    saveState();
    switchTab('timeline');
    showToast(`「${tpl.name}」の${tpl.items.length}件を反映しました`);
}

function deleteCustomTemplate(tplId) {
    state.customTemplates = state.customTemplates.filter(t => t.id !== tplId);
    delete state.expandedTemplateFolders[tplId];
    saveState();
    renderTemplatesSettingsList();
    showToast('テンプレートを削除しました');
}

// --- D. iCloud / OSカレンダー選択同期 (.ics) ---
let parsedIcsCalendarsMap = {};

function handleIcsFileUpload(e) {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    parsedIcsCalendarsMap = {};
    let processed = 0;

    files.forEach(file => {
        const reader = new FileReader();
        reader.onload = (ev) => {
            parseIcsContent(String(ev.target.result || ''), file.name.replace(/\.ics$/i, ''));
            processed++;
            if (processed === files.length) renderIcsCalendarSelector();
        };
        reader.readAsText(file);
    });
}

function parseIcsContent(icsText, fallbackCalName) {
    const calNameMatch = icsText.match(/X-WR-CALNAME:(.+)/i);
    const calName = calNameMatch ? calNameMatch[1].trim() : fallbackCalName;
    if (!parsedIcsCalendarsMap[calName]) parsedIcsCalendarsMap[calName] = [];

    const blocks = icsText.split('BEGIN:VEVENT').slice(1);
    blocks.forEach(block => {
        const summaryM = block.match(/SUMMARY:(.+)/i);
        const dtStartM = block.match(/DTSTART[^:]*:(\d{8})(?:T(\d{4}))?/i);
        const dtEndM = block.match(/DTEND[^:]*:(\d{8})(?:T(\d{4}))?/i);
        if (!summaryM || !dtStartM) return;

        const title = summaryM[1].trim();
        const ymd = dtStartM[1];
        const dateStr = `${ymd.slice(0, 4)}-${ymd.slice(4, 6)}-${ymd.slice(6, 8)}`;
        const startMin = dtStartM[2] ? (Number(dtStartM[2].slice(0, 2)) * 60 + Number(dtStartM[2].slice(2, 4))) : 9 * 60;
        const endMin = (dtEndM && dtEndM[2]) ? (Number(dtEndM[2].slice(0, 2)) * 60 + Number(dtEndM[2].slice(2, 4))) : startMin + 60;

        parsedIcsCalendarsMap[calName].push({
            title,
            dateStr,
            startMin,
            durationMin: Math.max(15, endMin - startMin)
        });
    });
}

function loadSampleIcloudCalendars() {
    const today = state.activeDate;
    parsedIcsCalendarsMap = {
        'iCloud 仕事用カレンダー': [
            { title: 'クライアント定例オンライン会議', dateStr: today, startMin: 11 * 60, durationMin: 60 },
            { title: '四半期予算レビュー', dateStr: today, startMin: 15 * 60, durationMin: 90 }
        ],
        'iCloud プライベート': [
            { title: '歯医者・定期検診', dateStr: today, startMin: 18 * 60, durationMin: 45 }
        ],
        '日本の祝日・イベント': [
            { title: '季節のメモリアル', dateStr: today, startMin: 8 * 60, durationMin: 30 }
        ]
    };
    renderIcsCalendarSelector();
    showToast('iCloudカレンダー一覧を取得しました');
}

function renderIcsCalendarSelector() {
    const area = document.getElementById('ics-calendar-selector-area');
    const box = document.getElementById('ics-calendar-checkboxes');
    const calNames = Object.keys(parsedIcsCalendarsMap);
    if (calNames.length === 0) return;

    box.innerHTML = calNames.map(name => `
        <label class="flex items-center justify-between bg-[#F8F9FB] px-3 py-2 rounded-xl border border-[#E2E6ED] text-xs font-bold cursor-pointer">
            <span class="flex items-center gap-2 text-[#0D1B2A]">
                <input type="checkbox" value="${escapeHTML(name)}" checked class="ics-cal-check w-4 h-4 accent-[#0D1B2A]">
                <span>${escapeHTML(name)}</span>
            </span>
            <span class="text-[11px] font-mono text-[#415A77]">${parsedIcsCalendarsMap[name].length}件</span>
        </label>
    `).join('');
    area.classList.remove('hidden');
}

function importSelectedIcsCalendars() {
    const selectedNames = Array.from(document.querySelectorAll('.ics-cal-check:checked')).map(cb => cb.value);
    if (selectedNames.length === 0) {
        showToast('同期するカレンダーを選択してください', 'error');
        return;
    }

    let count = 0;
    selectedNames.forEach(calName => {
        (parsedIcsCalendarsMap[calName] || []).forEach((ev, idx) => {
            ensureDayInitialized(ev.dateStr);
            state.tasksByDate[ev.dateStr].push({
                id: `ics-${Date.now()}-${count}-${idx}`,
                title: ev.title,
                icon: 'clock',
                startMin: ev.startMin,
                durationMin: ev.durationMin,
                category: calName.includes('仕事') ? getFirstCategoryKey() : (Object.keys(state.categories)[3] || getFirstCategoryKey()),
                completed: false,
                alarm: true,
                memo: `同期元: ${calName}`,
                subtasks: []
            });
            count++;
        });
    });

    saveState();
    switchTab('timeline');
    showToast(`${selectedNames.length}個のカレンダーから${count}件同期しました`);
}

function exportActiveDayToIcs() {
    const tasks = state.tasksByDate[state.activeDate] || [];
    const ymd = state.activeDate.replace(/-/g, '');
    let ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//DayFlow Pro//JP', 'X-WR-CALNAME:DayFlow Pro'];
    tasks.forEach(t => {
        const sh = String(Math.floor(t.startMin / 60)).padStart(2, '0');
        const sm = String(t.startMin % 60).padStart(2, '0');
        const endM = t.startMin + t.durationMin;
        const eh = String(Math.floor(endM / 60)).padStart(2, '0');
        const em = String(endM % 60).padStart(2, '0');
        ics.push(
            'BEGIN:VEVENT',
            `UID:${t.id}@dayflow.local`,
            `DTSTART:${ymd}T${sh}${sm}00`,
            `DTEND:${ymd}T${eh}${em}00`,
            `SUMMARY:${t.title}`,
            `DESCRIPTION:${(t.memo || '').replace(/\n/g, ' ')}`,
            'END:VEVENT'
        );
    });
    ics.push('END:VCALENDAR');

    const blob = new Blob([ics.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    triggerBlobDownload(blob, `DayFlow_${state.activeDate}.ics`);
    showToast('カレンダー(.ics)を書き出しました');
}

// --- E. アラーム音・タップ音・振動設定（3項目完全独立） ---
function updateAlarmSettings() {
    state.alarmEnabled = document.getElementById('setting-alarm-enabled').checked;
    state.alarmTone = document.getElementById('setting-alarm-tone').value;
    if (state.alarmEnabled) getAudioContext();
    saveState();
    showToast('アラーム音設定を保存しました');
}

function updateTapSoundSettings() {
    state.tapSoundEnabled = document.getElementById('setting-tap-sound-enabled').checked;
    if (state.tapSoundEnabled) {
        getAudioContext();
        playTapClickSound('selection');
    }
    saveState();
    showToast(state.tapSoundEnabled ? 'タップ音をオンにしました' : 'タップ音をオフにしました');
}

function updateHapticSettings() {
    state.hapticEnabled = document.getElementById('setting-haptic-enabled').checked;
    if (state.hapticEnabled) {
        fireSinglePhysicalPulse();
    }
    saveState();
    showToast(state.hapticEnabled ? 'タップ時の振動をオンにしました' : 'タップ時の振動をオフにしました');
}

// --- F. バックアップ・復元 ---
function exportAllDataJson() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    triggerBlobDownload(blob, `DayFlowPro_Backup_${getTodayStr()}.json`);
    showToast('バックアップJSONを保存しました');
}

function importAllDataJson(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
        try {
            const parsed = JSON.parse(String(ev.target.result || '{}'));
            if (!parsed.tasksByDate) throw new Error('Invalid format');
            state = { ...state, ...parsed, selectedTaskId: null };
            saveState();
            switchTab('timeline');
            showToast('バックアップから復元しました');
        } catch (_) {
            showToast('JSONファイルの形式が正しくありません', 'error');
        }
    };
    reader.readAsText(file);
}

function resetAllAppData() {
    localStorage.removeItem(STORAGE_KEY);
    LEGACY_STORAGE_KEYS.forEach(k => localStorage.removeItem(k));
    location.reload();
}

// =========================================================
// 17. 記録（アナリティクス＆推移グラフ）描画
// =========================================================
function setRecordChartPeriod(period) {
    state.recordPeriod = period;
    ['day', 'week', 'month'].forEach(p => {
        const btn = document.getElementById(`chart-period-${p}`);
        btn.className = p === period
            ? 'px-2.5 py-1 rounded-md bg-[#0D1B2A] text-white whitespace-nowrap'
            : 'px-2.5 py-1 rounded-md text-[#415A77] whitespace-nowrap';
    });
    renderRecordAnalytics();
}

function renderRecordAnalytics() {
    const today = getTodayStr();
    ensureDayInitialized(today);
    const todayTasks = state.tasksByDate[today] || [];
    const todayDone = todayTasks.filter(t => t.completed).length;
    const todayRate = todayTasks.length > 0 ? Math.round((todayDone / todayTasks.length) * 100) : 0;
    const todayHours = (todayTasks.reduce((acc, t) => acc + t.durationMin, 0) / 60).toFixed(1);

    let totalDoneAll = 0;
    let activeDays = 0;
    Object.values(state.tasksByDate).forEach(list => {
        const dCount = (list || []).filter(t => t.completed).length;
        totalDoneAll += dCount;
        if (dCount > 0) activeDays++;
    });

    document.getElementById('rec-stat-today-rate').textContent = `${todayRate}%`;
    document.getElementById('rec-stat-today-count').textContent = `${todayDone} / ${todayTasks.length}`;
    document.getElementById('rec-stat-total-done').textContent = `${totalDoneAll}件`;
    document.getElementById('rec-stat-today-hours').textContent = `${todayHours}h`;
    document.getElementById('record-streak-text').textContent = `${Math.max(1, activeDays)}日達成`;

    const chartEl = document.getElementById('record-bar-chart');
    const baseDate = parseDateStr(today);
    const bars = [];

    if (state.recordPeriod === 'day') {
        for (let i = 6; i >= 0; i--) {
            const d = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate() - i);
            const ds = formatDateStr(d);
            const count = (state.tasksByDate[ds] || []).filter(t => t.completed).length;
            bars.push({ label: `${d.getMonth() + 1}/${d.getDate()}`, value: count });
        }
    } else if (state.recordPeriod === 'week') {
        for (let w = 3; w >= 0; w--) {
            let sum = 0;
            for (let d = 0; d < 7; d++) {
                const dt = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate() - (w * 7 + d));
                sum += (state.tasksByDate[formatDateStr(dt)] || []).filter(t => t.completed).length;
            }
            bars.push({ label: w === 0 ? '今週' : `${w}週前`, value: sum });
        }
    } else {
        for (let m = 5; m >= 0; m--) {
            const dt = new Date(baseDate.getFullYear(), baseDate.getMonth() - m, 1);
            const prefix = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
            let sum = 0;
            Object.keys(state.tasksByDate).forEach(ds => {
                if (ds.startsWith(prefix)) sum += (state.tasksByDate[ds] || []).filter(t => t.completed).length;
            });
            bars.push({ label: `${dt.getMonth() + 1}月`, value: sum });
        }
    }

    const maxVal = Math.max(4, ...bars.map(b => b.value));
    chartEl.innerHTML = bars.map(b => {
        const heightPct = Math.round((b.value / maxVal) * 100);
        return `
            <div class="flex-1 flex flex-col items-center justify-end h-full gap-1.5">
                <span class="text-[11px] font-mono font-bold text-[#0D1B2A]">${b.value}</span>
                <div class="w-full max-w-[30px] bg-[#E2E6ED]/60 rounded-t-md flex items-end h-28 overflow-hidden">
                    <div class="w-full bg-[#0D1B2A] border-t-2 border-[#C5A059] rounded-t-md transition-all duration-500" style="height:${Math.max(4, heightPct)}%"></div>
                </div>
                <span class="text-[10px] font-bold text-[#415A77]">${b.label}</span>
            </div>
        `;
    }).join('');

    const catEl = document.getElementById('record-category-breakdown');
    const totalMins = Math.max(1, todayTasks.reduce((acc, t) => acc + t.durationMin, 0));
    catEl.innerHTML = Object.keys(state.categories).map(k => {
        const cat = state.categories[k];
        const mins = todayTasks.filter(t => t.category === k).reduce((acc, t) => acc + t.durationMin, 0);
        const pct = todayTasks.length > 0 ? Math.round((mins / totalMins) * 100) : 0;
        return `
            <div class="space-y-1">
                <div class="flex items-center justify-between text-xs">
                    <span class="flex items-center gap-2 font-bold text-[#0D1B2A]">
                        <span class="w-2.5 h-2.5 rounded-full" style="background-color:${cat.barColor}"></span>
                        ${escapeHTML(cat.label)}
                    </span>
                    <span class="font-mono font-semibold text-[#415A77]">${(mins / 60).toFixed(1)}h (${pct}%)</span>
                </div>
                <div class="w-full h-2 bg-[#E2E6ED] rounded-full overflow-hidden">
                    <div class="h-full rounded-full transition-all duration-500" style="width:${pct}%; background-color:${cat.barColor}"></div>
                </div>
            </div>
        `;
    }).join('');
}

// =========================================================
// 18. 起動初期化
// =========================================================
window.addEventListener('DOMContentLoaded', () => {
    const verBadge = document.getElementById('settings-version-badge');
    if (verBadge) verBadge.textContent = APP_VERSION;

    loadState();
    initPwaSupport();
    initAnalogClockTicks();
    updateClockAndHomeStatus(new Date());
    initTimelinePointerHandlers();
    renderFocusPomodoroUI();

    document.addEventListener('focusin', (e) => {
        const tag = (e.target && e.target.tagName) || '';
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
            const type = (e.target.type || '').toLowerCase();
            if (type !== 'checkbox' && type !== 'radio' && type !== 'file') {
                const nav = document.getElementById('bottom-nav-bar');
                if (nav) nav.classList.add('hidden');
            }
        }
    });

    document.addEventListener('focusout', () => {
        setTimeout(() => {
            const active = document.activeElement;
            const tag = (active && active.tagName) || '';
            if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
                const nav = document.getElementById('bottom-nav-bar');
                if (nav) nav.classList.remove('hidden');
            }
        }, 80);
    });

    switchTab(state.activeTab || 'home');
    requestAnimationFrame(animateClockFrame);
});