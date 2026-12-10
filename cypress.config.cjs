const { defineConfig } = require('cypress');

module.exports = defineConfig({
  video: true,
  videoCompression: 32,
  screenshotsFolder: 'outputs/prelab-modul5/cypress-6-alur/screenshots',
  videosFolder: 'outputs/prelab-modul5/cypress-6-alur/videos',
  viewportWidth: 1120,
  viewportHeight: 800,
  e2e: {
    baseUrl: 'http://127.0.0.1:3215',
    defaultCommandTimeout: 10000,
    supportFile: false,
  },
});
