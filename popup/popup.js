// ============================================================
//  QuickNote — Popup Script
// ============================================================

const tokenInput  = document.getElementById('notion-token');
const dbInput     = document.getElementById('notion-db');
const langSelect  = document.getElementById('target-lang');
const saveBtn     = document.getElementById('save-btn');
const statusBar   = document.getElementById('status');

// Load saved settings
chrome.storage.sync.get(['notionToken', 'notionDatabaseId', 'targetLang'], (data) => {
  if (data.notionToken)      tokenInput.value  = data.notionToken;
  if (data.notionDatabaseId) dbInput.value     = data.notionDatabaseId;
  if (data.targetLang)       langSelect.value  = data.targetLang;

  if (data.notionToken || data.notionDatabaseId) {
    setStatus('✅ Đã có cài đặt. Chỉnh sửa nếu cần.', 'success');
  }
});

// Save settings
saveBtn.addEventListener('click', () => {
  // Trim kỹ càng để tránh lỗi khoảng trắng
  const token = tokenInput.value.trim().replace(/\s/g, '');
  const dbId  = dbInput.value.trim().replace(/\s/g, '');
  const lang  = langSelect.value;

  if (!token || !dbId) {
    setStatus('❌ Vui lòng điền đủ Token và Database ID', 'error');
    return;
  }

  if (!token.startsWith('secret_') && !token.startsWith('ntn_')) {
    setStatus('❌ Token phải bắt đầu bằng "secret_" hoặc "ntn_"', 'error');
    return;
  }

  if (dbId.replace(/-/g, '').length !== 32) {
    setStatus('❌ Database ID không hợp lệ (cần 32 ký tự)', 'error');
    return;
  }

  chrome.storage.sync.set(
    { notionToken: token, notionDatabaseId: dbId, targetLang: lang },
    () => {
      setStatus('✅ Đã lưu! Bạn có thể dùng extension ngay.', 'success');
    }
  );
});

function setStatus(msg, type) {
  statusBar.textContent = msg;
  statusBar.className = `status-bar ${type}`;
}
