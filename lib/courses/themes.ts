import type { CourseTheme } from "./content";

// The styles of a course (Irene, 06/12/2026: "3 o 4 estilos"), instead of fonts and colours per block. A style is a few
// CSS variables set on the course page; every block reads them. The names and colours are a proposal (docs/base-cursos.md).

type Theme = { label: string; vars: Record<`--course-${string}`, string> };

export const COURSE_THEMES: Record<CourseTheme, Theme> = {
  classic: {
    label: "Classic",
    vars: {
      "--course-acc": "#185FA5",
      "--course-accbg": "#E6F1FB",
      "--course-hero": "linear-gradient(135deg,#185FA5 0%,#3F86C9 55%,#7FB2E0 100%)",
      "--course-head": "inherit",
      "--course-weight": "500",
    },
  },
  warm: {
    label: "Warm",
    vars: {
      "--course-acc": "#8C4A2F",
      "--course-accbg": "#F8ECE5",
      "--course-hero": "linear-gradient(135deg,#7A3F27 0%,#B8694A 55%,#DDA582 100%)",
      "--course-head": "Georgia, 'Times New Roman', serif",
      "--course-weight": "400",
    },
  },
  bold: {
    label: "Bold",
    vars: {
      "--course-acc": "#4B2E83",
      "--course-accbg": "#EEEAF8",
      "--course-hero": "linear-gradient(135deg,#1F1F1D 0%,#33215C 55%,#6A4BB0 100%)",
      "--course-head": "inherit",
      "--course-weight": "700",
    },
  },
};

/** The style of the headings, from the variables of the course. */
export const HEADING_STYLE = { fontFamily: "var(--course-head)", fontWeight: "var(--course-weight)" } as const;
