import { loadFont } from "@remotion/fonts";
import { staticFile } from "remotion";

export const bodyFont = "Be Vietnam Pro";

loadFont({
  family: bodyFont,
  url: staticFile("fonts/BeVietnamPro-Regular.ttf"),
});
loadFont({
  family: bodyFont,
  weight: "500",
  url: staticFile("fonts/BeVietnamPro-Medium.ttf"),
});
loadFont({
  family: bodyFont,
  weight: "700",
  url: staticFile("fonts/BeVietnamPro-Bold.ttf"),
});
