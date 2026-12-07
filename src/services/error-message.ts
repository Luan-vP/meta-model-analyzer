/**
 * Pull a human-meaningful message out of an arbitrary throwable. Local-inference
 * failures (WebLLM/WebGPU, Ollama) throw plain Errors, worker `ErrorEvent`s, or bare objects/strings. The old fallback
 * collapsed all of those to "Analysis failed", hiding the actual cause (out of
 * memory, device lost, malformed JSON, …). Surface whatever detail we can.
 */
export function extractErrorMessage(e: unknown): string {
  if (e instanceof Error && e.message) return e.message
  if (typeof e === 'string' && e) return e
  // Worker failures arrive as ErrorEvent; the message lives on .message.
  if (typeof ErrorEvent !== 'undefined' && e instanceof ErrorEvent && e.message) {
    return e.message
  }
  if (e && typeof e === 'object') {
    const obj = e as { message?: unknown; error?: unknown }
    if (typeof obj.message === 'string' && obj.message) return obj.message
    if (obj.error instanceof Error && obj.error.message) return obj.error.message
    try {
      const json = JSON.stringify(e)
      if (json && json !== '{}') return json
    } catch {
      // fall through
    }
  }
  return 'Analysis failed'
}
