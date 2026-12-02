// Fits FSRS parameters to the learner's own review history, like Anki's "Optimize" button.
// Runs the official fsrs-rs optimizer compiled to WebAssembly (fsrs-browser), entirely offline.

export const MIN_REVIEWS = 400; // Anki uses defaults below this

type Revlog = Record<string, number[]>; // card id → [day, rating, day, rating, …]

/** Builds FSRS training items: for each card, every review history prefix (first review per day only). */
export function trainingItems(revlog: Revlog) {
  const ratings: number[] = [], deltas: number[] = [], lengths: number[] = [];
  let reviews = 0;
  for (const flat of Object.values(revlog)) {
    const hist: [number, number][] = [];
    for (let i = 0; i < flat.length; i += 2) {
      const [day, rating] = [flat[i], flat[i + 1]];
      if (hist.length && hist[hist.length - 1][0] === day) continue; // same-day repeats are short-term steps
      hist.push([day, rating]);
    }
    if (hist.length < 2) continue;
    reviews += hist.length - 1;
    for (let n = 2; n <= hist.length; n++) {
      for (let k = 0; k < n; k++) { ratings.push(hist[k][1]); deltas.push(k === 0 ? 0 : hist[k][0] - hist[k - 1][0]); }
      lengths.push(n);
    }
  }
  return { ratings, deltas, lengths, reviews };
}

export async function optimize(revlog: Revlog): Promise<{ weights: number[]; reviews: number }> {
  const { ratings, deltas, lengths, reviews } = trainingItems(revlog);
  if (reviews < MIN_REVIEWS) throw new Error(`Needs at least ${MIN_REVIEWS} reviews spread over different days (you have ${reviews}).`);
  const mod = await import('fsrs-browser');
  await mod.default();
  const f = new mod.Fsrs();
  try {
    const w = f.computeParameters(new Uint32Array(ratings), new Uint32Array(deltas), new Uint32Array(lengths), undefined, true);
    const weights = Array.from(w);
    if (weights.length !== 21 || weights.some((x) => !Number.isFinite(x))) throw new Error('The optimizer returned invalid parameters.');
    return { weights, reviews };
  } finally { f.free(); }
}
