// Serves the exported web version of the app, every route uses the same page

import { join, normalize } from 'node:path'

const directory = join(import.meta.dir, '../dist')

const server = Bun.serve({
  port: Number(process.env.PORT ?? 4173),
  fetch: async request => {
    const path = normalize(decodeURIComponent(new URL(request.url).pathname))
    const file = Bun.file(join(directory, path))
    return new Response(
      (await file.exists()) ? file : Bun.file(join(directory, 'index.html')),
    )
  },
})

console.log(`Serving on ${server.url}`)
