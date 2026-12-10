import { defineConfig } from '@playwright/test';

const existingServer = process.env.TYPING_TRAINER_URL;

export default defineConfig({
  testDir: './tests',
  use: { baseURL: existingServer ?? 'http://127.0.0.1:4174', channel: 'msedge' },
  webServer: existingServer ? undefined : {
    command: 'npm run dev -- --port 4174 --strictPort',
    url: 'http://127.0.0.1:4174',
  },
});
