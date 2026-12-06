# Worklog hiện hành

## 2026-12-06 · Chuẩn bị bàn giao nguồn

Người dùng chấp nhận hướng Tilt-Shift Miniature, yêu cầu bản mobile, giữ đúng hai final và xóa tồn dư trước khi đóng gói/Git.

- Giữ byte desktop đã duyệt: SHA256 92afefacad03aece4616f478c829c41d4ec2e48e8c67c924159eb8caf5611707.
- Mobile cùng bitstream H.264, dùng AAC-LC từ master lossless, khung ngang 1080p60.
- Lời Ngọc Linh lưu FLAC lossless; giải mã khớp nguyên PCM đã duyệt, 19.316.000 mẫu/kênh / stereo 48 kHz. Không tổng hợp giọng mới.
- Một composition LiveMiniature60, một timeline và pipeline hiện hành. Bỏ mã/config/tài liệu/phim/audition cũ.
- Bỏ model, môi trường TTS và runtime/cache tải cục bộ trong dự án. Giữ nguồn/giấy phép, hai skill AGENTS sử dụng, font và lời nguồn để dựng lại.
- README hướng dẫn cài dependency lock, dựng, xuất, kiểm và tùy biến. Final giao riêng, loại khỏi Git.

Kết quả kiểm ở [báo cáo](docs/miniature/REPORT.md), hồ sơ xuất ở output/final/miniature/delivery.json. Dữ liệu sinh lại trong các thư mục ignore. Lịch sử thử nghiệm cũ đã được loại khỏi cây nguồn theo yêu cầu.

## 2026-12-06 · Đưa mã nguồn lên GitHub

Người dùng đã yêu cầu commit và push tới [leanhquan0211/ttdpt](https://github.com/leanhquan0211/ttdpt). Repo đích trống tại thời điểm kiểm. Chuẩn bị commit đầu tiên trên main; hai final, cache, model và dependencies cục bộ không đưa vào Git.

Sửa tài liệu bị mất dấu khi ghi qua PowerShell; lưu UTF-8 và bổ sung lệnh clone. Danh tính commit cấu hình riêng cho repo theo hồ sơ GitHub, dùng địa chỉ noreply. Không đổi cấu hình Git toàn cục.
