import { createApp } from "./app";
import { config } from "./config";
import { connectDb } from "./db";
import "./models";
import { ensureUploadDirs } from "./uploads";

await connectDb();
ensureUploadDirs();
// No host given: listen on every network interface, so the phone on the hotspot can reach it.
createApp().listen(config.port, () => {
  console.log(`SukiPass API on http://0.0.0.0:${config.port}`);
});
