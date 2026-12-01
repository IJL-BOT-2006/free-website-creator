import { describe, expect, it } from "vitest";
import { progressPercent } from "./student-record";
describe("progressPercent", () => {
  it("averages scores out of 10 as percent, ignoring unscored", () => {
    expect(progressPercent([{ score: 8 }, { score: 7 }, { score: null }])).toBe(75);
  });
  it("is null with no scores", () => expect(progressPercent([{ score: null }])).toBeNull());
});
