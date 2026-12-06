# Phía sau nút LIVE

Phim giải thích hành trình livestream bằng **thế giới Tilt-Shift Miniature 3D dựng bằng code**: trường quay → capture → encoder → uplink → HLS → CDN → bộ đệm → người xem.

**06:42.417 · 1920 × 1080 · 60 fps · 24.145 frame · 68 câu · 12 chương.** Hình có 98 nhịp hành động / 95 camera take. Các mệnh đề cùng chủ thể có thể dùng chung camera để người xem theo kịp.

## Hai bản final

File bàn giao trong [output/final/miniature/](output/final/miniature/) trên máy sản xuất; thư mục này được loại khỏi Git và không có trong bản clone.

| Bản | File | Hình | Tiếng |
| --- | --- | --- | --- |
| Desktop đã duyệt | PHIA-SAU-NUT-LIVE-TILT-SHIFT-NGOCLINH-60FPS.mp4 | H.264 High, YUV420p, BT.709, 1080p60 | MP3 stereo 48 kHz, 320 kb/s |
| Mobile | PHIA-SAU-NUT-LIVE-TILT-SHIFT-NGOCLINH-MOBILE.mp4 | Cùng bitstream hình với desktop | AAC-LC stereo 48 kHz, 256 kb/s |

Mobile giữ khung ngang 16:9, phù hợp xem toàn màn hình khi xoay điện thoại; không phải bố cục dọc 9:16. Hai MP4 có faststart. AAC mã hóa trực tiếp từ master lossless, không chuyển tiếp từ MP3. Hồ sơ kiểm thử ghi môi trường đã thử; chưa thử điện thoại vật lý.

Chạy `npm run preview` sau khi có MP4 để mở trình xem final cục bộ (URL được in ra), có nút tải hai bản. Browser không hỗ trợ AAC, ví dụ browser tích hợp VS Code, sẽ tự phát desktop MP3 để có tiếng.

Kèm poster, SRT tiếng Việt, credits, giấy phép và delivery.json ghi thông số/SHA256/QA. Phụ đề đã đốt vào hình; tránh bật thêm SRT gây hai lớp chữ.

## Video được tạo bằng code như thế nào?

- [world.mjs](src/scenes/miniature/world.mjs) dựng phòng, thành phố, người, thiết bị, cây, dây và màn hình từ hình học Three.js. Không dùng ảnh AI, video nền hoặc mô hình demo làm cảnh.
- [timeline.json](references/timeline.json) là nguồn duy nhất cho lời hiển thị, mốc câu/chương, phụ đề, chủ thể, hành động và đường camera. Thời gian dùng số frame nguyên.
- [LiveMiniature.tsx](src/compositions/LiveMiniature.tsx) dùng `useCurrentFrame()` và FPS để cập nhật hình, phụ đề và credits. Chuyển động không dùng CSS animation hoặc đồng hồ hệ thống.
- [post.mjs](src/scenes/miniature/post.mjs) thực hiện AO, DOF tilt-shift, bloom và chỉnh màu. Phần thích nghi từ Lemo giữ thông báo MIT.
- [sound.py](scripts/sound.py) tổng hợp nhạc, ambience và Foley bằng NumPy. [pipeline.mjs](scripts/pipeline.mjs) duck nhạc dưới lời và mastering hai lượt về −16 LUFS.
- Lời Ngọc Linh là **TTS đã được người dùng duyệt**, lưu lossless trong [ngoc-linh.flac](public/audio/source/ngoc-linh.flac). Model, môi trường TTS và tài khoản dịch vụ không được đóng gói.

```text
config + timeline + hình học Three.js → Remotion → các phần hình H.264
lời FLAC + nhạc/ambience/Foley bằng mã → FFmpeg → master PCM
                                     ↓
                   ghép desktop + mobile → kiểm → bàn giao
```

## Cài và mở Studio

