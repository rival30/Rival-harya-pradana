// Logika antarmuka Bucket Storage (dijalankan dari app/page.js)
export function start() {
/* Bucket Storage (simulasi object storage).
   Model data ala S3: setiap objek punya "key" berbentuk path.
   Key berakhiran "/" = folder, selain itu = file. Disimpan di IndexedDB browser. */
const $ = id => document.getElementById(id);
const S = { buckets: [], objs: [], cur: null, prefix: '', q: '' };
const ICON = { pdf: '📕', docx: '📝', xlsx: '📊', jpg: '🖼️', jpeg: '🖼️' };
const ALLOWED = Object.keys(ICON);
const SEED = {
  'bucket-akademik': ['Data_Mahasiswa', 'Data_Nilai', 'Kartu_Rencana_Studi', 'Transkrip_Nilai'],
  'bucket-dosen': ['Data_Dosen', 'RPS', 'Materi_Pengajaran'],
  'bucket-materi': ['Slide_Kuliah', 'Modul_Praktikum', 'Referensi'],
  'bucket-administrasi': ['Surat_Masuk', 'Surat_Keluar', 'Laporan'],
  'bucket-arsip': ['Arsip_2024', 'Arsip_2025', 'Arsip_2026']
};

/* ---------- Penyimpanan cloud (Vercel Blob lewat /api/blobs) ----------
   Bucket  = marker  "<bucket>/.keep"
   Folder  = marker  "<bucket>/<folder>/.keep"
   File    = objek   "<bucket>/<folder>/<nama-file>" */
const API = '/api/blobs';
const save = (pathname, file) => {
  const f = new FormData(); f.append('pathname', pathname); if (file) f.append('file', file);
  return fetch(API, { method: 'POST', body: f }).then(r => { if (!r.ok) throw new Error('save'); });
};
const rm = items => fetch(API, {
  method: 'DELETE', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ urls: items.map(o => o.url) })
}).then(load);
addEventListener('unhandledrejection', () => toast('Operasi gagal. Periksa koneksi dan pengaturan Vercel Blob.'));

async function seed() {
  try { if (localStorage.getItem('bs-seed')) return false; localStorage.setItem('bs-seed', '1'); } catch {}
  const jobs = [];
  for (const [b, fs] of Object.entries(SEED)) { jobs.push(save(b + '/.keep')); fs.forEach(f => jobs.push(save(`${b}/${f}/.keep`))); }
  await Promise.all(jobs); return true;
}

async function load() {
  let bl;
  try {
    const r = await fetch(API, { cache: 'no-store' });
    bl = await r.json(); if (!r.ok || !Array.isArray(bl)) throw 0;
  } catch { return toast('Tidak bisa terhubung ke Vercel Blob. Periksa BLOB_READ_WRITE_TOKEN.'); }
  if (!bl.length && await seed()) return load();
  S.buckets = []; S.objs = [];
  for (const x of bl) {
    const i = x.pathname.indexOf('/'); if (i < 0) continue;
    const b = x.pathname.slice(0, i), key = x.pathname.slice(i + 1), t = Date.parse(x.uploadedAt);
    if (key === '.keep') { S.buckets.push({ name: b, created: t, url: x.url }); continue; }
    const folder = key.endsWith('/.keep');
    S.objs.push({ id: x.pathname, bucket: b, key: folder ? key.slice(0, -4) : key, folder, size: folder ? 0 : x.size, created: t, url: x.url });
  }
  S.buckets.sort((x, y) => x.name.localeCompare(y.name));
  if (!S.buckets.some(b => b.name === S.cur)) { S.cur = S.buckets[0]?.name || null; S.prefix = ''; S.q = ''; $('q').value = ''; }
  render();
}

/* ---------- Tampilan ---------- */
const esc = s => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = n => n < 1024 ? n + ' B' : n < 1048576 ? (n / 1024).toFixed(1) + ' KB' : (n / 1048576).toFixed(1) + ' MB';
const files = b => S.objs.filter(o => o.bucket === b && !o.folder);

