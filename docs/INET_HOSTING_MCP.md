# Hướng Dẫn Kết Nối MCP Hosting iNET (OnePanel) Với Google Antigravity

Tài liệu này mô tả cách cấu hình MCP server của hosting iNET (`onepanel-jkokiwsihosting`) để Google Antigravity có thể thao tác trực tiếp với bảng điều khiển OnePanel (file manager, database, PHP, SSL, WordPress, cron job, backup...) mà **không làm lộ Bearer token vào Git repository**.

---

## 1. Vị Trí File Cấu Hình Đúng

Trên phiên bản Google Antigravity hiện tại:

- **Dùng file cấu hình cục bộ trên máy**: `~/.gemini/config/mcp_config.json` (tương ứng `/Users/<username>/.gemini/config/mcp_config.json` trên macOS).
- **Không ghi token vào `.agents/mcp_config.json`** trong repo `IChingNow` vì file này đang được Git theo dõi (`git push` sẽ đẩy token lên GitHub).
- **Lưu ý về đường dẫn cũ trên giao diện iNET**: Một số hướng dẫn trên bảng điều khiển iNET ghi `~/.gemini/antigravity/mcp_config.json`, nhưng Antigravity đã migrate cấu hình MCP toàn cục sang `~/.gemini/config/mcp_config.json` (có marker `~/.gemini/config/.migrated`).

---

## 2. Cấu Hình `mcp_config.json`

Mở `~/.gemini/config/mcp_config.json` và gộp khối `onepanel-jkokiwsihosting` vào cùng với `github-actions` hiện có (thay `<YOUR_INET_ONEPANEL_MCP_TOKEN>` bằng Bearer token lấy từ mục **Kết nối Google Antigravity với bảng điều khiển** trên iNET OnePanel):

```json
{
  "mcpServers": {
    "github-actions": {
      "command": "node",
      "args": ["/Users/hoangvu96z/Documents/IChingNow/scripts/github-actions-mcp.mjs", "--mcp"]
    },
    "onepanel-jkokiwsihosting": {
      "url": "https://onehost-cloudhn092403.000nethost.com:2023/api/mcp",
      "headers": {
        "Authorization": "Bearer <YOUR_INET_ONEPANEL_MCP_TOKEN>"
      }
    }
  }
}
```

> Antigravity hỗ trợ `url` (khuyên dùng theo spec Streamable HTTP mới) lẫn khóa cũ `serverUrl`. Nếu cấu hình sẵn có đang dùng `serverUrl`, có thể chuyển sang `url`.

---

## 3. Khóa Quyền Đọc File & Kiểm Tra JSON An Toàn

Chạy lệnh sau trong terminal để giới hạn quyền đọc chỉ cho user hiện tại (`chmod 600`) và kiểm tra JSON hợp lệ mà **không in token ra màn hình**:

```bash
chmod 600 ~/.gemini/config/mcp_config.json
node -e '
  const fs = require("fs");
  const cfg = JSON.parse(fs.readFileSync(process.env.HOME + "/.gemini/config/mcp_config.json", "utf8"));
  const op = cfg.mcpServers?.["onepanel-jkokiwsihosting"];
  console.log({
    servers: Object.keys(cfg.mcpServers || {}),
    url: op?.url || op?.serverUrl || null,
    hasBearerHeader: Boolean(op?.headers?.Authorization?.startsWith("Bearer "))
  });
'
```

Kết quả mong đợi:

```js
{
  servers: [ 'github-actions', 'onepanel-jkokiwsihosting' ],
  url: 'https://onehost-cloudhn092403.000nethost.com:2023/api/mcp',
  hasBearerHeader: true
}
```

---

## 4. Kích Hoạt Trong Google Antigravity

1. Thoát hoàn toàn Google Antigravity (trên macOS: nhấp chuột phải vào biểu tượng Antigravity trên Dock → chọn **Quit**).
2. Mở lại Google Antigravity.
3. Kiểm tra trạng thái MCP tại **Additional Options (...) > MCP Servers** xem `onepanel-jkokiwsihosting` đã kết nối và nạp danh sách tool chưa.

---

## 5. Lưu Ý Bảo Mật

- Không commit, không dán Bearer token thật (`sp_...`) vào các file trong repo (`docs/`, `.agents/`, `README.md`, mã nguồn hay log).
- Nếu lỡ đưa token vào nơi công khai hoặc lịch sử Git, hãy **thu hồi / tạo lại (rotate) MCP token ngay** trên bảng điều khiển OnePanel của iNET rồi cập nhật lại `~/.gemini/config/mcp_config.json`.
