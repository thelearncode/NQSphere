import type { Logo } from "@/lib/services/logo";

/** The top of the menu: only the logo of the service (Irene, 08/12/2026); initial and name while it has none. */
export function Brand({ name, logo }: { name: string; logo?: Logo | null }) {
  return (
    <div className={logo ? "flex items-center justify-center px-[22px] py-4" : "flex items-center gap-2.5 px-[22px] pb-3.5 pt-5"}>
      {logo ? (
        // Centred, with the same space above and below (Irene, 18/12/2026).
        // eslint-disable-next-line @next/next/no-img-element -- a public file of the service, already small
        <img src={logo.url} alt={name} className="max-h-20 max-w-[200px] object-contain" />
      ) : (
        <>
          <div className="flex size-[34px] shrink-0 items-center justify-center rounded-[9px] bg-nq-accbg text-[15px] font-medium text-nq-acc">
            {name.trim().charAt(0).toUpperCase() || "N"}
          </div>
          <span className="truncate text-base font-medium">{name}</span>
        </>
      )}
    </div>
  );
}