function render() {
  $('blist').innerHTML = S.buckets.map(b =>
    `<div class="b${b.name === S.cur ? ' on' : ''}" data-b="${b.name}">${b.name}<span>${files(b.name).length}</span></div>`
  ).join('') || '<div class="meta">Belum ada bucket.</div>';
  const tot = S.objs.reduce((s, o) => s + (o.size || 0), 0);
  $('foot').textContent = `Total terpakai: ${fmt(tot)} di ${S.buckets.length} bucket`;
  ['q', 'nf', 'up', 'dbtn'].forEach(i => $(i).disabled = !S.cur);
  $('title').textContent = S.cur || 'Belum ada bucket';
  renderList();
}

function fileRow(o, search) {
  const n = o.key.split('/').pop(), e = n.split('.').pop().toLowerCase();
  const dir = o.key.slice(0, o.key.length - n.length);
  return `<div class="row"><span>${ICON[e] || '📄'}</span>
    <div class="grow"><span class="n" data-file="${esc(o.id)}">${esc(n)}</span>${search ? `<br><a class="meta" data-open="${esc(dir)}">${esc(o.bucket + '/' + dir)}</a>` : ''}</div>
    <span class="meta">${fmt(o.size)}</span>
    <span class="meta hide">${new Date(o.created).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
    <button class="btn dng" data-del="${esc(o.id)}">Hapus</button></div>`;
}

function renderList() {
  const b = S.cur, L = $('list');
  $('drop').hidden = $('crumb').hidden = !b;
  if (!b) { L.innerHTML = '<div class="empty">Belum ada bucket. Klik “Buat bucket” untuk memulai.</div>'; return; }
  $('drop').innerHTML = `Seret file ke sini untuk mengunggah ke <b>${esc(b + '/' + S.prefix)}</b>`;
  let h = '';
  if (S.q) {
    const q = S.q.toLowerCase();
    const r = files(b).filter(o => o.key.split('/').pop().toLowerCase().includes(q));
    $('crumb').textContent = `Hasil pencarian “${S.q}” di ${b}: ${r.length} file ditemukan`;
    h = r.map(o => fileRow(o, true)).join('') || '<div class="empty">Tidak ada file yang cocok dengan kata kunci.</div>';
  } else {
    const parts = S.prefix.split('/').filter(Boolean);
    $('crumb').innerHTML = [`<a data-p="">${b}</a>`, ...parts.map((p, i) => `<a data-p="${esc(parts.slice(0, i + 1).join('/') + '/')}">${esc(p)}</a>`)].join(' / ');
    const kids = new Map(), fl = [];
    S.objs.filter(o => o.bucket === b && o.key.startsWith(S.prefix) && o.key !== S.prefix).forEach(o => {
      const rest = o.key.slice(S.prefix.length), i = rest.indexOf('/');
      if (i < 0) fl.push(o);
      else { const k = rest.slice(0, i); kids.set(k, (kids.get(k) || 0) + (o.folder ? 0 : 1)); }
    });
    h = [...kids].sort((x, y) => x[0].localeCompare(y[0])).map(([n, c]) =>
      `<div class="row"><span>📁</span><div class="grow"><span class="n" data-open="${esc(S.prefix + n + '/')}">${esc(n)}</span></div>
       <span class="meta">${c} file</span><button class="btn dng" data-delf="${esc(S.prefix + n + '/')}">Hapus</button></div>`).join('')
      + fl.sort((x, y) => x.key.localeCompare(y.key)).map(o => fileRow(o)).join('');
    h = h || '<div class="empty">Folder ini kosong. Unggah file atau buat folder baru.</div>';
  }
  L.innerHTML = h;
}

/* ---------- Dialog & notifikasi ---------- */
function ask(title, { input, ph = '', ok = 'OK', danger } = {}) {
  return new Promise(res => {
    const dlg = $('dlg'), i = $('dI');
    $('dT').textContent = title; i.hidden = !input; i.value = ''; i.placeholder = ph;
    $('dO').textContent = ok; $('dO').className = 'btn ' + (danger ? 'dngs' : 'pri');
    dlg.returnValue = ''; dlg.onclose = () => res(dlg.returnValue === 'ok' ? (input ? i.value.trim() : true) : null);
    dlg.showModal(); if (input) i.focus();
  });
}
let tt;
function toast(m) { const t = $('toast'); t.textContent = m; t.hidden = false; clearTimeout(tt); tt = setTimeout(() => t.hidden = true, 3500); }

