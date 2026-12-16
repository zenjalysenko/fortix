import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    rollupOptions: {
      // Reuse the cached WebGL library when only site content or gameplay changes.
      output: { manualChunks: { three: ['three'] } },
    },
  },
});
