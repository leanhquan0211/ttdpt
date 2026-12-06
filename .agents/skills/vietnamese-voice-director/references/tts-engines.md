# Engine và quyền sử dụng

Phim hiện tại dùng **Ngọc Linh / VieNeu-TTS v3 Turbo**, SDK 3.8.5, tái sử dụng FLAC từ bản lời đã duyệt. Model và preset theo hồ sơ Apache-2.0 đã kiểm khi sản xuất. Revision model và codec được ghi ở references/voice.json của dự án. Không đóng gói trọng số, không tự cài backend khi chỉ dựng lại hình/nhạc.

- [VieNeu-TTS v3 Turbo và quyền preset](https://huggingface.co/pnnbao-ump/VieNeu-TTS-v3-Turbo#usage-rights--licensing-faq)
- [SDK 3.8.5](https://pypi.org/project/vieneu/3.8.5/)
- [MOSS Audio Tokenizer Nano ONNX](https://huggingface.co/OpenMOSS-Team/MOSS-Audio-Tokenizer-Nano-ONNX)

Nếu cần sản xuất lời mới, kiểm tài liệu/giấy phép và khả năng backend tại thời điểm cài. Không suy ra hỗ trợ pitch, SSML, emotion hoặc từ điển phát âm chỉ từ tên API. Thử trong cả câu, giữ một preset đã được cho phép. Xin phê duyệt trước khi tải trọng số.

Phương pháp audition, stem và ducking tham khảo [AgentSkillDeck](https://github.com/AgentSkillDeck/skills/tree/0bbe7483dcbb5eecece4c0bc1890cd0f9c10c91b/plugins/audio/skills), Apache-2.0; dự án không nhập DSP hoặc tài nguyên giọng của skill.
