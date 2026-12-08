import { Award } from "lucide-react";
import { NO_FORMAT, type CertificateFormat } from "@/lib/courses/certificate-format";
import { cn } from "@/lib/utils";

// The certificate of a completed course: a whole A4 landscape sheet in the classic finish (Irene, 08/12/2026;
// docs/base-marca.md), with the choices of its service. Every size follows the width of the sheet (cqw), so the screen,
// the small preview and the paper look the same. Dates come already written. `preview`: shown inside another page,
// which prints as usual.

// One corner of the frame, drawn at the top left and mirrored to the other three.
const CORNERS = ["translate(52 52)", "translate(1136 52) scale(-1 1)", "translate(52 788) scale(1 -1)", "translate(1136 788) scale(-1 -1)"];

function Frame({ colour }: { colour: string }) {
  return (
    <svg aria-hidden viewBox="0 0 1188 840" className="absolute inset-0 size-full" style={{ color: colour }}>
      <rect x="30" y="30" width="1128" height="780" fill="none" stroke="currentColor" strokeWidth="3" />
      <rect x="40" y="40" width="1108" height="760" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.55" />
      {CORNERS.map((place) => (
        <g key={place} transform={place}>
          <path d="M0 58 V0 H58" fill="none" stroke="currentColor" strokeWidth="3" />
          <path d="M10 40 V10 H40" fill="none" stroke="currentColor" strokeWidth="1.2" />
          <rect x="16" y="16" width="9" height="9" fill="currentColor" />
        </g>
      ))}
    </svg>
  );
}

function Seal({ year, colour }: { year: string; colour: string }) {
  return (
    <svg aria-hidden viewBox="0 0 100 100" className="size-[11cqw]" fill="currentColor" style={{ color: colour }}>
      {Array.from({ length: 36 }, (_, i) => {
        const a = (i * Math.PI) / 18;
        return <circle key={i} cx={(50 + 38 * Math.cos(a)).toFixed(1)} cy={(50 + 38 * Math.sin(a)).toFixed(1)} r="4.2" />;
      })}
      <circle cx="50" cy="50" r="38" />
      <circle cx="50" cy="50" r="31" fill="none" stroke="#fff" strokeWidth="1.2" />
      <text x="50" y="49" fill="#fff" fontSize="17" textAnchor="middle" fontFamily="Georgia, serif">
        {year}
      </text>
      <text x="50" y="64" fill="#fff" fontSize="7.2" letterSpacing="1" textAnchor="middle">
        COMPLETED
      </text>
    </svg>
  );
}

/** A date or a signature, over its line. */
function Signed({ children, under }: { children: React.ReactNode; under: string }) {
  return (
    <div className="min-w-0 text-[1.35cqw]">
      <div className="flex h-[4.9cqw] items-end justify-center pb-[0.5cqw]">{children}</div>
      <p className="min-h-[2.4cqw] break-words border-t border-nq-line2 pt-[0.7cqw] text-[1.2cqw] text-nq-ink2">{under}</p>
    </div>
  );
}

export function CertificateSheet({
  person,
  service,
  logo,
  title,
  completed,
  until,
  number,
  format = NO_FORMAT,
  preview = false,
}: {
  person: string;
  service: string;
  logo?: string | null;
  title: string;
  completed: string;
  until: string | null;
  number: string;
  format?: CertificateFormat;
  preview?: boolean;
}) {
  const { colour, signerName, signerRole, signature, foot } = format;
  const signed = Boolean(signerName || signature);
  return (
    <>
      {!preview && <style>{"@page { size: A4 landscape; margin: 6mm; }"}</style>}
      <div className="mx-auto w-full max-w-[900px] break-inside-avoid bg-white text-center text-nq-ink shadow-md [container-type:inline-size] [print-color-adjust:exact] print:max-w-[277mm] print:shadow-none">
        <div className="relative aspect-[297/210] overflow-hidden leading-normal">
          <Frame colour={colour} />
          <div className="absolute inset-0 flex flex-col items-center px-[9cqw] pb-[6cqw] pt-[7cqw]">
            {logo ? (
              // eslint-disable-next-line @next/next/no-img-element -- the public logo of the service
              <img src={logo} alt={service} className="h-[9cqw] max-w-[30cqw] object-contain" />
            ) : (
              <>
                <Award className="size-[5cqw]" style={{ color: colour }} strokeWidth={1.25} />
                <p className="mt-[0.8cqw] text-[2cqw] font-medium">{service}</p>
              </>
            )}
            <p className="mt-[2cqw] text-[1.35cqw] uppercase tracking-[0.35em] text-nq-ink3">Certificate of completion</p>
            <p className="mt-[2cqw] text-[1.45cqw] text-nq-ink2">This certifies that</p>
            <p
              className={cn(
                "mt-[0.5cqw] max-w-full break-words font-serif leading-tight",
                person.length > 30 ? "text-[3.6cqw]" : "text-[5cqw]",
              )}
            >
              {person}
            </p>
            <div aria-hidden className="mt-[1cqw] flex items-center gap-[1cqw]" style={{ color: colour }}>
              <span className="h-px w-[11cqw] bg-current opacity-50" />
              <span className="size-[0.8cqw] rotate-45 bg-current" />
              <span className="h-px w-[11cqw] bg-current opacity-50" />
            </div>
            <p className="mt-[1.8cqw] text-[1.45cqw] text-nq-ink2">has completed the course</p>
            <p
              className={cn(
                "mt-[0.5cqw] max-w-full break-words font-medium leading-snug",
                title.length > 60 ? "text-[2cqw]" : "text-[2.5cqw]",
              )}
              style={{ color: colour }}
            >
              {title}
            </p>

            <div className="mt-auto grid w-full grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-end gap-[3cqw]">
              <Signed under={until ? `Completed on · valid until ${until}` : "Completed on"}>{completed}</Signed>
              <Seal year={completed.match(/\d{4}/)?.[0] ?? ""} colour={colour} />
              {signed ? (
                <Signed under={[signerName, signerRole].filter(Boolean).join(" · ")}>
                  {signature && (
                    // eslint-disable-next-line @next/next/no-img-element -- a small PNG kept in the database
                    <img src={signature} alt="Signature" className="max-h-full max-w-full object-contain" />
                  )}
                </Signed>
              ) : (
                <div />
              )}
            </div>
            {foot && <p className="mt-[1.6cqw] line-clamp-3 max-w-[80%] whitespace-pre-line text-[1.05cqw] text-nq-ink3">{foot}</p>}
            <p className="mt-[0.4cqw] text-[1.05cqw] text-nq-ink3">Certificate {number}</p>
          </div>
        </div>
      </div>
    </>
  );
}
