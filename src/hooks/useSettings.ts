import { useState, useCallback } from 'react'
import { DEFAULT_OLLAMA_URL, DEFAULT_OLLAMA_MODEL } from '@adapters/providers/ollama'
import type { ProviderType } from '../types/llm'
import { pickDefaultWebLLMModel, type ProbeResult } from '../services/device-probe'

// Key under which older versions stored a Claude API key. The Claude provider
// was removed; any key left behind is wiped on load so it doesn't linger in
// visitors' browsers.
const LEGACY_CLAUDE_API_KEY = 'mma-claude-api-key'

const STORAGE_KEYS = {
  provider: 'mma-provider',
  webllmModel: 'mma-webllm-model',
  ollamaUrl: 'mma-ollama-url',
  ollamaModel: 'mma-ollama-model',
  debugMode: 'mma-debug-mode',
  maxRetries: 'mma-max-retries',
} as const

export function useSettings() {
  const [provider, setProviderState] = useState<ProviderType>(() => {
    localStorage.removeItem(LEGACY_CLAUDE_API_KEY)
    // A stored 'claude' (from before the provider was removed) falls back to WebLLM.
    return localStorage.getItem(STORAGE_KEYS.provider) === 'ollama' ? 'ollama' : 'webllm'
  })
  const [webllmModel, setWebllmModelState] = useState<string>(
    () => localStorage.getItem(STORAGE_KEYS.webllmModel) ?? '',
  )
  const [ollamaUrl, setOllamaUrlState] = useState<string>(
    () => localStorage.getItem(STORAGE_KEYS.ollamaUrl) ?? DEFAULT_OLLAMA_URL,
  )
  const [ollamaModel, setOllamaModelState] = useState<string>(
    () => localStorage.getItem(STORAGE_KEYS.ollamaModel) ?? DEFAULT_OLLAMA_MODEL,
  )
  const [probing, setProbing] = useState(false)
  const [probeResult, setProbeResult] = useState<ProbeResult | null>(null)
  const [debugMode, setDebugModeState] = useState<boolean>(
    () => localStorage.getItem(STORAGE_KEYS.debugMode) === '1',
  )
  const [maxRetries, setMaxRetriesState] = useState<number>(() => {
    const stored = localStorage.getItem(STORAGE_KEYS.maxRetries)
    const raw = stored === null ? NaN : Number(stored)
    return Number.isFinite(raw) && raw >= 0 && raw <= 5 ? raw : 3
  })

  const setProvider = useCallback((p: ProviderType) => {
    localStorage.setItem(STORAGE_KEYS.provider, p)
    setProviderState(p)
  }, [])

  const setWebllmModel = useCallback((id: string) => {
    if (id) {
      localStorage.setItem(STORAGE_KEYS.webllmModel, id)
    } else {
      localStorage.removeItem(STORAGE_KEYS.webllmModel)
    }
    setWebllmModelState(id)
  }, [])

  const setOllamaUrl = useCallback((url: string) => {
    localStorage.setItem(STORAGE_KEYS.ollamaUrl, url)
    setOllamaUrlState(url)
  }, [])

  const setOllamaModel = useCallback((model: string) => {
    localStorage.setItem(STORAGE_KEYS.ollamaModel, model)
    setOllamaModelState(model)
  }, [])

  const setDebugMode = useCallback((on: boolean) => {
    localStorage.setItem(STORAGE_KEYS.debugMode, on ? '1' : '0')
    setDebugModeState(on)
  }, [])

  const setMaxRetries = useCallback((n: number) => {
    const clamped = Math.max(0, Math.min(5, Math.round(n)))
    localStorage.setItem(STORAGE_KEYS.maxRetries, String(clamped))
    setMaxRetriesState(clamped)
  }, [])

  const probeWebllmModel = useCallback(async () => {
    setProbing(true)
    try {
      const result = await pickDefaultWebLLMModel()
      setProbeResult(result)
      localStorage.setItem(STORAGE_KEYS.webllmModel, result.modelId)
      setWebllmModelState(result.modelId)
      return result
    } finally {
      setProbing(false)
    }
  }, [])

  return {
    provider,
    setProvider,
    webllmModel,
    setWebllmModel,
    ollamaUrl,
    setOllamaUrl,
    ollamaModel,
    setOllamaModel,
    probeWebllmModel,
    probing,
    probeResult,
    debugMode,
    setDebugMode,
    maxRetries,
    setMaxRetries,
  }
}
