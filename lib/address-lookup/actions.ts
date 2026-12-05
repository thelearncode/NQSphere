"use server";

import { getCurrentUser } from "@/lib/auth/current-user";
import { getAddressProvider } from "@/lib/address-lookup";
import type { AddressSuggestion, ResolvedAddress } from "@/lib/address-lookup/types";

// The address search for every form with an Australian address (a service, later a residence...). It runs on the
// server, so the Geoscape key never reaches the browser. Only for people set up in the app.

async function provider() {
  const user = await getCurrentUser();
  if (!user?.profile || user.profile.status !== "active") return null;
  return getAddressProvider();
}

export async function addressSearchEnabled(): Promise<boolean> {
  return (await provider()) !== null;
}

export async function suggestAddresses(query: string): Promise<AddressSuggestion[]> {
  const q = typeof query === "string" ? query.trim() : "";
  if (q.length < 3 || q.length > 200) return [];
  const p = await provider();
  if (!p) return [];
  try {
    return await p.suggest(q);
  } catch (e) {
    console.error("Address search failed:", e);
    return [];
  }
}

export async function resolveAddress(id: string): Promise<(ResolvedAddress & { source: string }) | null> {
  if (typeof id !== "string" || !id || id.length > 200) return null;
  const p = await provider();
  if (!p) return null;
  try {
    const address = await p.resolve(id);
    return address ? { ...address, source: p.id } : null;
  } catch (e) {
    console.error("Address lookup failed:", e);
    return null;
  }
}
