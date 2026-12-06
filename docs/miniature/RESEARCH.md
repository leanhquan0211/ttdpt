# Nghiên cứu và quyết định dàn dựng

Ngày 2026-12-04. Phạm vi: làm lại hình toàn bộ phim theo phản hồi mới; giữ lời Ngọc Linh V2 đã duyệt.

## Nguồn đã đọc và áp dụng

| Nguồn | Bài học áp dụng | Giới hạn |
| --- | --- | --- |
| [Lemo Tilt-Shift Miniature](https://lemomo-ai.github.io/lemo-opuscar/styles/tilt-shift/) và STYLE.md | Không gian 3D có chi tiết kiến trúc; ống kính dài, góc cao, ánh nắng, dải nét theo chủ thể; camera mượt, đời sống thu nhỏ | Không lấy thị trấn, nhân vật, câu chuyện hoặc nhạc demo |
| [DIRECTOR.md](https://github.com/lemomo-ai/lemo-opuscar/blob/main/DIRECTOR.md) | Treatment trước demo; prove-look; shot có lý do; tiền cảnh/trung cảnh/hậu cảnh; sound bridge; kiểm hành động mỗi 0,2 giây | Không dừng chờ duyệt storyboard vì người dùng đã yêu cầu thực hiện lại |
| shot-composition, motion-art-direction (iart-ai/motion-design-skills) | Một trọng tâm, phân cấp chuyển động, thay đổi cỡ cảnh có mục đích, giữ hướng chuyển động | Không áp dụng nền trống/negative-space mặc định vì mâu thuẫn brief |
| scripting-and-storyboarding, storytelling-and-narrative (social-media-skills/skills) | Kịch bản hai cột, coverage, setup → nguyên nhân → kết quả; xem phản ứng người xem | Không dùng dịch vụ xuất bản, số liệu marketing hay thay lời bình đã duyệt |
| [Miniatur Wunderland](https://www.miniatur-wunderland.com/news/wunderlandians-38-milka-im-rettungseinsatz/) | Một thế giới đang hoạt động, hành động dẫn sang phản ứng thay vì đồ vật lần lượt xuất hiện | Chỉ tham khảo ngôn ngữ kể chuyện, không lấy tài sản |
| [Google data centers photo gallery](https://datacenters.google/discover-more/photo-gallery/) | Tỷ lệ rack, cáp, sàn kỹ thuật, tổ chức lối đi, công việc vận hành | Không sử dụng ảnh, thương hiệu hoặc bố cục cụ thể |

Khi nghiên cứu đã dùng lemo-opuscar, shot-composition, motion-art-direction, scripting-and-storyboarding và storytelling-and-narrative. Các bản cài phục vụ thử nghiệm đã được gỡ khỏi cây bàn giao; nguồn và commit tham khảo được giữ trong `sources.json`. Three.js 0.170.0 bám phiên bản kỹ thuật của style; Fiber 9.8.2 hỗ trợ React 19.3.1 đang có. Không tải model AI mới.

## Cách đọc kịch bản hình

Mỗi cue lời có địa điểm, hành động, chủ thể lấy nét và đường camera cụ thể. Không tự chia 2–3 giây để đạt số shot. Câu dài có coverage trung/cận khi cần giải thích chi tiết; câu ngắn giữ trọn hành động. Các chuyển động phụ có sẵn từ đầu nhưng không cạnh tranh với ý chính. Chuẩn kiểm: không gian phủ khung, chủ thể đủ lớn, phụ đề không che hành động, bố cục có chiều sâu, thông tin đúng lời, không chờ lời xong mới đưa nội dung vào.

Các phép đo kỹ thuật của V2 không đủ chứng minh chất lượng dàn dựng. Bản mới phải được xem bằng khung render thực, contact sheet theo shot và đoạn chạy với âm thanh.

## Giấy phép

Lemo code MIT; tài liệu CC BY-NC 4.0 kèm quyền bổ sung rõ ràng cho phép làm và giao phim của mình, kể cả thương mại. Code hậu kỳ được thích nghi có giữ thông báo MIT. Phim không dùng asset demo. Hai bộ skill bổ sung MIT. Font Be Vietnam Pro OFL; giọng và nguồn âm giữ hồ sơ quyền sử dụng đã có của dự án. Mô hình, vật liệu, bối cảnh và âm hiệu mới được tạo bằng mã trong dự án.
