import { env, pipeline, type FeatureExtractionPipeline } from '@huggingface/transformers'
import mjs from 'onnxruntime-web/ort-wasm-simd-threaded.mjs?url'
import wasm from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url'

// Serve the runtime ourselves. The default is a third-party CDN, which would run code next to the user's keys.
env.backends.onnx.wasm!.wasmPaths = { mjs, wasm }
env.allowLocalModels = false

let model: Promise<FeatureExtractionPipeline> | undefined

self.onmessage = async (e: MessageEvent<{ id: number; texts: string[] }>) => {
  const { id, texts } = e.data
  try {
    model ??= pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2', { dtype: 'q8' })
    const output = await (await model)(texts, { pooling: 'mean', normalize: true })
    self.postMessage({ id, vectors: output.tolist() })
  } catch (error) {
    model = undefined
    self.postMessage({ id, error: String(error) })
  }
}
