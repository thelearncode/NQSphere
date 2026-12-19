import type { AddressProvider, AddressSuggestion, ResolvedAddress } from '@/lib/address-lookup/types'

// Geoscape Predictive AV API v1 (https://api-docs.geoscape.com.au, "Predictive AV API", v1.7.0).
//   GET /predictive/address?query=...            -> { suggest: [{ id, address, rank }] }
//   GET /predictive/address/{id}                 -> { address: { id, properties: { formatted_address, ... } } }
// Authentication: the Consumer Key of the app, sent as-is in the Authorization header (no "Bearer").
// The Consumer Secret is not used by these calls.
//
// Only the physical addresses of G-NAF (gnaf, gnaflive) are asked for: the mailAddress dataset has its own storage
// restriction (only the one selected address may be kept) and the addresses of the app are physical addresses.

const BASE_URL = 'https://api.psma.com.au/v1'
const TIMEOUT_MS = 5000
const MAX_SUGGESTIONS = 8
// How many times a request is repeated when Geoscape says 'too many requests'.
const RETRIES = 4
const LABEL_MAX = 200
// Ids look like GAVIC423834288 or GAWA_162256790. Anything else is never put in a URL.
const ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/
// "12 SMITH ST, JANE BROOK WA 6056" and "UNIT 3, 12 SMITH ST, JANE BROOK WA 6056": street part, suburb, state, postcode.
// Territories outside the 8 states (OT) do not match on purpose: only the 8 states are accepted.
const FORMATTED = /^(.+?)\s*,\s*([^,]+?)\s+(ACT|NSW|NT|QLD|SA|TAS|VIC|WA)\s+(\d{4})$/i

export type GeoscapeOptions = {
  apiKey: string
  baseUrl?: string
  timeoutMs?: number
  // Injectable for tests.
  fetchImpl?: typeof fetch
}

function asRecord(v: unknown): Record<string, unknown> | null {
  return typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : null
}

export function createGeoscapeProvider(options: GeoscapeOptions): AddressProvider {
  const apiKey = options.apiKey.trim()
  if (!apiKey) throw new Error('Geoscape API key is empty.')
  const baseUrl = options.baseUrl ?? BASE_URL
  const timeoutMs = options.timeoutMs ?? TIMEOUT_MS
  const fetchImpl = options.fetchImpl ?? fetch

  // Errors thrown here never contain the key (it travels in a header, not in the URL or the message).
  async function get(path: string, params?: URLSearchParams): Promise<{ status: number; body: unknown }> {
    const url = `${baseUrl}${path}${params ? `?${params.toString()}` : ''}`
    // 429 = too many requests in a short time (the bulk upload of a team asks for hundreds of addresses): wait and ask
    // again, a few times, before giving up (Irene, 19/12/2026: all the addresses of an import failed with 429).
    for (let attempt = 0; ; attempt++) {
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), timeoutMs)
      try {
        const res = await fetchImpl(url, {
          headers: { Authorization: apiKey, Accept: 'application/json' },
          cache: 'no-store',
          signal: controller.signal,
        })
        if (res.status === 404) return { status: 404, body: null }
        if (res.status === 429 && attempt < RETRIES) {
          const asked = Number(res.headers.get('retry-after'))
          const wait = Number.isFinite(asked) && asked > 0 ? Math.min(asked * 1000, 5000) : 700 * (attempt + 1)
          await new Promise((resolve) => setTimeout(resolve, wait))
          continue
        }
        if (!res.ok) throw new Error(`Geoscape responded with status ${res.status}`)
        return { status: res.status, body: await res.json() }
      } finally {
        clearTimeout(timer)
      }
    }
  }

  return {
    id: 'geoscape',

    async suggest(query: string): Promise<AddressSuggestion[]> {
      const params = new URLSearchParams({
        query,
        maxNumberOfResults: String(MAX_SUGGESTIONS),
        addressType: 'physical',
        dataset: 'gnaf,gnaflive',
      })
      const { status, body } = await get('/predictive/address', params)
      if (status === 404) throw new Error('Geoscape responded with status 404')
      const list = asRecord(body)?.suggest
      if (!Array.isArray(list)) throw new Error('Geoscape returned an unexpected suggestion response')
      const out: AddressSuggestion[] = []
      for (const item of list) {
        const rec = asRecord(item)
        if (!rec) continue
        const { id, address } = rec
        if (typeof id !== 'string' || !ID_PATTERN.test(id)) continue
        if (typeof address !== 'string') continue
        const label = address.replace(/\s+/g, ' ').trim()
        if (!label || label.length > LABEL_MAX) continue
        out.push({ id, label })
        if (out.length === MAX_SUGGESTIONS) break
      }
      return out
    },

    async resolve(id: string): Promise<ResolvedAddress | null> {
      if (!ID_PATTERN.test(id)) return null
      const { status, body } = await get(`/predictive/address/${encodeURIComponent(id)}`)
      if (status === 404) return null
      const address = asRecord(asRecord(body)?.address)
      const props = asRecord(address?.properties)
      const formatted = typeof props?.formatted_address === 'string' ? props.formatted_address.replace(/\s+/g, ' ').trim() : ''
      const match = FORMATTED.exec(formatted)
      if (!match) return null
      const [, line1, suburb, state, postcode] = match

      // The structured properties, when present, must agree with the formatted text; otherwise the response is not trusted.
      if (typeof props?.postcode === 'string' && props.postcode !== postcode) return null
      if (typeof props?.state_territory === 'string' && props.state_territory.toUpperCase() !== state.toUpperCase()) return null

      const sourceId = typeof address?.id === 'string' && ID_PATTERN.test(address.id) ? address.id : id
      return { line1, suburb, state: state.toUpperCase(), postcode, sourceId }
    },
  }
}
