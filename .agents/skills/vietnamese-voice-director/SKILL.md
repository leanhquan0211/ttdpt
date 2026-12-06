---
name: vietnamese-voice-director
description: Direct Vietnamese narration, audition supported engine settings, and validate approved audio/captions before publishing.
---

# Đạo diễn lời bình tiếng Việt

1. Xác định preset, engine và tài nguyên thực sự được dùng. Giữ lời đã được người dùng duyệt làm chuẩn.
2. Viết để nghe: giữ nghĩa kỹ thuật, chia theo ý trọn vẹn, tách lời hiển thị khỏi chữ tối ưu cho TTS. Không đưa chỉ dẫn hoặc ký hiệu pause không được hỗ trợ vào lời đọc.
3. Chỉ dùng tham số backend đã được kiểm chứng. Khi đổi giọng, phát âm hoặc nhịp, tạo audition ngắn và để người dùng duyệt trước khi thay toàn bộ.
4. Kiểm thiếu/lặp âm bằng nghe; ASR chỉ đánh dấu nghi vấn. Kiểm số mẫu, đệm đầu/cuối, đồng bộ timeline và playback. Ghi riêng đánh giá nghe với kiểm kỹ thuật.
5. Không tải trọng số mới khi chưa có phê duyệt tên, dung lượng, phần cứng và giấy phép. Không clone giọng mới ngoài phạm vi cho phép.

## Dự án hiện hành

Dùng FLAC Ngọc Linh đã duyệt ở public/audio/source/, hồ sơ references/voice.json và timeline references/timeline.json. Pipeline scripts/pipeline.mjs giải mã, kiểm SHA256 PCM, phối bốn stem và xuất desktop/mobile. Không kèm model hay môi trường TTS. Để dựng lại bản hiện tại không cần gọi dịch vụ giọng.

Đổi lời mới phải cập nhật hồ sơ nguồn và đồng hồ mẫu sau audition. Giữ đường FLAC → PCM stem → master → MP4; kiểm cả bản MP3 và AAC. Không sửa FLAC để thay đổi bản đã duyệt mà không ghi nhận.

## Tham khảo

- [Ngữ điệu](references/prosody.md)
- [Nhịp](references/pacing.md)
- [Phát âm và chữ hiển thị](references/pronunciation.md)
- [Nguồn engine](references/tts-engines.md)
