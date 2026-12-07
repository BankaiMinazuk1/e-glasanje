/**
 * Next.js poziva register() jednom, pri pokretanju servera.
 * Ovde pokrećemo planer koji automatski otvara i zatvara ankete.
 */
export async function register() {
  // planer radi samo u Node.js okruženju i ne tokom "next build"
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.NEXT_PHASE !== "phase-production-build") {
    const { startScheduler } = await import("./lib/scheduler");
    startScheduler();
  }
}
