import { tryGpu } from './device'
import type { Embed } from './types'

let worker: Worker | undefined
let next = 0
const waiting = new Map<number, { resolve: (v: number[][]) => void; reject: (e: Error) => void }>()

export const embed: Embed = (texts) => {
  if (!worker) {
    worker = new Worker(new URL('./embed.worker.ts', import.meta.url), { type: 'module' })
    worker.onmessage = (e) => {
      const job = waiting.get(e.data.id)
      waiting.delete(e.data.id)
      if (e.data.error) job?.reject(new Error(`Matching model failed: ${e.data.error}`))
      else job?.resolve(e.data.vectors)
    }
    worker.onerror = () => {
      for (const job of waiting.values()) job.reject(new Error('The matching model could not start.'))
      waiting.clear()
      worker = undefined
    }
  }
  return new Promise((resolve, reject) => {
    waiting.set(++next, { resolve, reject })
    worker!.postMessage({ id: next, texts, gpu: tryGpu })
  })
}
