import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const isGitHubActions = process.env.GITHUB_ACTIONS === 'true';
const repoName = process.env.GITHUB_REPOSITORY?.split('/')[1];
const base = isGitHubActions && repoName ? `/${repoName}/` : '/';

export default defineConfig({
    base,
    plugins: [
        react(),
        VitePWA({
            registerType: 'autoUpdate',
            includeAssets: ['icon.svg'],
            manifest: {
                name: 'Harmony Weaver',
                short_name: 'Harmony',
                description: 'Generate chord progressions for practice and inspiration.',
                theme_color: '#f59e0b',
                background_color: '#020617',
                display: 'standalone',
                orientation: 'portrait',
                start_url: base,
                scope: base,
                icons: [
                    {
                        src: 'icon.svg',
                        sizes: 'any',
                        type: 'image/svg+xml',
                        purpose: 'any maskable'
                    }
                ]
            },
            workbox: {
                globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
                // Bass samples (~1.2 MB) are cached on first use rather than
                // precached, so they stay available offline without bloating install.
                runtimeCaching: [
                    {
                        urlPattern: ({ url }) => url.pathname.endsWith('.mp3'),
                        handler: 'CacheFirst',
                        options: {
                            cacheName: 'bass-samples',
                            expiration: { maxEntries: 40 }
                        }
                    }
                ]
            },
            devOptions: {
                enabled: false
            }
        })
    ],
    resolve: {
        alias: {
            '@': path.resolve(__dirname, './src')
        }
    },
    server: {
        host: true,
        port: 5173
    }
});
