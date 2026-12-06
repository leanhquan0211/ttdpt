# Phía sau nút LIVE · Tilt-Shift Miniature

Nhóm 6: Lê Anh Quân (23521254), Trương Trọng Phúc (23521225), Phạm Tân Thành Nam (23520985). Project 1 môn Công nghệ truyền thông đa phương tiện, Trường Đại học Công nghệ Thông tin.

## Hình và mã

- Bối cảnh, nhân vật hư cấu, thiết bị, kiến trúc, texture tạo bằng mã, hoạt cảnh và kịch bản góc máy: sản xuất riêng cho dự án. Không sử dụng ảnh, footage, mô hình, nhân vật hoặc nhạc demo của Lemomo.
- [Lemo-Opuscar / Tilt-Shift Miniature](https://github.com/lemomo-ai/lemo-opuscar/tree/439b98af08b04400f8fd8a8dd19cd773c0c96532/styles/tilt-shift): tham khảo phong cách và thích nghi code DOF/postprocessing trong `post.mjs`. Phần code MIT, thông báo giấy phép tại [LICENSE-LEMO-MIT.txt](LICENSE-LEMO-MIT.txt). Tài liệu CC BY-NC 4.0 kèm quyền bổ sung cho phép làm/giao phim của mình. [Giấy phép và quyền bổ sung](https://github.com/lemomo-ai/lemo-opuscar/blob/439b98af08b04400f8fd8a8dd19cd773c0c96532/LICENSE).
- [Three.js](https://github.com/mrdoob/three.js/blob/r170/LICENSE): MIT. [React Three Fiber](https://github.com/pmndrs/react-three-fiber): MIT. [Remotion](https://github.com/remotion-dev/remotion/blob/main/LICENSE.md): theo giấy phép Remotion của dự án; không mô tả là MIT.
- [Be Vietnam Pro](https://github.com/bettergui/BeVietnamPro): SIL Open Font License 1.1. Font trong `public/fonts/`; không lấy lại typeface riêng từ demo.

## Tiếng

- Lời bình: preset **Ngọc Linh**, [VieNeu-TTS v3 Turbo](https://huggingface.co/pnnbao-ump/VieNeu-TTS-v3-Turbo), SDK 3.8.5; model và preset Apache-2.0 theo hồ sơ quyền sử dụng đã kiểm của dự án. [MOSS Audio Tokenizer Nano ONNX](https://huggingface.co/OpenMOSS-Team/MOSS-Audio-Tokenizer-Nano-ONNX) theo giấy phép upstream trong hồ sơ model cục bộ. Bản này tái sử dụng nguyên PCM lời V2 đã duyệt, không tải model hay clone giọng mới.
- Nhạc gảy/bass, âm gỗ/kim loại/công tắc, tiếng phòng và thông gió/khu phố: tạo nguyên bản cục bộ bằng `sound.py`. Không dùng thư viện sample, bản nhạc hoặc ghi âm của bên thứ ba.

## Nghiên cứu phương pháp

- shot-composition và motion-art-direction từ [iart-ai/motion-design-skills](https://github.com/iart-ai/motion-design-skills), MIT.
- scripting-and-storyboarding và storytelling-and-narrative từ [social-media-skills/skills](https://github.com/social-media-skills/skills), MIT.
- deck-mix từ AgentSkillDeck, Apache-2.0: tham khảo stem, ducking và mastering; không nhập DSP/tài sản của skill.

Đây là mô hình minh họa hư cấu. Dây và khối sáng diễn tả luồng dữ liệu, không mô tả packet như một vật thể thật chạy trong thành phố. Cần giữ thông tin nguồn/giấy phép khi phân phối kèm mã; người phát hành chịu trách nhiệm đối với tài liệu bổ sung của mình.
