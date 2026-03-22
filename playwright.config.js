const { defineConfig } = require("@playwright/test");

module.exports = defineConfig({
  testDir: "./tests/e2e",
  timeout: 60000,
  expect: {
    timeout: 10000,
  },
  fullyParallel: false,
  retries: 1,
  workers: 1,
  reporter: "list",
  use: {
    viewport: {
      width: 1400,
      height: 900,
    },
  },
  webServer: {
    command: "node tests/server.js",
    url: "http://127.0.0.1:4173/x-post.html",
    reuseExistingServer: !process.env.CI,
    timeout: 30000,
  },
});
