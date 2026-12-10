import os from "node:os";
import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    env: {
      MONGODB_URI: "mongodb://127.0.0.1:27017/sukipass_test",
      JWT_SECRET: "test-secret",
      UPLOADS_DIR: path.join(os.tmpdir(), "sukipass-test-uploads"),
    },
    setupFiles: ["test/setup.ts"],
    // Every test file shares the one test database.
    fileParallelism: false,
  },
});
