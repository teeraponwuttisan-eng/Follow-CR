(function () {
  'use strict';

  var STORAGE_KEY = 'cr_log_entries_v1';
  var SEQ_KEY = 'cr_log_seq_v1';

  var state = {
    entries: [],
    group: 'all',
    status: 'all',
    search: '',
    sort: 'date-desc'
  };

  // ---------------------------------------------------------------------
  // Storage
  // ---------------------------------------------------------------------
  function loadEntries() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      console.error('Failed to load CR entries', e);
      return [];
    }
  }

  function saveEntries() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.entries));
  }

  function nextCrNo(dateStr) {
    var year = (dateStr ? new Date(dateStr) : new Date()).getFullYear();
    var seqMap = {};
    try { seqMap = JSON.parse(localStorage.getItem(SEQ_KEY)) || {}; } catch (e) { seqMap = {}; }
    var current = (seqMap[year] || 0) + 1;
    seqMap[year] = current;
    localStorage.setItem(SEQ_KEY, JSON.stringify(seqMap));
    return 'CR-' + year + '-' + String(current).padStart(4, '0');
  }

  // ---------------------------------------------------------------------
  // DOM refs
  // ---------------------------------------------------------------------
  var $ = function (id) { return document.getElementById(id); };
  var tableBody = $('crTableBody');
  var emptyState = $('emptyState');
  var statsEl = $('stats');
  var overlay = $('overlay');
  var panel = $('panel');
  var form = $('crForm');
  var panelTitle = $('panelTitle');
  var btnDelete = $('btnDelete');

  var STATUS_META = {
    'Open': { cls: 'status-open', label: 'Open' },
    'In Progress': { cls: 'status-progress', label: 'In Progress' },
    'On Hold': { cls: 'status-hold', label: 'On Hold' },
    'Done': { cls: 'status-done', label: 'Done' },
    'Rejected': { cls: 'status-rejected', label: 'Rejected' }
  };
  var PRIORITY_ORDER = { 'Urgent': 0, 'High': 1, 'Medium': 2, 'Low': 3 };

  // ---------------------------------------------------------------------
  // Rendering
  // ---------------------------------------------------------------------
  function groupClass(group) {
    return group === 'Component Part' ? 'group-component' : 'group-outsource';
  }

  function priorityClass(p) {
    return 'pri-' + (p || 'Medium').toLowerCase();
  }

  function fmtDate(d) {
    if (!d) return '—';
    return d;
  }

  function isOverdue(entry) {
    if (!entry.due || entry.status === 'Done' || entry.status === 'Rejected') return false;
    return entry.due < todayStr();
  }

  function todayStr() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function escapeHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function getFiltered() {
    var list = state.entries.slice();

    if (state.group !== 'all') {
      list = list.filter(function (e) { return e.group === state.group; });
    }
    if (state.status !== 'all') {
      list = list.filter(function (e) { return e.status === state.status; });
    }
    if (state.search.trim()) {
      var q = state.search.trim().toLowerCase();
      list = list.filter(function (e) {
        return (e.crNo || '').toLowerCase().indexOf(q) > -1 ||
               (e.title || '').toLowerCase().indexOf(q) > -1 ||
               (e.requester || '').toLowerCase().indexOf(q) > -1 ||
               (e.owner || '').toLowerCase().indexOf(q) > -1;
      });
    }

    list.sort(function (a, b) {
      switch (state.sort) {
        case 'date-asc': return (a.date || '').localeCompare(b.date || '');
        case 'due-asc':
          if (!a.due) return 1;
          if (!b.due) return -1;
          return a.due.localeCompare(b.due);
        case 'priority':
          return (PRIORITY_ORDER[a.priority] ?? 2) - (PRIORITY_ORDER[b.priority] ?? 2);
        case 'date-desc':
        default: return (b.date || '').localeCompare(a.date || '');
      }
    });

    return list;
  }

  function render() {
    renderStats();
    var list = getFiltered();

    tableBody.innerHTML = '';
    emptyState.hidden = list.length !== 0;

    list.forEach(function (entry) {
      var tr = document.createElement('tr');
      tr.dataset.id = entry.id;

      var statusMeta = STATUS_META[entry.status] || STATUS_META['Open'];
      var overdue = isOverdue(entry);

      tr.innerHTML =
        '<td class="id-cell ' + groupClass(entry.group) + '"><span class="mobile-label">เลขที่ CR</span><span><span class="id-dot"></span>' + escapeHtml(entry.crNo) + '</span></td>' +
        '<td><span class="mobile-label">กลุ่มงาน</span><span class="pill group-pill ' + groupClass(entry.group) + '">' + escapeHtml(entry.group) + '</span></td>' +
        '<td class="title-cell"><span class="cr-title-text">' + escapeHtml(entry.title) + '</span>' +
          (entry.description ? '<span class="cr-desc-preview">' + escapeHtml(entry.description) + '</span>' : '') +
        '</td>' +
        '<td><span class="mobile-label">ผู้ร้องขอ</span><span>' + escapeHtml(entry.requester || '—') + '</span></td>' +
        '<td><span class="mobile-label">ผู้รับผิดชอบ</span><span>' + escapeHtml(entry.owner || '—') + '</span></td>' +
        '<td><span class="mobile-label">ความสำคัญ</span><span class="priority-dot ' + priorityClass(entry.priority) + '">' + escapeHtml(entry.priority || 'Medium') + '</span></td>' +
        '<td><span class="mobile-label">ครบกำหนด</span><span class="due-cell' + (overdue ? ' overdue' : '') + '">' + fmtDate(entry.due) + (overdue ? ' ⚠' : '') + '</span></td>' +
        '<td><span class="mobile-label">สถานะ</span><span class="pill status-pill ' + statusMeta.cls + '">' + statusMeta.label + '</span></td>' +
        '<td class="row-actions"><button type="button" class="icon-btn btn-edit" aria-label="แก้ไข"><svg width="15" height="15" viewBox="0 0 24 24" fill="none"><path d="M12 20h9" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4L16.5 3.5z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button></td>';

      tr.addEventListener('click', function () { openPanel(entry.id); });
      tableBody.appendChild(tr);
    });
  }

  function renderStats() {
    var total = state.entries.length;
    var open = state.entries.filter(function (e) { return e.status === 'Open'; }).length;
    var inProgress = state.entries.filter(function (e) { return e.status === 'In Progress'; }).length;
    var done = state.entries.filter(function (e) { return e.status === 'Done'; }).length;
    var overdue = state.entries.filter(isOverdue).length;

    statsEl.innerHTML = [
      ['ทั้งหมด', total],
      ['Open', open],
      ['In Progress', inProgress],
      ['Done', done],
      ['เกินกำหนด', overdue]
    ].map(function (s) {
      return '<div class="stat"><div class="stat-value">' + s[1] + '</div><div class="stat-label">' + s[0] + '</div></div>';
    }).join('');
  }

  // ---------------------------------------------------------------------
  // Toast + confirm dialog (replace native alert/confirm for a nicer feel)
  // ---------------------------------------------------------------------
  var toastEl = $('toast');
  var toastTimer = null;

  function showToast(message) {
    toastEl.textContent = message;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.hidden = true; }, 2400);
  }

  var confirmOverlay = $('confirmOverlay');
  var confirmDialogEl = $('confirmDialog');
  var confirmMessageEl = $('confirmMessage');
  var confirmOkBtn = $('confirmOk');
  var confirmCancelBtn = $('confirmCancel');
  var pendingConfirmAction = null;

  function askConfirm(message, onConfirm) {
    confirmMessageEl.textContent = message;
    pendingConfirmAction = onConfirm;
    confirmOverlay.hidden = false;
    confirmDialogEl.hidden = false;
  }

  function closeConfirm() {
    confirmOverlay.hidden = true;
    confirmDialogEl.hidden = true;
    pendingConfirmAction = null;
  }

  confirmOkBtn.addEventListener('click', function () {
    var action = pendingConfirmAction;
    closeConfirm();
    if (action) action();
  });
  confirmCancelBtn.addEventListener('click', closeConfirm);
  confirmOverlay.addEventListener('click', closeConfirm);

  // ---------------------------------------------------------------------
  // Panel (add / edit)
  // ---------------------------------------------------------------------
  function openPanel(id) {
    form.reset();
    var entry = id ? state.entries.find(function (e) { return e.id === id; }) : null;

    $('crId').value = entry ? entry.id : '';
    panelTitle.textContent = entry ? 'Edit Change Request' : 'New Change Request';
    btnDelete.hidden = !entry;

    if (entry) {
      $('crNo').value = entry.crNo;
      $('crGroup').value = entry.group;
      $('crDate').value = entry.date;
      $('crTitle').value = entry.title;
      $('crRequester').value = entry.requester || '';
      $('crOwner').value = entry.owner || '';
      $('crPriority').value = entry.priority || 'Medium';
      $('crDue').value = entry.due || '';
      $('crStatus').value = entry.status || 'Open';
      $('crDesc').value = entry.description || '';
      $('crLink').value = entry.link || '';
      $('crNote').value = entry.note || '';
    } else {
      var today = todayStr();
      $('crNo').value = '(จะสร้างอัตโนมัติเมื่อบันทึก)';
      $('crDate').value = today;
      $('crGroup').value = state.group !== 'all' ? state.group : 'Component Part';
      $('crStatus').value = 'Open';
      $('crPriority').value = 'Medium';
    }

    overlay.hidden = false;
    panel.hidden = false;
    panel.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    setTimeout(function () { $('crTitle').focus(); }, 0);
  }

  function closePanel() {
    overlay.hidden = true;
    panel.hidden = true;
    panel.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  function handleSubmit(e) {
    e.preventDefault();
    var id = $('crId').value;
    var dateVal = $('crDate').value;

    if (id) {
      var entry = state.entries.find(function (x) { return x.id === id; });
      entry.group = $('crGroup').value;
      entry.date = dateVal;
      entry.title = $('crTitle').value.trim();
      entry.requester = $('crRequester').value.trim();
      entry.owner = $('crOwner').value.trim();
      entry.priority = $('crPriority').value;
      entry.due = $('crDue').value;
      entry.status = $('crStatus').value;
      entry.description = $('crDesc').value.trim();
      entry.link = $('crLink').value.trim();
      entry.note = $('crNote').value.trim();
    } else {
      var newEntry = {
        id: 'id_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8),
        crNo: nextCrNo(dateVal),
        group: $('crGroup').value,
        date: dateVal,
        title: $('crTitle').value.trim(),
        requester: $('crRequester').value.trim(),
        owner: $('crOwner').value.trim(),
        priority: $('crPriority').value,
        due: $('crDue').value,
        status: $('crStatus').value,
        description: $('crDesc').value.trim(),
        link: $('crLink').value.trim(),
        note: $('crNote').value.trim()
      };
      state.entries.push(newEntry);
    }

    saveEntries();
    closePanel();
    render();
    showToast(id ? 'บันทึกการแก้ไขแล้ว' : 'เพิ่มรายการ CR แล้ว');
  }

  function handleDelete() {
    var id = $('crId').value;
    if (!id) return;
    askConfirm('ลบรายการ CR นี้ใช่หรือไม่? การลบไม่สามารถย้อนกลับได้', function () {
      state.entries = state.entries.filter(function (e) { return e.id !== id; });
      saveEntries();
      closePanel();
      render();
      showToast('ลบรายการแล้ว');
    });
  }

  // ---------------------------------------------------------------------
  // CSV export
  // ---------------------------------------------------------------------
  function exportCsv() {
    var cols = ['crNo', 'group', 'date', 'title', 'requester', 'owner', 'priority', 'due', 'status', 'description', 'link', 'note'];
    var header = ['CR No', 'Group', 'Date', 'Title', 'Requester', 'Owner', 'Priority', 'Due', 'Status', 'Description', 'Link', 'Note'];
    var rows = getFiltered().map(function (e) {
      return cols.map(function (c) {
        var v = e[c] == null ? '' : String(e[c]);
        if (v.indexOf(',') > -1 || v.indexOf('"') > -1 || v.indexOf('\n') > -1) {
          v = '"' + v.replace(/"/g, '""') + '"';
        }
        return v;
      }).join(',');
    });
    var csv = [header.join(','), rows.join('\n')].join('\n');
    var blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'cr-log-' + todayStr() + '.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('ส่งออก CSV แล้ว');
  }

  // ---------------------------------------------------------------------
  // Wire up events
  // ---------------------------------------------------------------------
  function init() {
    state.entries = loadEntries();

    $('btnNew').addEventListener('click', function () { openPanel(null); });
    $('btnClose').addEventListener('click', closePanel);
    $('btnCancel').addEventListener('click', closePanel);
    $('btnDelete').addEventListener('click', handleDelete);
    overlay.addEventListener('click', closePanel);
    form.addEventListener('submit', handleSubmit);
    $('btnExport').addEventListener('click', exportCsv);

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        if (!confirmDialogEl.hidden) { closeConfirm(); return; }
        if (!panel.hidden) closePanel();
      }
      var typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
      if (!typing && e.key.toLowerCase() === 'n' && panel.hidden) {
        e.preventDefault();
        openPanel(null);
      }
    });

    document.getElementById('groupTabs').addEventListener('click', function (e) {
      var btn = e.target.closest('.tab');
      if (!btn) return;
      document.querySelectorAll('.tab').forEach(function (t) {
        t.classList.remove('active');
        t.setAttribute('aria-selected', 'false');
      });
      btn.classList.add('active');
      btn.setAttribute('aria-selected', 'true');
      state.group = btn.dataset.group;
      render();
    });

    $('searchInput').addEventListener('input', function (e) {
      state.search = e.target.value;
      render();
    });
    $('statusFilter').addEventListener('change', function (e) {
      state.status = e.target.value;
      render();
    });
    $('sortFilter').addEventListener('change', function (e) {
      state.sort = e.target.value;
      render();
    });

    render();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
