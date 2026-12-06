# Pacing and sample placement

## Learnings · nhịp hình và đầu lời

- Nhiều shot không đồng nghĩa nhiều lớp cùng hiện. Giữ vật thể cần theo dõi, ẩn nhóm đã hết vai trò trước nhóm mới, và giữ toàn bộ vật thể trong vùng an toàn; không dùng pan đẩy nửa hình khỏi mép để giải quyết chồng lấn.
- Frame đầu/giữa cue có thể đều sạch nhưng vẫn lỗi ở chuyển động giữa hai mốc. Chạy kiểm bounding box, chữ–chữ và chữ–ảnh trước mỗi frame chụp và kiểm đủ số frame qua callback; ví dụ phải hạ dải segment đủ xa rồi mới hiện playlist, và ẩn nhãn dạng sóng trước nhãn dữ liệu mới. Dùng xem hình trực tiếp để bổ sung cho giới hạn của kiểm hình học.
- Đệm đầu timeline giúp thiết bị bắt kịp nhưng không sửa được từ đã mất ngay trong WAV native. Kiểm native trước; nếu cần, tạo nguyên câu sau ngữ cảnh rồi tách ở khoảng nghỉ có kiểm waveform và giữ đệm, không ghép lại âm tiết. Không ghi là đủ chữ chỉ vì waveform và hash đạt.
- Khi người dùng yêu cầu tăng tốc mà engine không có native rate, một bước tempo nhỏ giữ cao độ có thể phù hợp; ghi rõ hệ số, giữ nguồn gốc và tính lại cue/caption theo WAV đã xử lý. Không giữ thời lượng cũ làm minimum vì sẽ triệt tiêu mục tiêu rút ngắn.
- Bundle render phải cố định. Nếu sửa một cảnh trong lúc phần khác đang chạy, tạo bundle ở thư mục mới và chỉ render lại phần bị ảnh hưởng; không ghi đè bundle đang được phục vụ.

## Lưu ý VieNeu v3 Turbo đã kiểm thực tế

Bộ phiên âm của SDK 3.8.5 có thể chốt dấu cuối một lần gọi thành dấu chấm dù speechText kết bằng phẩy; không suy rằng input dấu phẩy sẽ giữ ngữ điệu nối. Khi tách câu để giảm rơi âm, giữ cụm ý đủ dài và so với một take nguyên câu; ví dụ giữ “Chỉ trong vài giây, người ở một thành phố khác có thể nhìn thấy hình ảnh” trong cùng lần gọi, thay vì tách bốn từ đầu riêng. Ghi phoneme thực tế và bảo toàn PCM có tiếng của mỗi cụm; waveform khớp không chứng minh model đã đọc đủ từ.

Group by meaning and punctuation. Keep a long clause together when its subject and predicate need to be heard together. Use a comma where a human reader needs an actual breath or grammar requires it. Break a difficult explanation into complete sentences. A subtitle can wrap without causing an audio break.

Use pause before as a target for the entrance, and pause after as a target for finishing the previous cue. At a shared sentence boundary use the greater requested pause and count the engine’s existing quiet samples once. A cue ending without punctuation gets no added gap. Before a new scene, keep the planned visual entry and the tail of the preceding thought. Audit actual pause length from the timeline because phonetic tails and frame alignment can make the observed value longer than a target.

For group work, keep the authored text and audio header evidence together. Convert once to 48 kHz mono PCM and preserve sound. Remove only verified quiet padding from clip edges, leaving safety margins. Place every cue at an integer sample and derive image and subtitle time from that placement. Match decoded audio to master and keep one track in the MP4. An A/B excerpt should share the same story beats, music bed and relative level, with captions tied to each variant’s measured timing.

Derived as an original synthesis from [AgentSkillDeck's script, mixing, and delivery references](https://github.com/AgentSkillDeck/skills/tree/0bbe7483dcbb5eecece4c0bc1890cd0f9c10c91b/plugins/audio/skills) (Apache-2.0) and [Document to Narration](https://github.com/jwynia/agent-skills/tree/main/skills/education/document-to-narration) (MIT declaration in the skill). The project keeps its existing PCM placement and mix code.
