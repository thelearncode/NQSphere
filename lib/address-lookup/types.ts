// What an address database adapter (Geoscape, Google Places, Addressfinder...) has to offer.
// The adapter runs on the server only: its API key never reaches the browser.

export type AddressSuggestion = { id: string; label: string }

export type ResolvedAddress = {
  line1: string
  suburb: string
  state: string
  postcode: string
  // Identifier of the record in the provider's database (G-NAF PID, Google place ID...).
  sourceId: string
}

export interface AddressProvider {
  // Name of the provider ('geoscape'), to be stored with the address so it is known where it came from.
  id: string
  suggest(query: string): Promise<AddressSuggestion[]>
  resolve(id: string): Promise<ResolvedAddress | null>
}
