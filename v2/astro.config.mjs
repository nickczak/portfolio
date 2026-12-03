// @ts-check
import { defineConfig } from 'astro/config';

import tailwindcss from '@tailwindcss/vite';

// https://astro.build/config
// v2 deploys at the domain root by default. Set `base` (e.g. '/portfolio/v2')
// to publish it under a subpath; every internal link reads BASE_URL.
export default defineConfig({
  site: 'https://nickczak.github.io',
  vite: {
    plugins: [tailwindcss()]
  }
});