Yêu cầu: **Node.js 24 hoặc 26**, npm, **Python 3.12 trở lên** (đã kiểm 3.14.7), FFmpeg/FFprobe trên PATH và browser do Remotion cung cấp. GPU WebGL2 giúp dựng nhanh hơn. Browser/phần cứng khác có thể gây sai khác nhỏ ở hậu kỳ; không cam kết hash MP4 dựng lại giống file đã duyệt.

```sh
git clone https://github.com/leanhquan0211/ttdpt.git
cd ttdpt
npm ci
python -m pip install -r requirements.txt
npx remotion browser ensure
npm run assets
npm run audio
npm run dev
```

Mở URL Studio được in ra, chọn **LiveMiniature60**. `assets` chỉ tạo props trung gian; `audio` giải mã lời, kiểm hash PCM, tạo ba stem nền và master. Cài npm không tự gọi FFmpeg, TTS hoặc tải trọng số AI.

Có thể tạo và kích hoạt `.venv` trước khi cài Python requirements. Biến môi trường tùy chọn: `PYTHON_PATH`, `FFMPEG_PATH`, `FFPROBE_PATH`. Renderer mặc định dùng browser Remotion; `REMOTION_BROWSER_EXECUTABLE` chỉ dùng khi chủ động chọn browser khác. Không ghi đường dẫn máy cá nhân vào nguồn.

## Dựng và xuất phim

```sh
npm run typecheck
npm run lint
npm test
npm run frames -- 80,6100,14000,23000
npm run render:smoke -- 60 89
npm run render
npm run export
npm run verify
```

Ảnh kiểm và smoke nằm trong `.cache/render/`. Smoke dựng một đoạn hình 30 frame để kiểm môi trường. `render` dựng từng chương và credits, kiểm callback mỗi frame, lưu hash nguồn/phần hình; chỉ dùng lại cache còn khớp. Có thể đặt `MINIATURE_CONCURRENCY=1` khi thiếu RAM/GPU. Dựng 24.145 frame 3D với DOF có thể mất nhiều giờ.

`export` kiểm đủ các phần, ghép hình, phối master vào hai MP4, xuất SRT/credits rồi chạy verify. Lệnh từ chối ghi đè final. Muốn dựng bản mới, đặt `OUTPUT_DIR` tới thư mục khác. Ví dụ PowerShell:

```powershell
$env:OUTPUT_DIR = 'output/new-delivery'
npm run export
```

Nếu đã có desktop và master, chạy `npm run mobile` để tạo AAC, sau đó `npm run verify`. Verify giải mã toàn bộ hai phim, kiểm số frame, PTS i/60, hình đen, mức âm; đối chiếu từng cửa sổ âm thanh 0,25 giây với master và kiểm cùng bitstream hình. AAC được phép có ít hơn 1.024 mẫu đệm cuối, không được thiếu mẫu vùng nội dung.

Khi preview đang chạy, `npm run verify:playback` thử bản AAC ở đầu/giữa/cuối bằng Chrome headless với viewport điện thoại, kiểm tiến thời gian và byte giải mã hình/tiếng. Trên Windows dùng Chrome cài chuẩn; nền tảng khác đặt `PLAYBACK_BROWSER_EXECUTABLE` tới Chrome. Đây không phải thử trên điện thoại vật lý.

Cần xem ảnh đầu/giữa/cuối hành động và phát video với tiếng để duyệt mỹ thuật. Kiểm codec/callback không chứng minh cảnh đẹp hoặc đúng ý.

## Tạo phim tương tự

