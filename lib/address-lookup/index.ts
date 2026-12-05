import type { AddressProvider } from '@/lib/address-lookup/types'
import { createGeoscapeProvider } from '@/lib/address-lookup/geoscape'

type Factory = (env: Record<string, string | undefined>) => AddressProvider | null

// Adapters register here, one file each. A factory returns null (and says why in the server log) when its
// credentials are missing: the form then works as manual entry.
const FACTORIES: Record<string, Factory> = {
  geoscape: (env) => {
    // GEOSCAPE_API_KEY = the Consumer Key of the app in Geoscape Hub. GEOSCAPE_CONSUMER_KEY is accepted as an alias.
    const apiKey = (env.GEOSCAPE_API_KEY || env.GEOSCAPE_CONSUMER_KEY || '').trim()
    if (!apiKey) {
      console.error('ADDRESS_PROVIDER is "geoscape" but GEOSCAPE_API_KEY is not set; address search is off.')
      return null
    }
    return createGeoscapeProvider({ apiKey })
  },
}

// ADDRESS_PROVIDER names the adapter to use. Unset or 'none': no address search; the form is manual entry
// (the browser can still fill it from the saved addresses of the person).
export function getAddressProvider(
  env: Record<string, string | undefined> = process.env,
  factories: Record<string, Factory> = FACTORIES
): AddressProvider | null {
  const id = env.ADDRESS_PROVIDER?.trim().toLowerCase()
  if (!id || id === 'none') return null
  const factory = Object.prototype.hasOwnProperty.call(factories, id) ? factories[id] : undefined
  if (!factory) {
    console.error(`ADDRESS_PROVIDER "${id}" has no adapter; address search is off.`)
    return null
  }
  return factory(env)
}
