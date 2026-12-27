# Kiếm Ảnh

Game đối kháng 3D 1v1 với máy. Bạn điều khiển Lam Ảnh (khăn xanh) đấu với Xích Quỷ (khăn đỏ). Mỗi hiệp kéo dài 75 giây. Hạ đối thủ hoặc dẫn trước về máu khi hết giờ để thắng hiệp. Ai thắng hai hiệp trước sẽ thắng trận. Hiệp hòa không tính điểm.

## Chơi ngay

Tải và mở `index.html` bằng trình duyệt có WebGL 2 như Chrome hoặc Edge với tăng tốc đồ họa. Bản này đã nhúng mã, hình nền, thư viện và phông chữ. Bạn có thể chơi ngoại tuyến. Trên điện thoại, hãy xoay ngang để có nhiều chỗ cho cần điều khiển và các nút cảm ứng.

Chọn Dễ, Thường hoặc Khó ở góc dưới bên phải, chọn vũ khí rồi bấm **Giao đấu**. Thử katana ở mức Dễ để làm quen nhịp đỡ và phản công.

| Phím | Hành động |
|---|---|
| 1, 2, 3 hoặc ← → | Chọn vũ khí trước trận |
| Enter | Vào trận |
| W A S D | Di chuyển theo hướng trên màn hình. Võ sĩ tự quay về đối thủ |
| J | Đánh nhẹ. Bấm tiếp theo nhịp để nối chuỗi 3 đòn |
| K | Đòn nặng, gây áp lực lên đối thủ đang đỡ |
| L | Giữ để đỡ. Bấm trong 0,2 giây trước lúc trúng đòn để tự phản công |
| Space | Né theo hướng di chuyển. Khi đứng yên, né lùi |
| I | Dùng tuyệt kỹ, hồi sau 10 giây |
| H | Xem hướng dẫn |
| Esc hoặc P | Tạm dừng hoặc tiếp tục |

Thanh vàng là thể lực. Mỗi lần đánh, né hoặc đỡ đòn đều tốn thể lực. Khi cạn thể lực lúc đỡ, võ sĩ bị vỡ thế thủ. Lùi ra và ngừng tấn công để hồi sức.

| Vũ khí | Lối đánh | Tuyệt kỹ |
|---|---|---|
| Katana | Cân bằng tốc độ và tầm với | Lôi trảm lao tới chém |
| Song đao | Ra đòn nhanh ở cự ly gần | Vũ điệu lốc xoáy đánh quanh người |
| Trường thương | Tầm xa, sát thương cao, thu chiêu chậm | Xuyên vân lao thẳng về phía trước |

## Phát triển

Dùng Node.js 22 trở lên và npm. Tại thư mục chứa `package.json`, chạy lần lượt các lệnh sau.

```sh
npm ci
npm test
npm run build
```

Lệnh build tạo lại `index.html` từ `src/` và `assets/`. Có thể mở tệp trực tiếp hoặc dùng `python -m http.server 8000 --bind 127.0.0.1` rồi truy cập http://127.0.0.1:8000.

Để kiểm tra bản HTML khi trình duyệt ngắt mạng, cài Playwright bằng `python -m pip install playwright`, dùng Chromium có sẵn hoặc chạy `python -m playwright install chromium`, sau đó chạy `python test/smoke.py`.

- `src/duel.js` chứa mô phỏng chiến đấu, AI và luật hiệp đấu. Mô phỏng chạy theo bước 1/120 giây.
- `src/ronin.js` dựng nhân vật, trang bị và tư thế bằng hình học 3D và động học nghịch.
- `src/stage.js` dựng sàn đấu, phản chiếu, camera, lá và hiệu ứng đòn đánh. Khi tốc độ khung hình thấp, trò chơi tự giảm độ phân giải và đơn giản hóa phản chiếu trong trận.
- `src/main.js` quản lý giao diện, bàn phím, cảm ứng và vòng lặp game.
- `src/audio.js` tổng hợp hiệu ứng bằng Web Audio.
- `test/duel.test.js` kiểm tra luật chiến đấu và mô phỏng các trận với máy.

Game dùng Three.js (MIT) và phông Anton cùng Be Vietnam Pro (OFL). Thông báo giấy phép được nhúng trong HTML. Phong cảnh trong `assets/valley.png` được tạo bằng công cụ tạo ảnh cho dự án này. Các nhân vật, vũ khí và hoạt ảnh được dựng bằng mã.
