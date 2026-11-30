import fs from 'node:fs'
import path from 'node:path'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const appSrcDir = path.resolve(import.meta.dirname, './src')
const sharedSrcDir = path.resolve(import.meta.dirname, '../../packages/shared/src')

function resolveWithExtensions(basePath: string): string | null {
  const candidates = [
    basePath,
    `${basePath}.ts`,
    `${basePath}.tsx`,
    `${basePath}.js`,
    `${basePath}.jsx`,
    path.join(basePath, 'index.ts'),
    path.join(basePath, 'index.tsx'),
  ]
  for (const candidate of candidates) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      return candidate
    }
  }
  return null
}

function monorepoAliasPlugin(): Plugin {
  return {
    name: 'monorepo-alias',
    resolveId(source) {
      if (!source.startsWith('@/')) return null
      const rel = source.slice(2)
      return (
        resolveWithExtensions(path.join(appSrcDir, rel)) ??
        resolveWithExtensions(path.join(sharedSrcDir, rel))
      )
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const apiTarget = env.VITE_DEV_API_TARGET

  return {
    plugins: [monorepoAliasPlugin(), react(), tailwindcss()],
    server: apiTarget
      ? {
          proxy: {
            '/tenant': apiTarget,
            '/cms': apiTarget,
            '/health': apiTarget,
            '/uploads': apiTarget,
          },
        }
      : undefined,
  }
})
