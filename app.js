const STORAGE_KEY = 'starlite_followup_reports_v1';

let rawData = Array.isArray(window.MONITORING_DATA) ? window.MONITORING_DATA : [];
let reportsMap = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
let currentView = 'suspend';
let selectedRecord = null;
let photoBuffers = { chat: null, selfie: null, rumah: null };

function getRecordKey(rec) {
  return `${rec.stasiun}__${rec.id}__${rec.nama}`;
}

function getMergedData() {
  return rawData.map((r) => {
    const key = getRecordKey(r);
    const saved = reportsMap[key];
    if (saved) {
      return {
        ...r,
        status_fu: saved.status_fu,
        remark: saved.remark,
        reported: true,
        reported_at: saved.reported_at,
        fu_ke: saved.fu_ke || r.fu_ke || 1,
      };
    }
    const isReported = r.status_fu && r.status_fu.toLowerCase() !== 'belum dilaporkan' && r.status_fu !== '-';
    return {
      ...r,
      reported: isReported,
      fu_ke: r.fu_ke || 1,
    };
  });
}

function filterByView(data, view) {
  if (view === 'suspend') {
    return data.filter((r) => r.status_pelanggan.includes('ISOLIR') || r.status_pelanggan.includes('SUSPEND') || (!r.status_pelanggan.includes('DISMANTLE') && !r.status_pelanggan.includes('AKTIF')));
  }
  if (view === 'rtd') {
    return data.filter((r) => r.status_pelanggan.includes('RTD') || r.status_fu.toLowerCase().includes('tidak lanjut'));
  }
  if (view === 'dismantled') {
    return data.filter((r) => r.status_pelanggan.includes('DISMANTLE') || r.status_fu.toLowerCase().includes('dismantle'));
  }
  if (view === 'hasil') {
    return data.filter((r) => r.reported);
  }
  return data;
}

function populateStations() {
  const select = document.getElementById('stationFilter');
  const stations = [...new Set(rawData.map((r) => r.stasiun))].sort();
  stations.forEach((st) => {
    const opt = document.createElement('option');
    opt.value = st;
    opt.textContent = `Stasiun ${st}`;
    select.appendChild(opt);
  });
}

function updateBadges(all) {
  document.getElementById('badge-suspend').textContent = filterByView(all, 'suspend').length;
  document.getElementById('badge-rtd').textContent = filterByView(all, 'rtd').length;
  document.getElementById('badge-dismantled').textContent = filterByView(all, 'dismantled').length;
  const pendingCount = all.filter((r) => !r.reported).length;
  document.getElementById('notifCount').textContent = pendingCount;
}

function render() {
  const all = getMergedData();
  updateBadges(all);

  const station = document.getElementById('stationFilter').value;
  const query = document.getElementById('searchInput').value.trim().toLowerCase();

  let list = filterByView(all, currentView);
  if (station !== 'ALL') {
    list = list.filter((r) => r.stasiun === station);
  }

  // Update KPI before text search
  const doneCount = list.filter((r) => r.reported).length;
  const pendingCount = list.length - doneCount;
  document.getElementById('kpiTotal').textContent = list.length;
  document.getElementById('kpiDone').textContent = doneCount;
  document.getElementById('kpiPending').textContent = pendingCount;

  const titleMap = {
    summary: 'Dashboard Summary',
    suspend: 'Follow up Suspend',
    rtd: 'Follow up Ready to Dismantle',
    dismantled: 'Follow up Dismantled',
    hasil: 'Hasil Follow Up',
    all: 'Semua Data Pelanggan',
  };
  document.getElementById('pageTitle').textContent = titleMap[currentView] || 'Follow up Pelanggan';
  document.getElementById('pageSubtitle').textContent = station === 'ALL' ? 'Semua Stasiun' : `Stasiun ${station}`;

  if (query) {
    list = list.filter((r) =>
      r.nama.toLowerCase().includes(query) ||
      r.id.toLowerCase().includes(query) ||
      r.hp.toLowerCase().includes(query)
    );
  }

  const container = document.getElementById('customerList');
  container.innerHTML = '';

  if (list.length === 0) {
    container.innerHTML = '<div class="customer-card" style="justify-content:center;color:#64748b;">Tidak ada data pelanggan untuk filter ini.</div>';
    return;
  }

  list.forEach((rec) => {
    const card = document.createElement('div');
    card.className = 'customer-card';
    const statusClass = rec.reported ? 'status-done' : 'status-pending';
    const statusText = rec.reported ? rec.status_fu : 'Belum dilaporkan';
    card.innerHTML = `
      <div>
        <div class="customer-name">${escapeHtml(rec.nama)}</div>
        <div class="customer-meta">
          ${escapeHtml(rec.id)} · ${escapeHtml(rec.stasiun)} · Isolir: ${escapeHtml(rec.tanggal_isolir)} · HP: ${escapeHtml(rec.hp)}
        </div>
      </div>
      <div class="customer-right">
        <div class="status-badge ${statusClass}">${escapeHtml(statusText)}</div>
        <div class="fu-sub">Follow up ke-${rec.fu_ke || 1}</div>
      </div>
    `;
    card.addEventListener('click', () => openModal(rec));
    container.appendChild(card);
  });
}

