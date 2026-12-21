// vite.config.js — Relative base so builds work cleanly on both localhost and GitHub Pages subpaths
import { defineConfig } from 'vite';

export default defineConfig({
    base: './'
});
