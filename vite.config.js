import { defineConfig } from 'vite'

export default defineConfig({
  server: {
    fs: {
      // Preserve Vite's defaults and keep local source material out of dev requests.
      deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.private/**', '**/.review/**', '**/*.pdf'],
    },
  },
})
