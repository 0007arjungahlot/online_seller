import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm', 'cjs'],
  dts: true,
  splitting: false,
  sourcemap: true,
  clean: true,
  minify: false,
  external: ['react', 'react-dom', 'react-router-dom', '@supabase/supabase-js'],
  esbuildOptions(options) {
    options.jsx = 'automatic';
  },
});
