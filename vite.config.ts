import { defineConfig } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import tsConfigPaths from "vite-tsconfig-paths";
import { nitro } from "nitro/vite";

export default defineConfig({
  plugins: [
    tsConfigPaths(),
    tailwindcss(),
    tanstackStart({
      server: { entry: "server" },
    }),
    nitro(), // این پلاگین برای انتشار روی Vercel، Netlify یا سرور شخصی ضروری است
    viteReact(),
  ],
  // تنظیمات زیر برای زمانی است که می‌خواهید بیلد بگیرید
  build: {
    // این بخش به Vite می‌گوید که خروجی را در پوشه .output قرار دهد (مربوط به Nitro)
    outDir: ".output/public", 
  },
});