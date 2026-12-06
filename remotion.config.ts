import { Config } from "@remotion/cli/config";
// Default to Remotion's bundled browser. An explicit environment override is optional.
if (process.env.REMOTION_BROWSER_EXECUTABLE) {
  Config.setBrowserExecutable(process.env.REMOTION_BROWSER_EXECUTABLE);
  Config.setChromeMode("chrome-for-testing");
}
Config.setConcurrency(2);
Config.setCodec("h264");
Config.setAudioCodec("aac");
Config.setCrf(17);
Config.setVideoImageFormat("jpeg");
Config.setChromiumOpenGlRenderer("angle");
