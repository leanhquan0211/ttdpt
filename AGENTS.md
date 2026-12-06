# Hướng dẫn cho coding agent

- Trao đổi, tài liệu và báo cáo bằng tiếng Việt. Tên định danh trong mã có thể dùng tiếng Anh.
- Dùng skill `remotion-best-practices` khi sửa composition, đồ họa, animation, âm thanh, phụ đề hoặc cấu hình render.
- Dùng skill `vietnamese-voice-director` ở [.agents/skills/vietnamese-voice-director/SKILL.md](.agents/skills/vietnamese-voice-director/SKILL.md) khi sản xuất video tiếng Việt có lời bình.
- Dùng `useCurrentFrame()` và FPS của composition để điều khiển animation. Giữ tài nguyên ở `public/` và tải qua `staticFile()`.
- Dựng video bằng mã và dùng tài nguyên có quyền sử dụng. Chỉ cấu hình dịch vụ ngoài hoặc tài khoản theo phạm vi người dùng phê duyệt.
- Giữ dữ liệu bài học trong `config/video.json` và `references/`. Chỉ đưa thông tin trường, lớp, giảng viên, thành viên và MSSV vào khi người dùng cung cấp.
- Dùng các giọng có quyền sử dụng. Xin phê duyệt trước khi tải trọng số AI và nêu tên, dung lượng, phần cứng và giấy phép. VoiceStudio CLI/API chỉ dùng khi backend và model đã được kiểm chứng. Bảo quản bí mật ngoài mã nguồn.
- Kiểm tra `typecheck`, `lint`, `test` sau thay đổi mã. Khi thay đổi hình hoặc âm thanh, kiểm ít nhất một frame ở mỗi tỷ lệ có liên quan và dùng `verify` cho bản render.
- Triển khai nội dung video bài tập sau khi người dùng cung cấp tài liệu và yêu cầu sản xuất.

## Learnings

- Khi ghi nội dung tiếng Việt trên Windows, ưu tiên `apply_patch`. Nếu truyền qua pipeline PowerShell sang Python, phải cấu hình UTF-8 cho cả hai đầu hoặc truyền JSON ASCII với escape Unicode; chỉ dùng `write_text(encoding='utf-8')` ở đầu nhận không thể khôi phục dấu đã mất thành `?` trên đường truyền. Đọc lại file và kiểm văn bản tiếng Việt trước khi commit.
