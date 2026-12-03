import { readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

const bgmDirectory = path.resolve(fileURLToPath(new URL('./public/audio/bgm/', import.meta.url)))
const bgmModuleId = 'virtual:pocket-pantry-bgm-tracks'
const resolvedBgmModuleId = `\0${bgmModuleId}`

function getBgmTracks() {
  let entries
  try {
    entries = readdirSync(bgmDirectory, { withFileTypes: true })
  } catch (error) {
    if (error.code === 'ENOENT') return []
    throw error
  }

  return entries
    .filter((entry) => entry.isFile() && /\.mp3$/i.test(entry.name))
    .map((entry) => ({
      filename: entry.name,
      url: `/audio/bgm/${encodeURIComponent(entry.name)}`,
    }))
    .sort((a, b) => (
      a.filename.localeCompare(b.filename, 'en', { sensitivity: 'base' }) ||
      a.filename.localeCompare(b.filename, 'en')
    ))
}

function bgmPlaylistPlugin() {
  return {
    name: 'pocket-pantry-bgm-playlist',
    resolveId(id) {
      return id === bgmModuleId ? resolvedBgmModuleId : null
    },
    load(id) {
      if (id !== resolvedBgmModuleId) return null
      return `export default ${JSON.stringify(getBgmTracks())}`
    },
    configureServer(server) {
      server.watcher.add(bgmDirectory)
      const refreshPlaylist = (changedPath) => {
        if (path.dirname(changedPath) !== bgmDirectory) return
        const module = server.moduleGraph.getModuleById(resolvedBgmModuleId)
        if (module) server.moduleGraph.invalidateModule(module)
        server.ws.send({ type: 'full-reload' })
      }
      server.watcher.on('add', refreshPlaylist)
      server.watcher.on('unlink', refreshPlaylist)
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
    },
  },
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [
    // Public assets are served by URL, so enumerate filenames without importing them as modules.
    bgmPlaylistPlugin(),
    tailwindcss(),
    react(),
    babel({ presets: [reactCompilerPreset()] })
  ],
})
