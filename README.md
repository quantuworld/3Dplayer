# 3Dplayer · NEON CLASH

[Chơi NEON CLASH trên GitHub Pages](https://natsukiabet6569.github.io/3Dplayer/)

Game đối kháng 3D trên trình duyệt với hai võ sĩ người. Kai di chuyển nhanh và lướt tới bằng **Lôi quyền**. Oni ra đòn mạnh và có thể xoay người tung **Hỏa cước**.

## Bắt đầu

Tải [index.html](./index.html) và mở bằng Chrome hoặc Edge có hỗ trợ WebGL. Cần kết nối Internet để tải Three.js 0.160.0 từ jsDelivr. Chọn **Đồ họa Thấp** nếu máy chạy chậm.

- **Đấu máy** — Chọn Dễ, Vừa hoặc Khó rồi vào trận với vai Kai.
- **2 người** — Dùng chung bàn phím. P1 điều khiển Kai, P2 điều khiển Oni.

## Điều khiển

| Thao tác | Kai · P1 | Oni · P2 |
|---|---|---|
| Trái / phải | A / D | ← / → |
| Né xa / gần camera | W / S | ↑ / ↓ |
| Nhảy | Space | Enter |
| Đấm | J | 1 |
| Đá | K | 2 |
| Giữ đỡ | L | 3 |
| Chiêu nộ | U | 4 |

Nhấn **Esc** để tạm dừng hoặc tiếp tục. P2 dùng được hàng số hoặc bàn phím số khi bật Num Lock.

## Cách thắng

Thắng hai trong tối đa ba hiệp. Mỗi hiệp kéo dài 60 giây. Hạ gục đối thủ hoặc giữ nhiều máu hơn khi hết giờ để thắng hiệp. Nếu hòa, đấu tiếp đến khi có chênh lệch máu.

- Để nối combo, bấm **đấm → đấm → đá** theo nhịp từng đòn trúng đích.
- Đỡ giúp giảm sát thương. Thử né ngang khi đối thủ bắt đầu đá để tìm cơ hội phản công.
- Đánh trúng hoặc chịu đòn để tích nộ. Khi thanh nộ đầy, bấm phím chiêu nộ của võ sĩ.

## Cấu trúc và triển khai

Toàn bộ trò chơi nằm trong một tệp HTML. Nhân vật và đấu trường được dựng bằng hình học 3D và Canvas. Âm thanh được tổng hợp bằng Web Audio API.

Để triển khai qua GitHub Pages, chọn **Settings → Pages → Deploy from a branch → main → / (root) → Save**. Không cần bước biên dịch.
