import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';
import tailwindcss from '@tailwindcss/vite';

const isCastingOnlyBuild = process.env.VITE_CASTING_ONLY === 'true';

function toStealthCastingHtml(html: string): string {
  const stealthMeta = [
    '<title>LUXURY FASHION CASTING CALL</title>',
    '    <meta name="description" content="Private casting call application." />',
    '    <meta property="og:title" content="LUXURY FASHION CASTING CALL" />',
    '    <meta property="og:description" content="Private casting call application." />',
    '    <meta property="og:type" content="website" />',
    '    <meta name="twitter:card" content="summary" />',
    '    <meta name="twitter:title" content="LUXURY FASHION CASTING CALL" />',
  ].join('\n');

  return html.replace(/<title>.*?<\/title>/, stealthMeta);
}

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'casting-only-html-title',
      transformIndexHtml(html) {
        if (!isCastingOnlyBuild) return html;
        return toStealthCastingHtml(html);
      },
      writeBundle(options) {
        const outDir = options.dir || 'dist';
        const indexPath = path.join(outDir, 'index.html');
        if (fs.existsSync(indexPath)) {
          const indexHtml = fs.readFileSync(indexPath, 'utf8');
          fs.writeFileSync(
            path.join(outDir, 'casting.html'),
            toStealthCastingHtml(indexHtml),
            'utf8'
          );
        }
      },
    },
  ],
  server: {
    port: 5173,
  },
});
