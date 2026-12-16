// Looks for the rater errors from Chapter 9 in one manager's scores.
// The results are prompts for a person to look closer. Nothing here changes a
// score, and HR still makes the final decision.

export type ScoredReview = { employee: string; scores: number[]; incident_count: number };
export type Flag = { title: string; detail: string };

// A pattern in one or two reviews is usually chance, so wait for three.
export const MIN_REVIEWS = 3;
export const LENIENT_AVERAGE = 4.2;
export const STRICT_AVERAGE = 2;
export const CENTRAL_SHARE = 0.7;

export function average(scores: number[]) {
  return scores.length ? scores.reduce((sum, score) => sum + score, 0) / scores.length : 0;
}

// How many times each score from 1 to 5 was given.
export function distribution(scores: number[]) {
  return [1, 2, 3, 4, 5].map((value) => scores.filter((score) => score === value).length);
}

export function findFlags(reviews: ScoredReview[]): Flag[] {
  const scored = reviews.filter((review) => review.scores.length > 0);
  const flags: Flag[] = [];

  if (scored.length >= MIN_REVIEWS) {
    const all = scored.flatMap((review) => review.scores);
    const mean = average(all);
    const middle = all.filter((score) => score === 3).length / all.length;

    if (middle >= CENTRAL_SHARE) {
      flags.push({
        title: "Central tendency",
        detail: `${Math.round(middle * 100)}% of scores are 3, so strong and weak work look the same.`,
      });
    } else if (mean >= LENIENT_AVERAGE) {
      flags.push({
        title: "Leniency",
        detail: `The average score is ${mean.toFixed(1)} out of 5 across ${scored.length} people.`,
      });
    } else if (mean <= STRICT_AVERAGE) {
      flags.push({
        title: "Strictness",
        detail: `The average score is ${mean.toFixed(1)} out of 5 across ${scored.length} people.`,
      });
    }

    // All 3s is already reported as central tendency.
    const identical = scored.filter(
      ({ scores }) => scores.length >= 3 && scores[0] !== 3 && scores.every((score) => score === scores[0]),
    );
    if (identical.length >= 2) {
      flags.push({
        title: "Halo effect",
        detail: `${names(identical)} got the same score on every standard.`,
      });
    }
  }

  const unsupported = scored.filter((review) => review.incident_count === 0);
  if (unsupported.length > 0) {
    flags.push({
      title: "No evidence logged",
      detail: `No incidents were recorded this cycle for ${names(unsupported)}.`,
    });
  }
  return flags;
}

function names(reviews: ScoredReview[]) {
  return new Intl.ListFormat("en").format(reviews.map((review) => review.employee));
}
