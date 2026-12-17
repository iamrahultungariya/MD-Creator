import { defineConfig, Plugin } from 'vite';
import react from '@vitejs/plugin-react-swc';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import path from 'path';
import fs from 'fs';

const pkg = JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, 'package.json'), 'utf-8'));
const APP_VERSION: string = pkg.version || '2.3.0';
const BUILD_ID: string = `${APP_VERSION}-${Date.now()}`;

function versionJsonPlugin(): Plugin {
  return {
    name: 'generate-version-json',
    buildStart() {
      try {
        const versionData = {
          version: APP_VERSION,
          buildId: BUILD_ID,
          builtAt: Date.now(),
        };
        const pubPath = path.resolve(import.meta.dirname, 'public/version.json');
        fs.writeFileSync(pubPath, JSON.stringify(versionData, null, 2));
      } catch (err) {
        console.warn('[versionJsonPlugin] Failed to write version.json:', err);
      }
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url && req.url.startsWith('/version.json')) {
          res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
          res.setHeader('Pragma', 'no-cache');
          res.setHeader('Expires', '0');
        }
        next();
      });
    }
  };
}

// https://vite.dev/config/
export default defineConfig({
  server: {
    port: 5173,
    host: true
  },
  optimizeDeps: {
    exclude: ['pdfjs-dist'],
  },
  define: {
    __APP_BUILD_ID__: JSON.stringify(BUILD_ID),
  },
  plugins: [
    versionJsonPlugin(),
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.png', 'favicon-32x32.png', 'apple-touch-icon.png', 'logo.png', 'MD Writer logo.png'],
      manifest: {
        name: 'WriterMD — Offline-First Markdown Editor',
        short_name: 'WriterMD',
        description: 'A clean, fast, offline-first Markdown editor and writing studio.',
        theme_color: '#0a0a0a',
        background_color: '#0a0a0a',
        display: 'standalone',
        orientation: 'portrait-primary',
        start_url: '/',
        scope: '/',
        icons: [
          {
            src: '/logo.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any'
          },
          {
            src: '/logo.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any'
          },
          {
            src: '/logo.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable'
          }
        ]
      },
      injectRegister: null,
      devOptions: {
        enabled: false,
      },
      workbox: {
        skipWaiting: true,
        clientsClaim: true,
        cleanupOutdatedCaches: true,
        globPatterns: ['**/*.{js,css,html,ico,png,svg,webp,woff2,woff,ttf}'],
        globIgnores: [
          '**/vendor-mermaid*',
          '**/vendor-echarts*',
          '**/vendor-pdf*',
          '**/vendor-docx*',
          '**/vendor-katex*',
          '**/*KaTeX_*',
          '**/mimo/**',
          '**/FeedBackCharater/**',
          '**/video-assets/**',
          '**/og-image.png',
          '**/apple-touch-icon.png',
          '**/*.map',
          '**/*.wasm',
          '**/version.json'
        ],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        runtimeCaching: [
          {
            urlPattern: /\/(mimo|FeedBackCharater|video-assets)\/.*\.(png|jpg|jpeg|webp)$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'static-media-assets',
              expiration: {
                maxEntries: 60,
                maxAgeSeconds: 60 * 60 * 24 * 30, // 30 days
              },
            },
          },
          {
            urlPattern: /.*(vendor-(mermaid|echarts|pdf|docx|genai|katex|codemirror-vim|codemirror-languages)|KaTeX_).*\.(js|woff2|woff|ttf)$/,
            handler: 'CacheFirst',
            options: {
              cacheName: `heavy-dynamic-chunks-v${APP_VERSION}`,
              expiration: {
                maxEntries: 120,
                maxAgeSeconds: 60 * 60 * 24 * 30, // 30 days
              },
            },
          },
          {
            urlPattern: /\.wasm$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: `typst-wasm-v${APP_VERSION}`,
              expiration: {
                maxEntries: 4,
                maxAgeSeconds: 60 * 60 * 24 * 30, // 30 days
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'google-fonts-stylesheets',
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-webfonts',
              expiration: {
                maxEntries: 30,
                maxAgeSeconds: 60 * 60 * 24 * 365, // 1 year
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
        ],
      }
    })
  ],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src')
    }
  },
  build: {
    target: 'es2022',
    minify: 'oxc',
    sourcemap: false,
    reportCompressedSize: false,
    cssCodeSplit: true,
    chunkSizeWarningLimit: 4000,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (
              id.includes('react/') ||
              id.includes('react-dom/') ||
              id.includes('react-router/') ||
              id.includes('react-router-dom/') ||
              id.includes('scheduler/')
            ) {
              return 'vendor-react';
            }
            if (id.includes('mermaid')) {
              return 'vendor-mermaid';
            }
            if (id.includes('echarts') || id.includes('zrender')) {
              return 'vendor-echarts';
            }
            if ((id.includes('/node_modules/katex/') || id.includes('\\node_modules\\katex\\')) && !id.endsWith('.css')) {
              return 'vendor-katex';
            }
            if (id.includes('@replit/codemirror-vim')) {
              return 'vendor-codemirror-vim';
            }
            if (id.includes('@codemirror/language-data')) {
              return 'vendor-codemirror-languages';
            }
            if (id.includes('@codemirror') || id.includes('codemirror')) {
              return 'vendor-codemirror';
            }
            if (id.includes('@google/genai')) {
              return 'vendor-genai';
            }
            if (
              id.includes('react-markdown') ||
              id.includes('remark') ||
              id.includes('rehype') ||
              id.includes('micromark') ||
              id.includes('unist') ||
              id.includes('vfile') ||
              id.includes('mdast') ||
              id.includes('hast')
            ) {
              return 'vendor-markdown';
            }
            if (id.includes('@tanstack')) {
              return 'vendor-query';
            }
            if (id.includes('dexie')) {
              return 'vendor-dexie';
            }
            if (id.includes('@supabase')) {
              return 'vendor-supabase';
            }
            if (id.includes('framer-motion')) {
              return 'vendor-animation';
            }
            if (id.includes('docx')) {
              return 'vendor-docx';
            }
            if (id.includes('pdfjs-dist')) {
              return 'vendor-pdfjs';
            }
            if (id.includes('lucide-react')) {
              if (id.includes('/icons/')) {
                return undefined;
              }
              return 'vendor-ui';
            }
            if (id.includes('zustand') || id.includes('clsx') || id.includes('tailwind-merge')) {
              return 'vendor-ui';
            }
          }
        }
      }
    }
  }
});
