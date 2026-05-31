/** Flowy swirly colour-graded landing layer — fixed behind the app.
 *  transform/opacity blobs + stroke-dashoffset ink swirls; reduced-motion aware. */
export function PaperField() {
  return (
    <div className="paper-field" aria-hidden="true">
      <span className="blob blob-amber" />
      <span className="blob blob-rose" />
      <span className="blob blob-teal" />
      <svg className="swirl" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" fill="none">
        <path className="swirl-line s1" d="M-40 240 C 240 120, 420 360, 640 300 S 1040 120, 1200 300 S 1460 520, 1520 360" />
        <path className="swirl-line s2" d="M-40 620 C 200 540, 340 760, 600 680 S 980 520, 1180 660 S 1440 820, 1520 700" />
        <path className="swirl-line s3" d="M120 -40 C 220 220, 60 420, 280 560 S 520 760, 460 940" />
        <path className="swirl-line s4" d="M1320 -40 C 1220 200, 1400 420, 1180 560 S 980 800, 1120 960" />
      </svg>
    </div>
  );
}
