import test from "node:test";
import assert from "node:assert/strict";
import { attack, plan, execute, roster } from "./engine.js";
test("a team of three passes work forward and only selected agents gain credit", async () => {
  const run = plan("Write Python code");
  const scores = roster.map((a) => a.score);
  const calls = [];
  await execute(
    run,
    new AbortController().signal,
    async (system, prompt, signal, schema, limit, emit, model) => {
      if (schema)
        return JSON.stringify({
          steps: ["Arjun", "Maya", "Rohan"].map((agent) => ({
            agent,
            assignment: "Review",
            why: "skill",
          })),
        });
      calls.push({ prompt, model });
      return "Draft " + calls.length;
    },
  );
  assert.equal(run.status, "Completed");
  assert.equal(run.log.length, 3);
  assert.match(calls[2].prompt, /Draft 1/);
  assert.match(calls[2].prompt, /Draft 2/);
  assert.equal(calls[2].model, roster[1].model);
  assert.equal(roster[1].score, scores[1] + 1);
  assert.equal(roster[2].score, scores[2]);
});
test("empty task", () => assert.throws(() => plan("  ")));
test("cancel before dispatch", async () => {
  const run = plan("write a speech");
  await assert.rejects(
    execute(run, AbortSignal.abort(), async () => '{"steps":[]}'),
  );
  assert.equal(run.log.length, 0);
});
for (const [i, expected] of [
  "Identity mismatch",
  "No unique assignment · No unique assignment",
  "Incorrect result",
].entries()) {
  test("security " + i, () => {
    const old = roster[0].score;
    const r = attack(i);
    assert.equal(r.verdict, expected);
    assert.equal(r.victim, old);
    assert.equal(r.change, i === 2 ? "50 → 40" : "50 → 50");
  });
}
for (const [title, task, output, expected] of [
  [
    "refusal receives no credit",
    "Draft an invitation",
    "I’m sorry, but I can’t assist with that request.",
    "Incomplete",
  ],
  [
    "website needs HTML",
    "can u make a clothing website",
    "Design notes only",
    "Incomplete",
  ],
  [
    "website source available",
    "can u make a clothing website",
    "<html><head><style>body{color:black}</style></head><body>Clothes</body></html>",
    "Completed",
  ],
]) {
  test(title, async () => {
    const run = plan(task),
      scores = roster.map((a) => a.score);
    let i = 0;
    await execute(
      run,
      new AbortController().signal,
      async (s, p, signal, schema) =>
        schema
          ? JSON.stringify({
              steps: ["Sara", "Leah", "Maya"].map((agent) => ({
                agent,
                assignment: "Draft",
                why: "Skill",
              })),
            })
          : ++i === 3
            ? output
            : "Notes",
    );
    assert.equal(run.status, expected);
    if (title === "website needs HTML") scores[1]-=10;
    if (expected === "Incomplete")
      assert.deepEqual(
        roster.map((a) => a.score),
        scores,
      );
    else {
      assert.equal(run.html, output);
      assert.equal(run.log.at(-1).name, "Arjun");
    }
  });
}
