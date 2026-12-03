import path from "path";
import fs from "fs";
import crypto from "crypto";
import { fileURLToPath } from "url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";
import { VitePWA } from "vite-plugin-pwa";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * singlefile 打包后 index.html 在 workbox 清单里是 revision: null，
 * 内容变了 sw.js 也不会变，用户会一直用旧缓存。
 * 这里按 index.html 内容算哈希写回清单，保证每次改版都能触发更新。
 */
function indexHtmlRevision(): Plugin {
  return {
    name: "index-html-revision",
    apply: "build",
    enforce: "post",
    closeBundle() {
      const swPath = path.resolve(__dirname, "dist/sw.js");
      const htmlPath = path.resolve(__dirname, "dist/index.html");
      if (!fs.existsSync(swPath) || !fs.existsSync(htmlPath)) return;
      const hash = crypto
        .createHash("md5")
        .update(fs.readFileSync(htmlPath))
        .digest("hex")
        .slice(0, 12);
      const sw = fs
        .readFileSync(swPath, "utf8")
        .replace(
          /{url:"index\.html",revision:null}/g,
          `{url:"index.html",revision:"${hash}"}`,
        );
      fs.writeFileSync(swPath, sw);
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  // 相对路径：放在 GitHub Pages 的子路径下也能正常加载
  base: "./",
  plugins: [
    react(),
    tailwindcss(),
    viteSingleFile(),
    VitePWA({
      registerType: "autoUpdate",
      injectRegister: "inline",
      manifest: {
        name: "专升本英语词汇特训",
        short_name: "词汇特训",
        description: "专升本英语词汇记忆、默写与复习训练",
        lang: "zh-CN",
        start_url: "./",
        scope: "./",
        display: "standalone",
        orientation: "portrait",
        background_color: "#f3f4fb",
        theme_color: "#4f46e5",
        icons: [
          { src: "icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
          { src: "icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
          { src: "icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        // singlefile 已把所有 js/css 内联进 index.html，其余资源由 public 目录带入，
        // 这里只 glob html，避免同一资源在清单里出现两次导致 revision 冲突
        globPatterns: ["index.html"],
        navigateFallback: "index.html",
        cleanupOutdatedCaches: true,
      },
    }),
    indexHtmlRevision(),
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
});
