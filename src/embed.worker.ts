import { env, pipeline, type FeatureExtractionPipeline } from '@huggingface/transformers'
import gpuMjs from 'onnxruntime-web/ort-wasm-simd-threaded.asyncify.mjs?url'
import gpuWasm from 'onnxruntime-web/ort-wasm-simd-threaded.asyncify.wasm?url'
import cpuMjs from 'onnxruntime-web/ort-wasm-simd-threaded.mjs?url'
import cpuWasm from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url'
import { isPhone } from './device'

// Serve the runtime ourselves. The default is a third-party CDN, which would run code next to the user's keys.
env.allowLocalModels = false

let model: Promise<FeatureExtractionPipeline> | undefined

/** The GPU is much faster. Its runtime is bigger and fails on older Safari, so only load it where there is a GPU. */
async function load(gpuOnPhone: boolean) {
  const gpu = (navigator as { gpu?: { requestAdapter(): Promise<unknown> } }).gpu
  const device = (!isPhone || gpuOnPhone) && (await gpu?.requestAdapter().catch(() => null)) ? 'webgpu' : 'wasm'
  env.backends.onnx.wasm!.wasmPaths = device === 'webgpu' ? { mjs: gpuMjs, wasm: gpuWasm } : { mjs: cpuMjs, wasm: cpuWasm }
  return pipeline('feature-extraction', 'onnx-community/embeddinggemma-2-ONNX', { dtype: 'q4', device })
}

self.onmessage = async (e: MessageEvent<{ id: number; texts: string[]; gpu: boolean }>) => {
  const { id, texts, gpu } = e.data
  try {
    model ??= load(gpu)
    const output = await (await model)(texts, { pooling: 'mean', normalize: true })
    self.postMessage({ id, vectors: output.tolist() })
  } catch (error) {
    model = undefined
    self.postMessage({ id, error: String(error) })
  }
}
