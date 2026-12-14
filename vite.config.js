import { defineConfig } from 'vite'
export default defineConfig(({command})=>({
  server:{ allowedHosts:true },
  // Let Rollup split individual Three modules by their actual consumers.
  // The building does not need WebGLRenderer, PBR, or tour primitives.
  resolve:command==='build'?{alias:[{find:/^three$/,replacement:'three/src/Three.js'}]}:{},
  build:{ rollupOptions:{ output:{ manualChunks(id) {
    if (id.includes('node_modules/react-dom/')) return 'react'
  } } } }
}))
