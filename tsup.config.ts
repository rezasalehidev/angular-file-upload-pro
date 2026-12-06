import { defineConfig } from 'tsup';

export default defineConfig({
  entry: {
    index: 'src/public-api.ts',
  },
  format: ['esm', 'cjs'],
  dts: true,
  sourcemap: true,
  clean: true,
  splitting: true,
  treeshake: true,
  external: ['@angular/common', '@angular/core', 'rxjs'],
  target: 'es2022',
});
