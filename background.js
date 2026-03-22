// ============================================================
//  QuickNote — Background Service Worker
//  Xử lý gọi Notion API (tránh CORS từ content script)
// ============================================================

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'SAVE_TO_NOTION') {
    saveToNotion(message.payload)
      .then(result => sendResponse(result))
      .catch(err => sendResponse({ success: false, error: err.message }));
    return true; // Giữ kênh async
  }
});

// ── Lưu vào Notion Database ──────────────────────────────
async function saveToNotion({ token, databaseId, original, translation, sourceUrl, sourceTitle }) {
  try {
    // Debug: log thông tin (che token một phần)
    console.log('[QuickNote] Saving to Notion...');
    console.log('[QuickNote] Token:', token ? `${token.slice(0, 20)}...` : 'EMPTY');
    console.log('[QuickNote] Database ID:', databaseId);
    
    // Trim token và databaseId để tránh lỗi khoảng trắng
    const cleanToken = token.trim();
    const cleanDatabaseId = databaseId.trim().replace(/-/g, '');
    
    const now = new Date().toISOString();

    const body = {
      parent: { database_id: cleanDatabaseId },
      properties: {
        // Property "Name" — tiêu đề chính (text gốc)
        Name: {
          title: [{ text: { content: original.slice(0, 200) } }]
        },
        // Property "Translation"
        Translation: {
          rich_text: [{ text: { content: translation.slice(0, 2000) } }]
        },
        // Property "Source URL" (chỉ thêm nếu có giá trị hợp lệ)
        ...(sourceUrl && { "Source URL": { url: sourceUrl } }),
        // Property "Source Title"
        "Source Title": {
          rich_text: [{ text: { content: (sourceTitle || '').slice(0, 200) } }]
        },
        // Property "Saved At"
        "Saved At": {
          date: { start: now }
        }
      }
    };

    console.log('[QuickNote] Request body:', JSON.stringify(body, null, 2));

    const res = await fetch('https://api.notion.com/v1/pages', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${cleanToken}`,
        'Content-Type': 'application/json',
        'Notion-Version': '2022-06-28'
      },
      body: JSON.stringify(body)
    });

    const data = await res.json();
    console.log('[QuickNote] Notion API response:', res.status, data);

    if (!res.ok) {
      // Chi tiết hóa lỗi cho dễ debug
      let errMsg = data?.message || `HTTP ${res.status}`;
      
      if (data?.code === 'unauthorized') {
        errMsg = 'API Token không hợp lệ hoặc đã hết hạn. Vui lòng kiểm tra lại token trong Notion Integration.';
      } else if (data?.code === 'object_not_found') {
        errMsg = 'Database ID không tồn tại hoặc Integration chưa được thêm vào Database.';
      } else if (data?.code === 'validation_error') {
        errMsg = `Lỗi validate: ${data?.message}`;
      }
      
      return { success: false, error: errMsg, code: data?.code };
    }

    return { success: true, pageId: data.id };

  } catch (err) {
    console.error('[QuickNote] Error:', err);
    return { success: false, error: err.message };
  }
}
