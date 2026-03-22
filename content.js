// ============================================================
//  QuickNote — Content Script
//  Xử lý: bôi đen → tooltip → dịch → lưu vào Notion
// ============================================================

(function () {
  'use strict';

  // Tránh inject nhiều lần (quan trọng với SPA như Facebook/YouTube)
  if (window.__quicknoteLoaded) return;
  window.__quicknoteLoaded = true;

  let tooltip = null;
  let currentSelection = '';
  let currentTranslation = '';
  let selectionRect = null;
  let hideTimer = null;
  let lastText = '';

  // ── Lắng nghe sự kiện bôi đen ──────────────────────────
  // Dùng capture phase (true) để bắt event trước khi Facebook/YouTube chặn
  function onMouseUp(e) {
    if (e.target.closest?.('#quicknote-tooltip') || e.target.closest?.('#quicknote-modal-overlay')) return;
    setTimeout(() => checkSelection(e), 50);
  }

  function onKeyUp(e) {
    if (e.key === 'Escape') { hideTooltip(); return; }
    if (e.shiftKey) setTimeout(() => checkSelection(e), 50);
  }

  function checkSelection(e) {
    let text = '';
    let selection = null;

    // 1. Standard window.getSelection()
    selection = window.getSelection();
    text = selection?.toString().trim() || '';

    // 2. Fallback cho input/textarea
    if (!text && document.activeElement) {
      const el = document.activeElement;
      if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
        text = el.value.substring(el.selectionStart, el.selectionEnd).trim();
      }
    }

    if (text && text.length > 0 && text.length <= 500) {
      if (text === lastText && tooltip) return; // Không re-render nếu cùng text
      lastText = text;
      currentSelection = text;

      // Lấy vị trí bounding rect
      try {
        if (selection && selection.rangeCount > 0) {
          selectionRect = selection.getRangeAt(0).getBoundingClientRect();
        } else if (e?.clientX) {
          selectionRect = { top: e.clientY, bottom: e.clientY, left: e.clientX, right: e.clientX };
        }
      } catch {
        if (e?.clientX) selectionRect = { top: e.clientY, bottom: e.clientY, left: e.clientX, right: e.clientX };
      }

      if (selectionRect) showTooltip(text);

    } else if (text.length === 0) {
      if (!e?.target?.closest?.('#quicknote-tooltip')) {
        hideTooltip();
        lastText = '';
      }
    }
  }

  // Bind capture phase trên cả document lẫn window
  document.addEventListener('mouseup', onMouseUp, true);
  window.addEventListener('mouseup', onMouseUp, true);
  document.addEventListener('keyup', onKeyUp, true);

  document.addEventListener('mousedown', (e) => {
    if (!e.target.closest?.('#quicknote-tooltip') && !e.target.closest?.('#quicknote-modal-overlay')) {
      if (tooltip && !tooltip.contains(e.target)) hideTooltip();
    }
  }, true);

  window.addEventListener('scroll', () => {
    if (tooltip) { clearTimeout(hideTimer); hideTimer = setTimeout(() => hideTooltip(), 300); }
  }, { passive: true });

  // ── Hiển thị Tooltip ──────────────────────────────────
  function showTooltip(text) {
    hideTooltip(true);

    tooltip = document.createElement('div');
    tooltip.id = 'quicknote-tooltip';

    // Shadow DOM: CSS của tooltip không bị trang web ghi đè
    const shadow = tooltip.attachShadow({ mode: 'open' });
    shadow.innerHTML = buildShadowHTML(text);

    const container = document.body || document.documentElement;
    container.appendChild(tooltip);
    positionTooltip();

    shadow.querySelector('#quicknote-save-btn').addEventListener('click', () => showPlatformModal());
    shadow.querySelector('#quicknote-close-btn').addEventListener('click', () => hideTooltip());

    translateText(text);
  }

  function buildShadowHTML(text) {
    const preview = text.length > 40 ? text.slice(0, 40) + '…' : text;
    return `
      <style>
        * { box-sizing: border-box; margin: 0; padding: 0; }
        :host {
          position: fixed !important;
          z-index: 2147483647 !important;
          font-family: -apple-system, 'Segoe UI', system-ui, sans-serif !important;
          pointer-events: auto !important;
          animation: qn-in 0.18s cubic-bezier(0.16,1,0.3,1);
        }
        @keyframes qn-in {
          from { opacity:0; transform:translateY(6px) scale(0.97); }
          to   { opacity:1; transform:translateY(0) scale(1); }
        }
        #card {
          background: #1a1a2e;
          border: 1px solid rgba(255,255,255,0.1);
          border-radius: 12px;
          box-shadow: 0 8px 32px rgba(0,0,0,0.45), 0 2px 8px rgba(0,0,0,0.3);
          min-width: 220px; max-width: 320px; overflow: hidden;
        }
        #header {
          display: flex; align-items: center; gap: 6px;
          padding: 10px 12px 6px;
          border-bottom: 1px solid rgba(255,255,255,0.07);
        }
        #logo { width:16px; height:16px; background:linear-gradient(135deg,#7c6ff7,#4ecdc4); border-radius:4px; flex-shrink:0; }
        #label { font-size:10px; font-weight:700; letter-spacing:0.08em; text-transform:uppercase; color:#7c6ff7; }
        #original { padding:8px 12px 4px; font-size:12px; color:rgba(255,255,255,0.45); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
        #translation { padding:4px 12px 10px; font-size:14px; font-weight:500; color:#f0f0f0; line-height:1.5; min-height:24px; }
        #translation.loading { color:rgba(255,255,255,0.3); font-style:italic; font-size:12px; }
        #actions { padding:0 10px 10px; display:flex; gap:6px; }
        #quicknote-save-btn {
          flex:1; background:linear-gradient(135deg,#7c6ff7,#5b54d4); color:white;
          border:none; border-radius:8px; padding:8px 12px; font-size:12px;
          font-weight:600; cursor:pointer; display:flex; align-items:center;
          justify-content:center; gap:6px; transition:all 0.15s; font-family:inherit;
        }
        #quicknote-save-btn:hover { background:linear-gradient(135deg,#8d82f8,#6b60e5); transform:translateY(-1px); box-shadow:0 4px 12px rgba(124,111,247,0.4); }
        #quicknote-close-btn { background:rgba(255,255,255,0.07); color:rgba(255,255,255,0.5); border:none; border-radius:8px; padding:8px 10px; font-size:13px; cursor:pointer; transition:all 0.15s; font-family:inherit; }
        #quicknote-close-btn:hover { background:rgba(255,255,255,0.12); color:rgba(255,255,255,0.8); }
      </style>
      <div id="card">
        <div id="header"><div id="logo"></div><span id="label">QuickNote</span></div>
        <div id="original">${escapeHtml(preview)}</div>
        <div id="translation" class="loading">Đang dịch…</div>
        <div id="actions">
          <button id="quicknote-save-btn"><span>＋</span> Add to Notes</button>
          <button id="quicknote-close-btn">✕</button>
        </div>
      </div>
    `;
  }

  function positionTooltip() {
    if (!tooltip || !selectionRect) return;
    const margin = 10;
    const tipW = 260; const tipH = 160;
    let top = (selectionRect.bottom || 0) + margin;
    let left = (selectionRect.left || 0);
    if (left + tipW > window.innerWidth - margin) left = window.innerWidth - tipW - margin;
    if (left < margin) left = margin;
    if ((selectionRect.bottom || 0) + tipH + margin > window.innerHeight) top = (selectionRect.top || 0) - tipH - margin;
    if (top < margin) top = margin;
    tooltip.style.cssText = `position:fixed!important;top:${top}px!important;left:${left}px!important;z-index:2147483647!important;pointer-events:auto!important;`;
  }

  function hideTooltip(keepTranslation = false) {
    if (tooltip) { tooltip.remove(); tooltip = null; }
    if (!keepTranslation) { currentTranslation = ''; lastText = ''; }
  }

  // ── Dịch ─────────────────────────────────────────────
  function detectSourceLang(text) {
    if (/[àáạảãăắặẳẵâấậẩẫèéẹẻẽêếệểễìíịỉĩòóọỏõôốộổỗơớợởỡùúụủũưứựửữỳýỵỷỹđ]/i.test(text)) return 'vi';
    if (/[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff]/.test(text)) return 'ja';
    if (/[\uac00-\ud7af]/.test(text)) return 'ko';
    if (/[\u4e00-\u9fff]/.test(text)) return 'zh';
    if (/[àâäéèêëîïôùûüçœæß]/i.test(text)) return 'fr';
    return 'en';
  }

  async function translateText(text) {
    if (!chrome.runtime?.id) { setTranslation(text); currentTranslation = text; return; }
    const settings = await getSettings();
    const targetLang = settings.targetLang || 'vi';
    const sourceLang = detectSourceLang(text);
    const target = sourceLang === targetLang ? 'en' : targetLang;

    try {
      const translated = await translateWithGoogle(text, sourceLang, target);
      if (translated && translated !== text) { currentTranslation = translated; setTranslation(translated); }
      else { currentTranslation = text; setTranslation(text); }
    } catch {
      // Fallback: gọi qua background script nếu bị CSP chặn
      try {
        const response = await chrome.runtime.sendMessage({ type: 'TRANSLATE', payload: { text, sourceLang, target } });
        if (response?.success && response.translated) { currentTranslation = response.translated; setTranslation(response.translated); }
        else { currentTranslation = text; setTranslation(text); }
      } catch { currentTranslation = text; setTranslation(text); }
    }
  }

  async function translateWithGoogle(text, sourceLang, targetLang) {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${sourceLang}&tl=${targetLang}&dt=t&q=${encodeURIComponent(text)}`;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);
    try {
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timeoutId);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (data?.[0]) return data[0].map(item => item[0]).join('');
      throw new Error('Invalid response');
    } catch (err) { clearTimeout(timeoutId); throw err; }
  }

  function setTranslation(text) {
    if (!tooltip) return;
    const el = tooltip.shadowRoot?.querySelector('#translation');
    if (!el) return;
    el.classList.remove('loading');
    el.textContent = text;
  }

  // ── Modal chọn nền tảng ───────────────────────────────
  function showPlatformModal() {
    hideTooltip(true);
    removeModal();

    const overlay = document.createElement('div');
    overlay.id = 'quicknote-modal-overlay';
    overlay.style.cssText = 'position:fixed!important;inset:0!important;z-index:2147483646!important;';

    const shadow = overlay.attachShadow({ mode: 'open' });
    shadow.innerHTML = buildModalShadowHTML();
    document.body.appendChild(overlay);

    shadow.querySelector('.backdrop').addEventListener('click', (e) => { if (e.target === shadow.querySelector('.backdrop')) removeModal(); });
    shadow.querySelectorAll('.qn-platform-item').forEach(item => {
      item.addEventListener('click', () => {
        shadow.querySelectorAll('.qn-platform-item').forEach(i => i.classList.remove('selected'));
        item.classList.add('selected');
        item.querySelector('.check').textContent = '✓';
      });
    });
    shadow.querySelector('.btn-cancel').addEventListener('click', removeModal);
    shadow.querySelector('.btn-confirm').addEventListener('click', () => handleSave(shadow));
  }

  function buildModalShadowHTML() {
    const origPreview = currentSelection.length > 60 ? currentSelection.slice(0, 60) + '…' : currentSelection;
    const transPreview = currentTranslation.length > 60 ? currentTranslation.slice(0, 60) + '…' : currentTranslation;
    return `
      <style>
        * { box-sizing:border-box; margin:0; padding:0; }
        .backdrop { position:fixed; inset:0; display:flex; align-items:center; justify-content:center; background:rgba(0,0,0,0.6); backdrop-filter:blur(4px); }
        .modal { background:#1a1a2e; border:1px solid rgba(255,255,255,0.1); border-radius:16px; padding:24px; width:340px; box-shadow:0 24px 64px rgba(0,0,0,0.6); font-family:-apple-system,'Segoe UI',system-ui,sans-serif; animation:up 0.25s cubic-bezier(0.16,1,0.3,1); }
        @keyframes up { from{opacity:0;transform:translateY(20px) scale(0.96)} to{opacity:1;transform:none} }
        h3 { font-size:16px; font-weight:700; color:#f0f0f0; margin-bottom:4px; }
        .sub { font-size:12px; color:rgba(255,255,255,0.4); margin-bottom:16px; }
        .preview { background:rgba(255,255,255,0.05); border-radius:8px; padding:10px 12px; margin-bottom:16px; border-left:3px solid #7c6ff7; }
        .orig { font-size:11px; color:rgba(255,255,255,0.35); margin-bottom:3px; }
        .trans { font-size:13px; color:#f0f0f0; font-weight:500; }
        .list { display:flex; flex-direction:column; gap:8px; margin-bottom:16px; }
        .qn-platform-item { display:flex; align-items:center; gap:12px; padding:12px 14px; border-radius:10px; border:1.5px solid rgba(255,255,255,0.08); cursor:pointer; transition:all 0.15s; background:rgba(255,255,255,0.03); }
        .qn-platform-item:hover { border-color:rgba(124,111,247,0.5); background:rgba(124,111,247,0.08); }
        .qn-platform-item.selected { border-color:#7c6ff7; background:rgba(124,111,247,0.12); }
        .icon { width:32px; height:32px; border-radius:8px; display:flex; align-items:center; justify-content:center; font-size:18px; flex-shrink:0; }
        .notion-icon { background:#fff; }
        .info { flex:1; }
        .name { font-size:14px; font-weight:600; color:#f0f0f0; }
        .desc { font-size:11px; color:rgba(255,255,255,0.4); margin-top:1px; }
        .check { width:18px; height:18px; border-radius:50%; border:2px solid rgba(255,255,255,0.2); display:flex; align-items:center; justify-content:center; font-size:10px; color:transparent; flex-shrink:0; transition:all 0.15s; }
        .qn-platform-item.selected .check { background:#7c6ff7; border-color:#7c6ff7; color:white; }
        .footer { display:flex; gap:8px; }
        .btn-cancel { flex:1; padding:10px; border-radius:9px; border:1px solid rgba(255,255,255,0.1); background:transparent; color:rgba(255,255,255,0.5); font-size:13px; font-weight:600; cursor:pointer; font-family:inherit; }
        .btn-cancel:hover { background:rgba(255,255,255,0.06); color:rgba(255,255,255,0.8); }
        .btn-confirm { flex:2; padding:10px; border-radius:9px; border:none; background:linear-gradient(135deg,#7c6ff7,#5b54d4); color:white; font-size:13px; font-weight:700; cursor:pointer; display:flex; align-items:center; justify-content:center; gap:6px; font-family:inherit; }
        .btn-confirm:hover { background:linear-gradient(135deg,#8d82f8,#6b60e5); box-shadow:0 4px 12px rgba(124,111,247,0.4); }
        .btn-confirm:disabled { opacity:0.5; cursor:not-allowed; }
      </style>
      <div class="backdrop">
        <div class="modal" onclick="event.stopPropagation()">
          <h3>Lưu vào đâu? 📌</h3>
          <p class="sub">Chọn nền tảng bạn muốn lưu ghi chú</p>
          <div class="preview">
            <div class="orig">${escapeHtml(origPreview)}</div>
            ${transPreview ? `<div class="trans">${escapeHtml(transPreview)}</div>` : ''}
          </div>
          <div class="list">
            <div class="qn-platform-item selected" data-platform="notion">
              <div class="icon notion-icon">
                <svg width="20" height="20" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                  <path d="M6.2 7.1c2.3 1.9 3.2 1.8 7.5 1.5l40.8-2.5c.9 0 .1-.8-.3-1L47.8.5C47-.1 45.8-.1 44.6.1L5.5 2.9C4 3.1 3.7 3.9 4.3 4.6L6.2 7.1z" fill="#000"/>
                  <path d="M8.1 14.9v42.8c0 2.3 1.1 3.2 3.7 3L55.4 58c2.6-.2 2.9-1.6 2.9-3.5V12.1c0-1.9-.7-2.8-2.3-2.6L10.4 12c-1.8.2-2.3 1.1-2.3 2.9z" fill="#fff"/>
                </svg>
              </div>
              <div class="info"><div class="name">Notion</div><div class="desc">Lưu vào database Notion của bạn</div></div>
              <div class="check">✓</div>
            </div>
            <div class="qn-platform-item" data-platform="coming" style="opacity:0.45;cursor:default">
              <div class="icon" style="background:rgba(255,255,255,0.1);font-size:20px;">🔜</div>
              <div class="info"><div class="name">Thêm nền tảng…</div><div class="desc">Google Docs, Obsidian, Anki (sắp ra)</div></div>
              <div class="check"></div>
            </div>
          </div>
          <div class="footer">
            <button class="btn-cancel">Huỷ</button>
            <button class="btn-confirm"><span>💾</span> Lưu ngay</button>
          </div>
        </div>
      </div>
    `;
  }

  function removeModal() { document.getElementById('quicknote-modal-overlay')?.remove(); }

  // ── Lưu ──────────────────────────────────────────────
  async function handleSave(shadow) {
    const btn = shadow.querySelector('.btn-confirm');
    if (btn) { btn.disabled = true; btn.innerHTML = '<span>⏳</span> Đang lưu…'; }
    if (!chrome.runtime?.id) { removeModal(); showToast('⚠️ Extension đã bị reload. Vui lòng refresh trang (F5).', 'error'); return; }
    const settings = await getSettings();
    if (!settings.notionToken || !settings.notionDatabaseId) { removeModal(); showToast('⚠️ Chưa cài đặt Notion API. Mở popup extension để cấu hình.', 'error'); return; }
    try {
      const response = await chrome.runtime.sendMessage({
        type: 'SAVE_TO_NOTION',
        payload: { token: settings.notionToken, databaseId: settings.notionDatabaseId, original: currentSelection, translation: currentTranslation, sourceUrl: window.location.href, sourceTitle: document.title }
      });
      removeModal();
      if (response?.success) showToast('✅ Đã lưu vào Notion thành công!', 'success');
      else showToast(`❌ Lỗi: ${response?.error || 'Không xác định'}`, 'error');
    } catch (err) {
      removeModal();
      showToast(err.message?.includes('invalidated') ? '⚠️ Extension đã bị reload. Vui lòng refresh trang (F5).' : '❌ Không thể kết nối extension.', 'error');
    }
  }

  // ── Toast ─────────────────────────────────────────────
  function showToast(message, type = 'success') {
    document.getElementById('quicknote-toast')?.remove();
    const toast = document.createElement('div');
    toast.id = 'quicknote-toast';
    toast.style.cssText = `position:fixed!important;bottom:28px!important;left:50%!important;transform:translateX(-50%)!important;z-index:2147483647!important;background:#1a1a2e!important;border:1px solid ${type==='success'?'rgba(78,205,196,0.4)':'rgba(255,100,100,0.4)'}!important;border-radius:100px!important;padding:10px 20px!important;font-family:-apple-system,'Segoe UI',system-ui,sans-serif!important;font-size:13px!important;font-weight:500!important;color:#f0f0f0!important;box-shadow:0 8px 24px rgba(0,0,0,0.4)!important;`;
    toast.textContent = message;
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3500);
  }

  function escapeHtml(str) {
    return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  async function getSettings() {
    if (!chrome.runtime?.id) return { targetLang: 'vi' };
    return new Promise(resolve => {
      try {
        chrome.storage.sync.get(['notionToken', 'notionDatabaseId', 'targetLang'], (result) => {
          if (chrome.runtime.lastError) resolve({ targetLang: 'vi' });
          else resolve(result || {});
        });
      } catch { resolve({ targetLang: 'vi' }); }
    });
  }

})();