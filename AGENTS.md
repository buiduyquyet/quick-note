# QuickNote Extension - AI Agent Guide

## Project Overview

QuickNote is a browser extension (Chrome/Edge) that allows users to:
1. Select/highlight text on any webpage
2. Automatically translate the selected text
3. Save both original and translated text to Notion database with one click

The extension uses Manifest V3 and follows the standard browser extension architecture with background service worker, content scripts, and popup UI.

**Language**: Comments and UI text are primarily in Vietnamese (Tiếng Việt).

---

## Technology Stack

- **Manifest Version**: 3 (Chrome Extension)
- **Languages**: JavaScript (ES6), CSS3, HTML5
- **External APIs**:
  - Notion API (`https://api.notion.com/v1/pages`)
  - MyMemory Translation API (`https://api.mymemory.translated.net/get`)

---

## Project Structure

```
quicknote-extension/
├── manifest.json          # Extension manifest (entry point)
├── background.js          # Service worker for API calls (avoids CORS)
├── content.js             # Content script injected into all web pages
├── content.css            # Styles for tooltip and modal UI
├── popup/
│   ├── popup.html         # Settings/configuration popup UI
│   └── popup.js           # Popup logic for saving settings
└── icons/
    ├── icon16.png/svg     # 16x16 icon
    ├── icon48.png/svg     # 48x48 icon
    └── icon128.png/svg    # 128x128 icon
```

---

## Architecture

### 1. Background Service Worker (`background.js`)
- Runs in the background, isolated from web pages
- Handles Notion API calls to avoid CORS issues
- Listens for `SAVE_TO_NOTION` messages from content script
- Creates database entries with properties: Name, Translation, Source URL, Source Title, Saved At

### 2. Content Script (`content.js`)
- Injected into all URLs (`<all_urls>`)
- **Selection detection**: Listens for `mouseup` events, shows tooltip when text is selected (max 500 chars)
- **Language detection**: Auto-detects source language (Vietnamese, Japanese, Korean, Chinese, French/German/Spanish, or defaults to English)
- **Translation**: Uses MyMemory API (free, no key required), translates to user-selected target language
- **Tooltip UI**: Floating card showing original text preview and translation
- **Modal UI**: Platform picker (currently only Notion is implemented)
- **Toast notifications**: Success/error feedback

### 3. Popup (`popup/`)
- Settings UI (340px width, dark theme)
- User inputs:
  - Notion Integration Token (must start with `secret_`)
  - Notion Database ID (32 characters)
  - Target language for translation (vi, en, ja, ko, zh, fr, de)
- Stores settings in `chrome.storage.sync`
- Validates input before saving

### 4. Styling (`content.css`)
- Dark theme UI (#1a1a2e background)
- Purple accent color (#7c6ff7)
- Animations for fade-in and slide-up effects
- High z-index (2147483647) to overlay on any page

---

## Required Permissions

From `manifest.json`:
- `activeTab` - Access current tab
- `storage` - Store user settings
- `contextMenus` - (reserved for future use)

**Host Permissions**:
- `https://api.notion.com/*` - Notion API
- `https://api-inference.huggingface.co/*` - (reserved, not currently used)

---

## Data Flow

```
User selects text on webpage
    ↓
Content script detects selection → shows tooltip
    ↓
MyMemory API translates text
    ↓
User clicks "Add to Notes"
    ↓
Platform modal appears (Notion selected)
    ↓
User confirms → sends message to background
    ↓
Background calls Notion API
    ↓
Toast notification shows result
```

---

## Notion Database Schema

The extension expects a Notion database with these properties:

| Property | Type | Content |
|----------|------|---------|
| Name | Title | Original text (first 200 chars) |
| Translation | Rich Text | Translated text (first 2000 chars) |
| Source URL | URL | Current page URL |
| Source Title | Rich Text | Page title (first 200 chars) |
| Saved At | Date | ISO 8601 timestamp |

---

## Development Guidelines

### Code Style
- Use ES6+ syntax (arrow functions, const/let, template literals)
- All IDs use `quicknote-` prefix to avoid conflicts with host pages
- Vietnamese comments for business logic
- English for code identifiers

### CSS Naming Convention
- IDs: `#quicknote-{component}-{element}` (e.g., `#quicknote-tooltip`)
- Classes: `.qn-{component}-{modifier}` (e.g., `.qn-platform-item`)

### Error Handling
- Always wrap API calls in try-catch
- Show user-friendly toast messages for errors
- Validate inputs before saving to storage

---

## Testing

### Manual Testing Steps
1. Load extension in Chrome/Edge Developer Mode
2. Open popup, enter valid Notion token and database ID
3. Visit any webpage, select text (under 500 chars)
4. Verify tooltip appears with translation
5. Click "Add to Notes", confirm save
6. Check Notion database for new entry

### Edge Cases to Test
- Text with special HTML characters (should be escaped)
- Very long text (>500 chars should be ignored)
- Invalid/expired Notion token
- Network failures during translation
- Page with high z-index elements

---

## Deployment

### Packaging
1. Ensure all files are in place
2. Zip the entire directory (excluding `{icons,popup}` which is an artifact)
3. Upload to Chrome Web Store or Edge Add-ons

### Required for Distribution
- Icons: 16x16, 48x48, 128x128 (PNG + SVG provided)
- Screenshots of the extension in action
- Privacy policy (extension does not collect user data externally)

---

## Security Considerations

- Notion tokens are stored in `chrome.storage.sync` (encrypted by browser)
- No external tracking or analytics
- MyMemory API is called client-side (content script)
- Notion API is called from background script only
- All user inputs are escaped before DOM insertion (`escapeHtml` function)

---

## Future Features (TODOs)

From code analysis, planned features include:
- Additional platforms: Google Docs, Obsidian, Anki
- Context menu integration (permissions already declared)
- Hugging Face API integration (host permission already declared)

---

## Resources

- [Notion API Docs](https://developers.notion.com/)
- [MyMemory Translation API](https://mymemory.translated.net/doc/spec.php)
- [Chrome Extension Manifest V3](https://developer.chrome.com/docs/extensions/mv3/intro/)
