import { defineConfig } from 'vite'
export default defineConfig({
  build: { target: 'es2022', rollupOptions: { output: { manualChunks: { pixi: ['pixi.js-legacy'] } } } },
  plugins: [
    {
      name: 'offline-cache',
      generateBundle(_, bundle) {
        const files = [
          '/',
          '/boat.svg',
          '/shore.svg',
          '/hand.svg',
          '/sea.svg',
          '/belt.svg',
          '/icon.png',
          '/loop.mp3',
          ...Object.keys(bundle).map((k) => '/' + k),
        ]
        this.emitFile({
          type: 'asset',
          fileName: 'sw.js',
          source: `
 const version="factory-${Date.now()}",files=${JSON.stringify(files)};
 self.addEventListener('install',e=>e.waitUntil(caches.open(version).then(c=>c.addAll(files)).then(()=>self.skipWaiting())));
 self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('factory-')&&k!==version).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
 self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url)
 if(u.origin===location.origin && files.includes(u.pathname))e.respondWith(caches.open(version).then(c=>c.match(u.pathname)).then(hit=>hit||fetch(e.request)))
 });
 `,
        })
      },
    },
  ],
})
