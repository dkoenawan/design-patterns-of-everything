// Shared frame loop for the canvas diagrams, honouring prefers-reduced-motion.
//
// With motion allowed, `frame` runs on every animation frame. With reduced
// motion, the simulation is stepped forward off-screen so the diagram shows a
// populated still frame (tokens in flight, pulses visible) and then stops; it
// is redrawn only when its size changes. The loop follows the setting live,
// so changing the OS preference while the page is open pauses or resumes it.

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

/** Simulated time stepped through before a reduced-motion still is shown. */
const SETTLE_MS = 8000;
/** Step size; every diagram clamps its own dt to 50 ms. */
const STEP_MS = 50;

/** Starts `frame` and returns a function that stops it. */
export function startCanvasLoop(frame: (ts: number) => void): () => void {
  const query = window.matchMedia(REDUCED_MOTION);
  let raf = 0;
  // Simulated time added by settling, so timestamps never run backwards
  // when animation resumes after a still.
  let offset = 0;
  let lastTs = 0;

  function draw(ts: number) {
    lastTs = ts;
    frame(ts);
  }

  function tick(ts: number) {
    draw(ts + offset);
    raf = requestAnimationFrame(tick);
  }

  function settle() {
    const start = performance.now() + offset;
    for (let ts = start; ts <= start + SETTLE_MS; ts += STEP_MS) draw(ts);
    offset += SETTLE_MS;
  }

  // A zero-dt frame redraws the current state at the canvas's new size.
  function redrawStill() {
    frame(lastTs);
  }

  function apply() {
    cancelAnimationFrame(raf);
    window.removeEventListener('resize', redrawStill);
    if (query.matches) {
      settle();
      window.addEventListener('resize', redrawStill);
    } else {
      raf = requestAnimationFrame(tick);
    }
  }

  apply();
  query.addEventListener('change', apply);

  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener('resize', redrawStill);
    query.removeEventListener('change', apply);
  };
}
