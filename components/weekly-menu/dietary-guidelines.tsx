/* eslint-disable @next/next/no-img-element */

// Weekly Menu: the Australian dietary guidelines (decided in riskcare, Irene, 09/11/2026). Two pieces: the button with
// the Australian flag (the PDF of the guidelines; the flag is drawn because the emoji does not show on Windows) and, at
// the bottom of the screen, the picture of the Australian Guide to Healthy Eating (eatforhealth.gov.au).
// No hooks: it works in server and client components.

const URL =
  "https://www.eatforhealth.gov.au/sites/default/files/files/the_guidelines/n55a_australian_dietary_guidelines_summary_book.pdf";
const LABEL = "Australian Dietary Guidelines Summary (PDF)";
const GUIDE = "/weekly-menu/australian-guide-to-healthy-eating.jpg";
const STAR =
  "0,-3 0.6,-1.2 2.3,-1.9 1.3,-0.3 2.9,0.7 1,0.8 1.3,2.7 0,1.3 -1.3,2.7 -1,0.8 -2.9,0.7 -1.3,-0.3 -2.3,-1.9 -0.6,-1.2";

function AustralianFlag() {
  return (
    <svg viewBox="0 0 60 30" className="h-4 w-8 shrink-0 rounded-[2px]" aria-hidden>
      <rect width="60" height="30" fill="#012169" />
      <clipPath id="au-canton">
        <rect width="30" height="15" />
      </clipPath>
      <g clipPath="url(#au-canton)">
        <path d="M0 0 30 15M30 0 0 15" stroke="#fff" strokeWidth="3" />
        <path d="M0 0 30 15M30 0 0 15" stroke="#C8102E" strokeWidth="1" />
        <path d="M15 0v15M0 7.5h30" stroke="#fff" strokeWidth="5" />
        <path d="M15 0v15M0 7.5h30" stroke="#C8102E" strokeWidth="3" />
      </g>
      <g fill="#fff">
        <polygon transform="translate(15 22.5) scale(1.6)" points={STAR} />
        <polygon transform="translate(45 5) scale(0.8)" points={STAR} />
        <polygon transform="translate(37 15) scale(0.8)" points={STAR} />
        <polygon transform="translate(53 13) scale(0.8)" points={STAR} />
        <polygon transform="translate(45 25) scale(0.9)" points={STAR} />
        <circle cx="47.5" cy="16.5" r="1" />
      </g>
    </svg>
  );
}

export function DietaryGuidelinesLink() {
  return (
    <a
      href={URL}
      target="_blank"
      rel="noopener noreferrer"
      title={LABEL}
      className="inline-flex h-9 items-center gap-2 rounded-md border border-nq-line2 bg-white px-3 text-sm hover:bg-nq-hover"
    >
      <AustralianFlag /> Dietary guidelines
    </a>
  );
}

/** The picture of the guide, at the bottom of the screen: small, and it opens full size. */
export function HealthyEatingGuide() {
  return (
    <a
      href={GUIDE}
      target="_blank"
      rel="noopener noreferrer"
      className="mt-6 flex items-center gap-4 rounded-[14px] border border-nq-line bg-white p-4 hover:bg-nq-page"
    >
      <img src={GUIDE} alt="" loading="lazy" className="h-24 w-auto rounded-md border border-nq-line" />
      <span className="min-w-0">
        <span className="block font-medium">Australian Guide to Healthy Eating</span>
        <span className="block text-[13px] text-nq-ink3">
          The five food groups to plan a balanced week. Click to see it full size.
        </span>
      </span>
    </a>
  );
}