/* ---------- Aksi ---------- */
$('nb').onclick = async () => {
  const n = await ask('Nama bucket baru', { input: 1, ph: 'contoh: bucket-praktikum', ok: 'Buat' });
  if (!n) return;
  if (!/^[a-z0-9][a-z0-9-]{2,39}$/.test(n)) return toast('Nama bucket harus 3–40 karakter: huruf kecil, angka, dan tanda hubung.');
  if (S.buckets.some(b => b.name === n)) return toast('Nama bucket sudah dipakai.');
  await save(n + '/.keep');
  S.cur = n; S.prefix = ''; S.q = ''; $('q').value = '';
  await load(); toast('Bucket dibuat.');
};

$('nf').onclick = async () => {
  const n = await ask('Nama folder baru', { input: 1, ph: 'contoh: Data_Mahasiswa', ok: 'Buat' });
  if (!n) return;
  if (/[\/\\]/.test(n)) return toast('Nama folder tidak boleh mengandung tanda / atau \\.');
  const key = S.prefix + n + '/';
  if (S.objs.some(o => o.bucket === S.cur && o.key === key)) return toast('Folder sudah ada.');
  await save(S.cur + '/' + key + '.keep');
  await load(); toast('Folder dibuat.');
};

$('dbtn').onclick = async () => {
  if (!await ask(`Hapus ${S.cur} beserta seluruh isinya?`, { ok: 'Hapus bucket', danger: 1 })) return;
  const b = S.cur, items = [...S.objs.filter(o => o.bucket === b), S.buckets.find(x => x.name === b)];
  S.cur = null; await rm(items); toast('Bucket dihapus.');
};

async function upload(list) {
  if (!S.cur) return;
  const ok = [], bad = [];
  list.forEach(f => (ALLOWED.includes(f.name.split('.').pop().toLowerCase()) && f.size < 4.4e6 ? ok : bad).push(f));
  if (ok.length) {
    toast(`Mengunggah ${ok.length} file...`);
    await Promise.all(ok.map(f => save(S.cur + '/' + S.prefix + f.name, f)));
    S.q = ''; $('q').value = ''; await load();
  }
  toast(`${ok.length} file diunggah` + (bad.length ? `, ${bad.length} ditolak (hanya PDF, DOCX, XLSX, JPG, maks 4 MB).` : '.'));
}
$('up').onclick = () => $('fi').click();
$('fi').onchange = e => { upload([...e.target.files]); e.target.value = ''; };

const dz = $('drop');
['dragenter', 'dragover'].forEach(v => dz.addEventListener(v, e => { e.preventDefault(); dz.classList.add('over'); }));
['dragleave', 'drop'].forEach(v => dz.addEventListener(v, e => { e.preventDefault(); dz.classList.remove('over'); }));
dz.addEventListener('drop', e => upload([...e.dataTransfer.files]));
addEventListener('dragover', e => e.preventDefault());
addEventListener('drop', e => e.preventDefault());

$('q').oninput = e => { S.q = e.target.value.trim(); renderList(); };

$('blist').onclick = e => {
  const t = e.target.closest('[data-b]'); if (!t) return;
  S.cur = t.dataset.b; S.prefix = ''; S.q = ''; $('q').value = ''; render();
};
$('crumb').onclick = e => { const a = e.target.closest('[data-p]'); if (a) { S.prefix = a.dataset.p; renderList(); } };

$('list').onclick = async e => {
  const t = e.target.closest('[data-open],[data-file],[data-del],[data-delf]'); if (!t) return;
  const d = t.dataset, o = S.objs.find(x => x.id === d.file || x.id === d.del);
  if (d.open !== undefined) { S.prefix = d.open; S.q = ''; $('q').value = ''; renderList(); }
  else if (d.file) window.open(o.url, '_blank', 'noopener');
  else if (d.del) { if (await ask('Hapus file ini?', { ok: 'Hapus', danger: 1 })) { await rm([o]); toast('File dihapus.'); } }
  else if (d.delf) {
    const items = S.objs.filter(x => x.bucket === S.cur && x.key.startsWith(d.delf));
    if (await ask('Hapus folder ini beserta isinya?', { ok: 'Hapus', danger: 1 })) { await rm(items); toast('Folder dihapus.'); }
  }
};

load();

}
