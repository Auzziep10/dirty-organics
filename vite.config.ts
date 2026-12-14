import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';
import tailwindcss from '@tailwindcss/vite';

const isCastingOnlyBuild = process.env.VITE_CASTING_ONLY === 'true';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'casting-only-html-title',
      transformIndexHtml(html) {
        if (!isCastingOnlyBuild) return html;
        return html.replace(
          /<title>.*?<\/title>/,
          '<title>LUXURY BRAND CASTING CALL</title>'
        );
      },
    },
  ],
  server: {
    port: 5173,
  },
});
