// Vercel build step (never fails the deploy):
// 1) writes the public Reown Project ID to a static file (no serverless round-trip on the page)
// 2) bundles WalletConnect (Reown AppKit) into /assets/wc/ so Connect opens instantly
import { writeFileSync, mkdirSync } from 'node:fs';

mkdirSync('assets', { recursive: true });
writeFileSync('assets/config.json', JSON.stringify({ reownProjectId: process.env.REOWN_PROJECT_ID || null }));
console.log('config.json written', process.env.REOWN_PROJECT_ID ? '(WalletConnect on)' : '(no REOWN_PROJECT_ID)');

try {
  const esbuild = await import('esbuild');
  await esbuild.build({
    entryPoints: { wallet: 'scripts/wallet-entry.js' },
    bundle: true,
    splitting: true,
    format: 'esm',
    platform: 'browser',
    target: 'es2020',
    minify: true,
    outdir: 'assets/wc',
    chunkNames: 'c-[hash]',
    define: { 'process.env.NODE_ENV': '"production"', global: 'globalThis' },
    logLevel: 'warning'
  });
  console.log('WalletConnect bundle built → assets/wc/wallet.js');
} catch (e) {
  console.warn('WalletConnect bundle skipped (page will fall back to CDN):', e?.message || e);
}
