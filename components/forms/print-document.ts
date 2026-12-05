/**
 * Prints a whole HTML document from a hidden frame (the print dialog of the browser has "Save as PDF"): only that
 * document goes to paper, with its own styles, whatever the page around it. The fonts of the page (Inter, next/font)
 * are copied so the paper uses the same letter as the screen. Photos are waited for. Browser only.
 */
export function printDocument(html: string) {
  const frame = document.createElement("iframe");
  frame.setAttribute("aria-hidden", "true");
  frame.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0";
  document.body.appendChild(frame);
  const doc = frame.contentDocument;
  const win = frame.contentWindow;
  const dispose = () => frame.parentNode?.removeChild(frame);
  if (!doc || !win) {
    dispose();
    return;
  }
  const fonts: string[] = [];
  for (const sheet of Array.from(document.styleSheets)) {
    try {
      for (const rule of Array.from(sheet.cssRules)) if (rule instanceof CSSFontFaceRule) fonts.push(rule.cssText);
    } catch {
      // A style sheet of another site can't be read: its fonts are not needed.
    }
  }
  doc.open();
  doc.write(html.replace("</head>", `<base href="${location.origin}/"><style>${fonts.join("")}</style></head>`));
  doc.close();
  // Wait for the fonts and the photos, never more than 8 seconds.
  const images = Array.from(doc.images).map((img) =>
    img.complete
      ? null
      : new Promise((r) => {
          img.addEventListener("load", r);
          img.addEventListener("error", r);
        }),
  );
  Promise.race([Promise.all([doc.fonts.ready, ...images]), new Promise((r) => setTimeout(r, 8000))]).then(() => {
    win.onafterprint = dispose;
    win.focus();
    win.print();
    setTimeout(dispose, 120000);
  });
}
