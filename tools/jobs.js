// How many games the tools play at once (simulate.js, strength.js, history.js): never more than MAX_JOBS — 8, the development VM having
// 10 cores, two left for everything else on it — nor more than the machine has. The environment's MAX_JOBS sets another ceiling.
import os from "node:os";

export const MAX_JOBS = Number(process.env.MAX_JOBS) || 8;

// what --jobs asked for (or `fallback`), held under the ceiling
export const jobsOf = (asked, fallback = MAX_JOBS) => Math.max(1, Math.min(Number(asked ?? fallback) || 1, MAX_JOBS, os.availableParallelism()));
