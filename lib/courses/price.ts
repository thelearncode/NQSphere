import { money } from "@/lib/billing/money";

/** The price of a course in the store, without GST. */
export const priceText = (price: number) => (price > 0 ? money(price) : "Free");
