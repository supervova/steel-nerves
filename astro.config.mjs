import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://nerves-of-steel.test',
  output: 'static',
  trailingSlash: 'ignore',
  build: {
    format: 'directory',
    inlineStylesheets: 'never',
  },
  vite: {
    server: { strictPort: true },
    build: { cssCodeSplit: true },
  },
});
