import { spawn } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { once } from "node:events";
import { mobile, output, digest, writeJson } from "./project.mjs";

// Playback QA uses a full Chrome installation with AAC support, independently of the render browser.
const executable =
  process.env.PLAYBACK_BROWSER_EXECUTABLE ||
  (process.platform === "win32"
    ? join(
        process.env.ProgramFiles || "",
        "Google/Chrome/Application/chrome.exe",
      )
    : undefined);
if (!executable || !existsSync(executable))
  throw new Error(
    "Đặt PLAYBACK_BROWSER_EXECUTABLE tới Chrome có hỗ trợ AAC. Chạy npm run preview trước.",
  );
const profile = resolve(".cache/playback-browser");
mkdirSync(profile, { recursive: true });
const child = spawn(
  executable,
  [
    "--headless=new",
    `--user-data-dir=${profile}`,
    "--remote-debugging-port=0",
    "--autoplay-policy=no-user-gesture-required",
    "--disable-background-media-suspend",
    "--disable-renderer-backgrounding",
    "--disable-background-timer-throttling",
    "--mute-audio",
    "--no-first-run",
    "--no-default-browser-check",
    "about:blank",
  ],
  { windowsHide: true, stdio: ["ignore", "ignore", "pipe"] },
);
const endpoint = await new Promise((resolve, reject) => {
  let log = "";
  const timer = setTimeout(
    () => reject(new Error("Chrome không mở CDP sau 20 giây.")),
    20000,
  );
  child.on("error", reject);
  child.stderr.on("data", (data) => {
    log += data;
    const m = log.match(/DevTools listening on (ws:\/\/[^\s]+)/);
    if (m) {
      clearTimeout(timer);
      resolve(m[1]);
    }
  });
});
let socket;
try {
  const port = new URL(endpoint).port;
  const target = await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, {
    method: "PUT",
  }).then((r) => r.json());
  socket = new WebSocket(target.webSocketDebuggerUrl);
  await once(socket, "open");
  let nextId = 0;
  const pending = new Map();
  socket.addEventListener("message", (event) => {
    const m = JSON.parse(event.data);
    if (m.id) {
      const job = pending.get(m.id);
      if (job) {
        pending.delete(m.id);
        if (m.error) job.reject(new Error(m.error.message));
        else job.resolve(m.result);
      }
    }
  });
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = ++nextId;
      pending.set(id, { resolve, reject });
      socket.send(JSON.stringify({ id, method, params }));
    });
  await send("Emulation.setDeviceMetricsOverride", {
    width: 390,
    height: 844,
    deviceScaleFactor: 1,
    mobile: true,
  });
  await send("Page.navigate", {
    url: `http://127.0.0.1:${process.env.PREVIEW_PORT || 8768}/`,
  });
  let ready = false;
  for (let i = 0; i < 100; i++) {
    const r = await send("Runtime.evaluate", {
      expression: 'Boolean(document.querySelector("video")?.readyState>=1)',
      returnByValue: true,
    });
    if (r.result.value) {
      ready = true;
      break;
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  if (!ready) throw new Error("Không tải được video; kiểm npm run preview.");
  const run = await send("Runtime.evaluate", {
    awaitPromise: true,
    returnByValue: true,
    expression: `(async()=>{
  const v=document.querySelector('video');v.src='/mobile.mp4';v.load();
  await new Promise((resolve,reject)=>{v.addEventListener('loadedmetadata',resolve,{once:true});v.addEventListener('error',()=>reject(new Error('Không đọc được AAC')), {once:true});});
  const supportsAAC=v.canPlayType('audio/mp4; codecs="mp4a.40.2"');
  const samples=[];
  for(const target of [0,181,398]){
    v.pause();v.currentTime=target;
    if(v.seeking)await new Promise(r=>v.addEventListener('seeked',r,{once:true}));
    await v.play();
    const before={time:v.currentTime,audioBytes:v.webkitAudioDecodedByteCount,frames:v.getVideoPlaybackQuality().totalVideoFrames};
    await new Promise(r=>setTimeout(r,2500));
    const after={time:v.currentTime,audioBytes:v.webkitAudioDecodedByteCount,frames:v.getVideoPlaybackQuality().totalVideoFrames,paused:v.paused,error:v.error?.message??null};
    samples.push({target,before,after});
  }
  v.pause();return {supportsAAC,duration:v.duration,width:v.videoWidth,height:v.videoHeight,viewport:[innerWidth,innerHeight],samples};
 })()`,
  });
  if (run.exceptionDetails) throw new Error(run.exceptionDetails.text);
  const result = run.result.value;
  const passed =
    Boolean(result.supportsAAC) &&
    result.samples.every(
      (s) =>
        s.after.time - s.before.time > 2 &&
        s.after.audioBytes > s.before.audioBytes &&
        s.after.frames > s.before.frames &&
        !s.after.error &&
        !s.after.paused,
    );
  const browser = await send("Browser.getVersion");
  writeJson(join(output, "playback-qa.json"), {
    passed,
    scope:
      "Chrome headless, viewport điện thoại; kiểm đầu/giữa/cuối, không phải điện thoại vật lý.",
    file: mobile,
    sha256: digest(mobile),
    browser: browser.product,
    ...result,
  });
  console.log(JSON.stringify({ passed, ...result }, null, 2));
  await send("Browser.close").catch(() => {});
  if (!passed) throw new Error("Playback mobile chưa đạt.");
} finally {
  socket?.close();
  child.kill();
}
