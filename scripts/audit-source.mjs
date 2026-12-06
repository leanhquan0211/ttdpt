import { execFileSync } from "node:child_process";
import { statSync, readFileSync, existsSync } from "node:fs";
import { extname } from "node:path";
import { root } from "./project.mjs";

// Read-only: include untracked source, respect .gitignore; never stage or commit.
const files = execFileSync(
  "git",
  ["ls-files", "--cached", "--others", "--exclude-standard", "-z"],
  { cwd: root, encoding: "utf8", maxBuffer: 16 * 1024 * 1024 },
)
  .split("\0")
  .filter(Boolean);
const errors = [];
let bytes = 0;
for (const file of files) {
  if (!existsSync(file)) {
    errors.push({ file, reason: "File trong index đã mất" });
    continue;
  }
  const size = statSync(file).size;
  bytes += size;
  if (size >= 100 * 1024 * 1024) errors.push({ file, reason: "Blob ≥100 MiB" });
  if (
    /(?:^|\/)(?:\.setup|\.tools|output|node_modules|gallery|logs)\//.test(
      file,
    ) ||
    /\.(?:onnx|mp4|exe|dll|zip)$/i.test(file)
  )
    errors.push({ file, reason: "Tồn dư hoặc binary không thuộc nguồn" });
  if (
    [
      ".ts",
      ".tsx",
      ".mjs",
      ".py",
      ".json",
      ".md",
      ".yml",
      ".yaml",
      ".txt",
    ].includes(extname(file)) &&
    size < 5 * 1024 * 1024
  ) {
    const text = readFileSync(file, "utf8");
    // Emit paths only; never print possible credentials.
    if (
      /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|\bgh[pousr]_[A-Za-z0-9]{30,}|\bAKIA[A-Z0-9]{16}\b|\bsk-(?:proj-)?[A-Za-z0-9_-]{30,}/.test(
        text,
      )
    )
      errors.push({ file, reason: "Có mẫu giống bí mật; cần kiểm thủ công" });
    if (
      !file.startsWith(".agents/") &&
      /[A-Z]:[\\/](?:Users|OneDrive|Scoop|Program Files)[\\/]/.test(text)
    )
      errors.push({ file, reason: "Đường dẫn máy cá nhân" });
  }
}
for (const file of [
  "package-lock.json",
  "README.md",
  "references/timeline.json",
  "public/audio/source/ngoc-linh.flac",
])
  if (!files.includes(file))
    errors.push({ file, reason: "Thiếu trong gói nguồn Git" });
console.log(
  JSON.stringify(
    { passed: !errors.length, files: files.length, sourceBytes: bytes, errors },
    null,
    2,
  ),
);
if (errors.length) process.exitCode = 1;
