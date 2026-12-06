# Bàn giao hai bản final

Desktop Tilt-Shift Miniature được giữ nguyên byte. Mobile cùng hình H.264 1920 × 1080 / 60 fps, tiếng AAC-LC stereo 48 kHz từ master lossless. Cả hai dài 06:42.417 / 24.145 frame. Mobile là bản ngang, chưa có crop dọc.

| Bản | File cục bộ |
| --- | --- |
| Desktop | [MP4](../../output/final/miniature/PHIA-SAU-NUT-LIVE-TILT-SHIFT-NGOCLINH-60FPS.mp4) |
| Mobile | [MP4 AAC](../../output/final/miniature/PHIA-SAU-NUT-LIVE-TILT-SHIFT-NGOCLINH-MOBILE.mp4) |

Output không nằm trong Git; dựng lại theo [README](../../README.md). [delivery.json](../../output/final/miniature/delivery.json) ghi SHA256, codec, kích thước, số frame, mức âm, giải mã/PTS và đối chiếu master của mỗi bản.

## Bảo toàn nội dung

- Desktop SHA256: 92afefacad03aece4616f478c829c41d4ec2e48e8c67c924159eb8caf5611707.
- FLAC giải mã khớp PCM đã duyệt: SHA256 dữ liệu PCM 6d04d8cdaacbde4ddb02e86a315aa1c40fb92561937d68038a04d60de036fba1. [Hồ sơ giọng](../../references/voice.json) có nguồn và revision model; không phân phối trọng số.
- Giữ 68 câu, 12 chương, 98 nhịp / 95 camera take, 25 giây credits; nhạc, 12 ambience và 39 Foley tạo bằng code.
- Tách kiểu dữ liệu khỏi composition cũ, đưa credits vào config, định dạng nguồn; không đổi thuật toán dàn cảnh đã duyệt.

## Phạm vi kiểm

Kiểm hiện hành: typecheck/lint/test; dựng frame ở các chương/credits và smoke từ nguồn đã dọn; tái tạo master từ FLAC + code; giải mã toàn bộ hai MP4, kiểm PTS, hình đen, mức âm, cửa sổ tiếng và cùng bitstream hình. Phát thử AAC trong browser với viewport điện thoại được ghi riêng trong hồ sơ playback.

Desktop trước khi dọn đã phát liên tục 1× đến hết, lấy 99 khung, thử VS Code ở đầu/giữa/cuối. Đây là kiểm của vòng bàn giao đã duyệt, không phải lượt kiểm mới. Chưa thử điện thoại vật lý hoặc nghe duyệt giọng mới.

## Dọn nguồn

Giữ pipeline hiện hành và đúng hai MP4 final. Bỏ phim/audition/gallery, model/runtime/môi trường TTS, cache cũ, tài liệu lịch sử và mã không còn gọi tới. Cache mới có thể xóa/tạo lại bằng README. Giữ [credits](CREDITS.md) cùng thông báo Lemo/OFL.

Sau lượt dọn nguồn, người dùng đã cho phép commit và push mã lên [GitHub](https://github.com/leanhquan0211/ttdpt); các MP4 vẫn bàn giao riêng.

## Kết quả 2026-12-06

- Typecheck/lint: đạt. 5 test hiện hành: đạt. Audit nguồn không phát hiện blob lớn, binary tồn dư, đường dẫn máy cá nhân hoặc mẫu bí mật trong phạm vi bộ kiểm.
- Dựng 13 frame kiểm và smoke 30 frame từ nguồn đã dọn bằng browser Remotion; xem các không gian kỹ thuật, hành động mở và credits. Smoke ghi đủ 30 callback hữu hạn.
- Hai MP4 giải mã đủ 24.145 frame; PTS đúng i/60; không phát hiện đoạn hình đen theo ngưỡng kiểm. Mỗi bản có đủ 19.316.000 mẫu/kênh sau giải mã.
- Desktop: −16,00 LUFS / −2,89 dBTP; mobile: −16,00 LUFS / −2,90 dBTP. Đối chiếu master không có cửa sổ mất âm; tương quan thấp nhất lần lượt 0,999557 và 0,999480.
- Bitstream hình hai bản giống nhau: SHA256 a74cc6dc5d59b28e409ecdad1c41e47184776847cb8005e04d20bd2da65960d1.
- Mobile SHA256: 006ba450f55e17ca44ea3191905de3d4486842d274b05ebd8c044dd65bfa4f2c; 327.759.161 byte. Desktop: 331.532.936 byte, hash giữ nguyên.
- Chrome 158 headless, viewport 390 × 844: ba cửa sổ ở 0 / 181 / 398 giây đều tiến hơn 2,44 giây và tăng số byte giải mã audio/video; không lỗi. Hồ sơ tại output/final/miniature/playback-qa.json. Browser tích hợp không hỗ trợ AAC nên preview tự phát MP3; đã kiểm tiếng MP3 tiến tại viewport 844 × 390.
- Tái dựng master từ FLAC + code đạt cùng số mẫu. PCM lời bình giống hoàn toàn; master tái dựng có sai khác lượng tử nhỏ so với master đã duyệt (RMS 0,055 trên thang PCM 32768), không tuyên bố master/MP4 tái dựng giống từng byte.
- Đã xóa 20.999 file tồn dư ở lượt dọn chính, khoảng 14,4 GB; xóa thêm helper giọng cũ và cache kiểm mới sau khi ghi kết quả. Chỉ giữ hai MP4 final.
