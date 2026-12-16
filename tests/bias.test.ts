import assert from "node:assert/strict";
import { test } from "node:test";
import { distribution, findFlags } from "../lib/bias.ts";

const review = (employee: string, scores: number[], incident_count = 1) => ({ employee, scores, incident_count });
const titles = (...args: Parameters<typeof findFlags>) => findFlags(...args).map((flag) => flag.title);

test("a varied set of scores raises nothing", () => {
  assert.deepEqual(titles([review("A", [5, 4, 4]), review("B", [3, 2, 3]), review("C", [2, 4, 3])]), []);
});

test("mostly 3s is central tendency", () => {
  assert.deepEqual(titles([review("A", [3, 3, 3]), review("B", [3, 3, 4]), review("C", [3, 3, 2])]), ["Central tendency"]);
});

test("a high average is leniency and a low one is strictness", () => {
  assert.deepEqual(titles([review("A", [5, 4, 5]), review("B", [4, 5, 4]), review("C", [5, 5, 4])]), ["Leniency"]);
  assert.deepEqual(titles([review("A", [1, 2, 1]), review("B", [2, 1, 2]), review("C", [2, 2, 1])]), ["Strictness"]);
});

test("two people with one score throughout is a halo effect", () => {
  assert.deepEqual(titles([review("A", [4, 4, 4]), review("B", [2, 2, 2]), review("C", [5, 3, 4])]), ["Halo effect"]);
});

test("two reviews are too few to judge a pattern", () => {
  assert.deepEqual(titles([review("A", [5, 5, 5]), review("B", [5, 5, 5])]), []);
});

test("a scored review with no incidents is named, an unscored one is not", () => {
  const flags = findFlags([review("Aisha", [4, 3, 2], 0), review("Bilal", [], 0)]);
  assert.equal(flags.length, 1);
  assert.match(flags[0].detail, /Aisha/);
  assert.doesNotMatch(flags[0].detail, /Bilal/);
});

test("distribution counts each score", () => {
  assert.deepEqual(distribution([1, 3, 3, 5]), [1, 0, 2, 0, 1]);
});