1. Viết treatment và kịch bản hai cột lời/hình. Xem [treatment](docs/miniature/TREATMENT.md) và [nghiên cứu](docs/miniature/RESEARCH.md). Mỗi câu có địa điểm, chủ thể, hành động và kết quả; không ép số lượng cut.
2. Tạo/thu lời bằng giọng có quyền sử dụng. Nghe thử thuật ngữ trong cả câu, duyệt nhịp rồi chốt timeline. Giữ đệm đầu câu, tách chữ hiển thị với cách viết cho TTS. Dự án không kèm lệnh/model VieNeu hay VoiceStudio; dựng lại phim hiện tại dùng FLAC đã duyệt.
3. Sửa [video.json](config/video.json), thay FLAC và cập nhật [voice.json](references/voice.json) sau khi duyệt: SHA256 file, SHA256 dữ liệu PCM signed-16 little-endian, số mẫu/kênh và nguồn giọng. Chuẩn pipeline hiện tại: stereo 48 kHz / 60 fps, **800 mẫu/kênh/frame**. Đổi FPS/sample rate cần sửa và kiểm cả bộ tổng hợp tiếng.
4. Sửa [timeline.json](references/timeline.json): `scene.from` là frame toàn phim; `cue.from` là frame trong chương; `caption.from/to`, `shot.from/to` và `cameraFrom/To` là frame toàn phim. `to` là kết thúc không bao gồm. Shot nối kín và nằm trong cue; `cameraId` chung giữ chuyển động xuyên nhiều nhịp. Đồng bộ duration, creditsFrom, số mẫu lời và các baseline test khi đổi kịch bản.
5. Dựng bối cảnh/hành động trong [world.mjs](src/scenes/miniature/world.mjs). Subject phải là target có thật; action/move/angle cần cách xử lý tương ứng trong engine. Chủ đề mới cần viết cảnh mới, không chỉ sửa JSON. Tạo môi trường đầy đủ ngay đầu cảnh, chủ thể đủ lớn, dải nét theo chủ thể, tránh chữ che hành động.
6. Chỉnh [sound.py](scripts/sound.py), căn Foley với thao tác; chạy audio, ảnh, smoke, test rồi render. Nghe/xem trước khi bàn giao.

Mesh, camera và timeline sinh bằng dữ liệu/code; Studio không sửa trực tiếp từng mesh 3D. Credits lấy từ config. Không tự thêm thông tin trường/lớp/giảng viên/thành viên chưa được cung cấp.

## Cây nguồn

```text
src/                     composition, thế giới 3D, hậu kỳ, font loader
config/video.json        thông số, tên output, credits
references/              timeline, nguồn giọng, baseline đã duyệt
scripts/                 dựng hình, tổng hợp/phối tiếng, xuất và kiểm
tests/                   kiểm timeline, caption, WAV và nguồn lời
public/audio/source/     FLAC cần thiết để dựng lại
public/fonts/            font và giấy phép OFL
docs/miniature/           treatment, nghiên cứu, báo cáo, nguồn/giấy phép
.agents/skills/          hai skill được AGENTS.md sử dụng
.cache/                  trung gian dựng/phối tiếng, ignore Git
public/audio/generated/  master sinh lại, ignore Git
public/miniature/         props sinh lại, ignore Git
output/                  hai final và tài liệu bàn giao, ignore Git
```

## Đóng gói và Git

Repo mã nguồn: [leanhquan0211/ttdpt](https://github.com/leanhquan0211/ttdpt).

Chạy `npm run audit:source` để đọc danh sách Git sẽ nhận (kể cả file chưa track), kiểm blob lớn, binary/tồn dư, đường dẫn máy cá nhân và một số mẫu giống bí mật. Lệnh không stage, commit hoặc push; kiểm hỗ trợ này không thay cho duyệt nội dung.

Gói nguồn phải giữ package-lock.json, requirements.txt, font/giấy phép, FLAC, config, timeline và mã hiện hành. Không kèm node_modules, .venv, cache, model hoặc MP4. Giao hai phim riêng cùng delivery.json/notices để tránh file lớn trong lịch sử Git. Khi đóng ZIP nguồn, giữ .gitignore, .node-version, .npmrc và .agents; không kèm .git.

Chưa chọn giấy phép tổng thể cho mã do nhóm viết; thành phần bên thứ ba theo giấy phép riêng. Xem [credits và quyền sử dụng](docs/miniature/CREDITS.md).
