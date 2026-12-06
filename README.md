# Phía sau nút LIVE

Phim giải thích công nghệ livestream, được dựng bằng **Three.js** và **Remotion** theo phong cách **Tilt-Shift Miniature**.

[Cài đặt](#cài-đặt) · [Sử dụng](#sử-dụng) · [Tùy biến](#tùy-biến) · [Tài liệu](#tài-liệu)

![Thế giới thu nhỏ mô phỏng trường quay, hệ thống xử lý tín hiệu, HLS và trình phát](docs/images/preview.jpg)

Từ một thao tác bấm LIVE, phim đi qua các bước thu nhận tín hiệu, mã hóa, truyền dẫn, phân phối và phát trên thiết bị người xem. Các bối cảnh được xây dựng bằng hình học 3D; camera, vật thể và phụ đề cùng chạy trên một timeline tính theo frame.

| Thời lượng | Độ phân giải | Tốc độ khung hình | Nội dung                   |
| ---------- | ------------ | ----------------- | -------------------------- |
| 06:42      | 1920 × 1080  | 60 fps            | 12 chương, 68 câu lời bình |

## Tổng quan

- **Bối cảnh 3D bằng mã:** trường quay, phòng máy, mạng truyền dẫn, khu phố và thiết bị người xem được tạo từ các khối hình học, vật liệu và ánh sáng.
- **Hoạt cảnh theo timeline:** chuyển động camera, hành động của vật thể và độ sâu trường ảnh được tính từ frame hiện tại.
- **Âm thanh nhiều lớp:** lời bình Ngọc Linh, nhạc, âm thanh môi trường và hiệu ứng được phối thành một master stereo.
- **Hai định dạng xuất:** MP4 cho desktop và mobile, kèm phụ đề SRT, poster và thông tin nguồn.

### Công nghệ

| Thành phần                    | Công nghệ                                               |
| ----------------------------- | ------------------------------------------------------- |
| Dựng hình và vật liệu         | Three.js, React Three Fiber                             |
| Composition, phụ đề và render | React, Remotion                                         |
| Hậu kỳ hình ảnh               | Ambient occlusion, tilt-shift DOF, bloom, color grading |
| Nhạc và hiệu ứng              | Python, NumPy                                           |
| Phối tiếng và xuất MP4        | FFmpeg, FFprobe                                         |
| Lời bình                      | VieNeu-TTS, preset Ngọc Linh; lưu dưới dạng FLAC        |

## Cài đặt

### Yêu cầu

- Node.js **24 hoặc 26** và npm.
- Python **3.12 trở lên**.
- FFmpeg và FFprobe có trong `PATH`.
- Trình duyệt render của Remotion; GPU hỗ trợ WebGL2 giúp rút ngắn thời gian dựng.

### Thiết lập dự án

```sh
git clone https://github.com/leanhquan0211/ttdpt.git
cd ttdpt
npm ci
python -m pip install -r requirements.txt
npx remotion browser ensure
```

Repo có sẵn font và tệp lời bình FLAC. Lệnh dựng phim sử dụng tệp lời bình này, không cần cài backend TTS.

## Sử dụng

### Mở bản xem trước

Chuẩn bị dữ liệu, tạo master âm thanh rồi khởi động Studio:

```sh
npm run assets
npm run audio
npm run dev
```

Mở địa chỉ được in trong terminal và chọn composition **LiveMiniature60**. Studio cho phép xem timeline, di chuyển tới từng frame và kiểm tra hình cùng lời bình.

### Dựng thử

Xuất một số frame đại diện và một đoạn hình ngắn trước khi render toàn bộ:

```sh
npm run frames -- 80,6100,14000,23000
npm run render:smoke -- 60 89
```

Ảnh được lưu trong `.cache/render/proof/`; đoạn thử nằm tại `.cache/render/smoke.mp4`. Hai tham số của `render:smoke` là frame đầu và frame cuối, bao gồm cả hai mốc.

### Dựng toàn bộ phim

```sh
npm run render
npm run export
```

`render` dựng riêng từng chương và phần credits. Các phần đã dựng được tái sử dụng khi hash mã nguồn và nội dung vẫn khớp. `export` ghép hình, thêm master âm thanh, tạo hai MP4 và chạy kiểm tra đầu ra.

Render 3D với hậu kỳ DOF có thể mất nhiều giờ tùy phần cứng. Giảm `MINIATURE_CONCURRENCY` xuống `1` nếu máy thiếu bộ nhớ hoặc GPU quá tải.

### Tệp đầu ra

Mặc định, các tệp được ghi vào `output/final/miniature/`:

| Tệp                                                | Nội dung                                        |
| -------------------------------------------------- | ----------------------------------------------- |
| `PHIA-SAU-NUT-LIVE-TILT-SHIFT-NGOCLINH-60FPS.mp4`  | Desktop: H.264, 1080p60, MP3 stereo 320 kb/s    |
| `PHIA-SAU-NUT-LIVE-TILT-SHIFT-NGOCLINH-MOBILE.mp4` | Mobile: cùng hình H.264, AAC-LC stereo 256 kb/s |
| `subtitles_vi.srt`                                 | Phụ đề tiếng Việt                               |
| `poster.jpg`                                       | Ảnh đại diện                                    |
| `delivery.json`                                    | Thông số, checksum và kết quả kiểm kỹ thuật     |
| `CREDITS.md`, `LICENSE-LEMO*.txt`                  | Nguồn và giấy phép thành phần                   |

Hai MP4 có khung ngang **16:9** và phụ đề tích hợp vào hình. Bản mobile phù hợp xem toàn màn hình khi xoay ngang thiết bị. Các tệp xuất và cache được loại khỏi Git, tạo lại bằng các lệnh trên.

Để xuất sang thư mục khác, đặt `OUTPUT_DIR`. Ví dụ trong PowerShell:

```powershell
$env:OUTPUT_DIR = 'output/my-video'
npm run export
```

Lệnh xuất từ chối ghi đè MP4 đã tồn tại. Khi đã có bản desktop và master, có thể tạo riêng bản mobile bằng `npm run mobile`.

### Xem phim đã xuất

```sh
npm run preview
```

Mở URL trong terminal để phát phim và tải MP4. Trình xem tự chọn bản desktop MP3 nếu trình duyệt không hỗ trợ AAC. Chỉ bật thêm SRT rời khi cần, tránh hiển thị hai lớp phụ đề.

## Tùy biến

### Nội dung và bối cảnh

| Tệp                                                                      | Nội dung chỉnh sửa                                                          |
| ------------------------------------------------------------------------ | --------------------------------------------------------------------------- |
| [config/video.json](config/video.json)                                   | Tiêu đề, thông số composition, đường dẫn âm thanh, tên tệp xuất và credits  |
| [references/timeline.json](references/timeline.json)                     | Chương, lời hiển thị, phụ đề, thời gian, chủ thể, hành động và đường camera |
| [references/voice.json](references/voice.json)                           | Nguồn giọng, định dạng âm thanh, số mẫu và checksum                         |
| [src/scenes/miniature/world.mjs](src/scenes/miniature/world.mjs)         | Hình học, vật liệu, ánh sáng, bối cảnh và hoạt cảnh 3D                      |
| [src/scenes/miniature/post.mjs](src/scenes/miniature/post.mjs)           | DOF, AO, bloom và màu sắc                                                   |
| [src/compositions/LiveMiniature.tsx](src/compositions/LiveMiniature.tsx) | Ghép thế giới 3D, lời bình, phụ đề và credits                               |
| [scripts/sound.py](scripts/sound.py)                                     | Nhạc, âm thanh môi trường và thời điểm hiệu ứng                             |

Với một chủ đề mới, bắt đầu từ kịch bản lời và kế hoạch hình: mỗi câu cần có bối cảnh, chủ thể và hành động cụ thể. Sau đó chỉnh timeline và triển khai bối cảnh tương ứng trong `world.mjs`. Các trường `subject`, `action`, `move` và `angle` phải có cách xử lý trong engine.

Các mesh 3D và đường camera được điều khiển bằng mã; chỉnh chúng trong mã nguồn thay vì thao tác trực tiếp từng mesh trong Studio.

### Quy ước thời gian

Timeline sử dụng số frame nguyên, với mốc kết thúc `to` không bao gồm trong khoảng:

| Trường                            | Hệ tọa độ thời gian      |
| --------------------------------- | ------------------------ |
| `scene.from`                      | Frame tính từ đầu phim   |
| `cue.from`                        | Frame tính từ đầu chương |
| `caption.from/to`, `shot.from/to` | Frame tính từ đầu phim   |
| `cameraFrom`, `cameraTo`          | Frame tính từ đầu phim   |

Các shot phải nối kín và nằm trong khoảng của câu tương ứng. Những nhịp hành động dùng chung `cameraId` tiếp nối cùng một chuyển động camera.

Pipeline âm thanh sử dụng **stereo 48 kHz, PCM 16-bit, 60 fps**, tương ứng **800 mẫu/kênh/frame**. Khi thay lời bình, cập nhật tệp FLAC, số mẫu và checksum trong hồ sơ giọng; đồng bộ lại phụ đề, shot và tổng thời lượng. Nếu đổi FPS hoặc sample rate, cần điều chỉnh cả bộ tổng hợp âm thanh và các phép kiểm timeline.

### Biến môi trường

| Biến                          | Chức năng                         | Mặc định                      |
| ----------------------------- | --------------------------------- | ----------------------------- |
| `OUTPUT_DIR`                  | Thư mục xuất phim                 | `output/final/miniature`      |
| `MINIATURE_CONCURRENCY`       | Số luồng render                   | `2`                           |
| `PYTHON_PATH`                 | Trình thông dịch Python           | `python`                      |
| `FFMPEG_PATH`                 | Chương trình FFmpeg               | `ffmpeg`                      |
| `FFPROBE_PATH`                | Chương trình FFprobe              | `ffprobe`                     |
| `REMOTION_BROWSER_EXECUTABLE` | Browser render tùy chọn           | Browser của Remotion          |
| `PLAYBACK_BROWSER_EXECUTABLE` | Chrome dùng cho kiểm playback AAC | Chrome cài chuẩn trên Windows |
| `PREVIEW_PORT`                | Cổng trình xem MP4                | `8768`                        |

## Kiểm tra

```sh
npm run typecheck
npm run lint
npm test
npm run audit:source
```

Sau khi xuất phim:

```sh
npm run verify
```

`verify` giải mã toàn bộ hai MP4, kiểm số frame, timestamp, đoạn hình đen và mức âm; đối chiếu âm thanh với master và so sánh bitstream hình giữa hai bản. Kết quả được ghi vào `delivery.json`.

Để kiểm phát AAC bằng Chrome, giữ `npm run preview` đang chạy và thực hiện trong terminal khác:

```sh
npm run verify:playback
```

Phép kiểm sử dụng viewport điện thoại tại ba điểm đầu, giữa và cuối phim. Trên macOS/Linux hoặc khi Chrome nằm ở vị trí khác, đặt `PLAYBACK_BROWSER_EXECUTABLE` tới chương trình Chrome.

## Cấu trúc thư mục

```text
src/             Composition, thế giới 3D, hậu kỳ và font loader
config/          Cấu hình phim
references/      Timeline và hồ sơ nguồn âm thanh
public/          Font, lời bình và tài nguyên dùng khi render
scripts/         Dựng hình, phối tiếng, xuất phim và kiểm tra
tests/           Kiểm timeline, phụ đề và dữ liệu âm thanh
docs/            Hình minh họa, thiết kế phim và nguồn tham khảo
.agents/         Hướng dẫn làm việc với mã nguồn
```

Các thư mục `.cache/`, `public/audio/generated/`, `public/miniature/` và `output/` chứa dữ liệu sinh trong quá trình dựng. Gói mã nguồn cần giữ dependency lock, font, tệp FLAC, config và timeline để tái tạo phim.

## Tài liệu

- [Thiết kế phim và ngôn ngữ hình ảnh](docs/miniature/TREATMENT.md)
- [Nghiên cứu dàn cảnh](docs/miniature/RESEARCH.md)
- [Nguồn tài nguyên và công nghệ](docs/miniature/CREDITS.md)

## Nhóm thực hiện

Project 1 — Công nghệ truyền thông đa phương tiện, Trường Đại học Công nghệ Thông tin.

| Thành viên         | MSSV     |
| ------------------ | -------- |
| Lê Anh Quân        | 23521254 |
| Trương Trọng Phúc  | 23521225 |
| Phạm Tân Thành Nam | 23520985 |

## Giấy phép thành phần

Thông tin nguồn và điều kiện sử dụng được liệt kê trong [CREDITS.md](docs/miniature/CREDITS.md). Mã hậu kỳ thích nghi từ Lemo đi kèm [thông báo MIT](docs/miniature/LICENSE-LEMO-MIT.txt); font Be Vietnam Pro sử dụng [SIL Open Font License 1.1](public/fonts/OFL-BeVietnamPro.txt). Remotion áp dụng giấy phép riêng của thư viện.