function escapeHtml(str) {
  return String(str || '').replace(/[&<>"']/g, (m) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[m]));
}

function openModal(rec) {
  selectedRecord = rec;
  photoBuffers = { chat: null, selfie: null, rumah: null };

  document.getElementById('modalCustomerName').textContent = rec.nama;
  document.getElementById('modalKode').textContent = rec.id;
  const hpEl = document.getElementById('modalHp');
  hpEl.textContent = rec.hp;
  const cleanPhone = rec.hp.replace(/\D/g, '');
  hpEl.href = cleanPhone ? `https://wa.me/${cleanPhone}` : '#';
  document.getElementById('modalStasiun').textContent = rec.stasiun;
  document.getElementById('modalStatusPel').textContent = rec.status_pelanggan || 'SUSPEND';
  document.getElementById('modalTglIsolir').textContent = rec.tanggal_isolir || '-';
  document.getElementById('modalPetugas').textContent = rec.petugas || '-';
  document.getElementById('modalFuBanner').textContent = `Follow up ke-${rec.fu_ke || 1}`;

  document.getElementById('statusHasil').value = rec.reported ? rec.status_fu : '';
  document.getElementById('remarkHasil').value = rec.remark || '';

  ['Chat', 'Selfie', 'Rumah'].forEach((k) => {
    const img = document.getElementById(`preview${k}`);
    img.src = '';
    img.classList.remove('has-img');
    document.getElementById(`input${k}`).value = '';
  });

  document.getElementById('modalOverlay').classList.add('open');
}

function closeModal() {
  document.getElementById('modalOverlay').classList.remove('open');
  selectedRecord = null;
}

function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 3000);
}

// Handle photo preview & automatic timestamp + GPS watermark for selfie/rumah
function handlePhotoInput(inputId, previewId, key, withWatermark) {
  const input = document.getElementById(inputId);
  const preview = document.getElementById(previewId);

  input.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      if (!withWatermark) {
        preview.src = ev.target.result;
        preview.classList.add('has-img');
        photoBuffers[key] = ev.target.result;
        return;
      }

      const drawWatermark = (coordText) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const maxW = 1024;
          const scale = img.width > maxW ? maxW / img.width : 1;
          canvas.width = img.width * scale;
          canvas.height = img.height * scale;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

          const now = new Date().toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'medium' });
          const barH = 54;
          ctx.fillStyle = 'rgba(0,0,0,0.55)';
          ctx.fillRect(0, canvas.height - barH, canvas.width, barH);
          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 16px Inter, sans-serif';
          ctx.fillText(`${now} | ${coordText}`, 14, canvas.height - 20);

          const outUrl = canvas.toDataURL('image/jpeg', 0.85);
          preview.src = outUrl;
          preview.classList.add('has-img');
          photoBuffers[key] = outUrl;
        };
        img.src = ev.target.result;
      };

      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (pos) => drawWatermark(`${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)}`),
          () => drawWatermark('Lokasi tidak aktif'),
          { timeout: 3000 }
        );
      } else {
        drawWatermark('GPS tidak didukung');
      }
    };
    reader.readAsDataURL(file);
  });
}

function downloadCsv() {
  const all = getMergedData();
  const station = document.getElementById('stationFilter').value;
  let rows = filterByView(all, currentView);
  if (station !== 'ALL') rows = rows.filter((r) => r.stasiun === station);

  const headers = ['Kode Pelanggan', 'Nama Pelanggan', 'Nomor HP', 'Stasiun', 'Tanggal Isolir', 'Status Pelanggan', 'Petugas', 'Status Follow Up', 'Remark'];
  const csvLines = [headers.join(',')];
  rows.forEach((r) => {
    const line = [
      r.id, r.nama, r.hp, r.stasiun, r.tanggal_isolir, r.status_pelanggan, r.petugas, r.status_fu, r.remark
    ].map((v) => `"${String(v || '').replace(/"/g, '""')}"`).join(',');
    csvLines.push(line);
  });

  const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `FollowUp_${station}_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

// Init events
document.addEventListener('DOMContentLoaded', () => {
  populateStations();
  render();

  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.nav-item').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      currentView = btn.dataset.view;
      document.getElementById('sidebar').classList.remove('open');
      render();
    });
  });

  document.getElementById('mobileMenuBtn').addEventListener('click', () => {
    document.getElementById('sidebar').classList.toggle('open');
  });

  document.getElementById('stationFilter').addEventListener('change', render);
  document.getElementById('searchInput').addEventListener('input', render);
  document.getElementById('btnReload').addEventListener('click', () => {
    render();
    showToast('Data diperbarui');
  });
  document.getElementById('btnDownloadExcel').addEventListener('click', downloadCsv);

  document.getElementById('btnCloseModal').addEventListener('click', closeModal);
  document.getElementById('btnCancelModal').addEventListener('click', closeModal);
  document.getElementById('modalOverlay').addEventListener('click', (e) => {
    if (e.target.id === 'modalOverlay') closeModal();
  });

  handlePhotoInput('inputChat', 'previewChat', 'chat', false);
  handlePhotoInput('inputSelfie', 'previewSelfie', 'selfie', true);
  handlePhotoInput('inputRumah', 'previewRumah', 'rumah', true);

  document.getElementById('followUpForm').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!selectedRecord) return;
    if (!photoBuffers.chat) {
      showToast('Screenshot chat wajib diunggah!');
      return;
    }
    const statusFu = document.getElementById('statusHasil').value;
    const remark = document.getElementById('remarkHasil').value.trim();

    const key = getRecordKey(selectedRecord);
    reportsMap[key] = {
      status_fu: statusFu,
      remark,
      reported_at: new Date().toISOString(),
      fu_ke: selectedRecord.fu_ke || 1,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(reportsMap));
    closeModal();
    render();
    showToast(`Laporan follow up ${selectedRecord.nama} berhasil disimpan!`);
  });
});
