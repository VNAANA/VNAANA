import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { createServer } from 'vite'
import { fileURLToPath } from 'node:url'

/* When a post counts as seen (hooks/useStorySeen.ts): half of it, or half the screen. */

const frontendRoot = fileURLToPath(new URL('../../../Frontend', import.meta.url))
let server, seen

before(async () => {
  server = await createServer({
    root: frontendRoot, configFile: false, envFile: false, logLevel: 'silent',
    server: { middlewareMode: true, hmr: false, watch: null },
    plugins: [{
      name: 'engagement-stub', enforce: 'pre',
      resolveId(id) { if (id === '../utils/engagement') return '\0engagement-stub' },
      load(id) { if (id === '\0engagement-stub') return 'export function logStorySeen() {}' },
    }],
  })
  seen = await server.ssrLoadModule('/src/hooks/useStorySeen.ts')
})

after(async () => { await server?.close() })

const entry = ({ visible = true, ratio, height, screen = 800 }) => ({
  isIntersecting: visible,
  intersectionRatio: ratio,
  intersectionRect: { height },
  rootBounds: { height: screen },
})

test('half of the post on screen counts as seen', () => {
  assert.equal(seen.isSeen(entry({ ratio: 0.5, height: 300 })), true)
  assert.equal(seen.isSeen(entry({ ratio: 1, height: 600 })), true)
})

test('a sliver of the post at the edge of the screen does not count', () => {
  assert.equal(seen.isSeen(entry({ ratio: 0.1, height: 60 })), false)
})

test('a post taller than the screen counts once it fills half the screen', () => {
  assert.equal(seen.isSeen(entry({ ratio: 0.3, height: 400 })), true)
  assert.equal(seen.isSeen(entry({ ratio: 0.3, height: 399 })), false)
})

test('a post off screen never counts', () => {
  assert.equal(seen.isSeen(entry({ visible: false, ratio: 0, height: 0 })), false)
})

test('without screen bounds only the share of the post decides', () => {
  assert.equal(seen.isSeen({ isIntersecting: true, intersectionRatio: 0.2, intersectionRect: { height: 500 }, rootBounds: null }), false)
})
