// Turns Jest's JSON results (and the coverage summary, if present) into
// Markdown for the GitHub Actions job summary.
// Usage: node scripts/jest-summary.js jest-results.json [coverage/coverage-summary.json]

const fs = require("fs");

const results = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const lines = [];

lines.push("## Jest results", "");
lines.push(
  `${results.numPassedTests} passed, ${results.numFailedTests} failed, ` +
    `${results.numTotalTests} total in ${results.numTotalTestSuites} suite(s).`,
  ""
);

// Count tests per describe block.
const groups = new Map();
for (const file of results.testResults) {
  for (const t of file.assertionResults) {
    const name = t.ancestorTitles.join(" > ") || "(top level)";
    const g = groups.get(name) || { passed: 0, failed: 0 };
    if (t.status === "passed") g.passed++;
    else if (t.status === "failed") g.failed++;
    groups.set(name, g);
  }
}
lines.push("| Group | Passed | Failed |", "| --- | --- | --- |");
for (const [name, g] of groups) lines.push(`| ${name} | ${g.passed} | ${g.failed} |`);
lines.push("");

const failed = results.testResults.flatMap((f) =>
  f.assertionResults.filter((t) => t.status === "failed").map((t) => t.fullName)
);
if (failed.length > 0) {
  lines.push("### Failed tests", "", ...failed.map((n) => `- ${n}`), "");
}

const coveragePath = process.argv[3];
if (coveragePath && fs.existsSync(coveragePath)) {
  const total = JSON.parse(fs.readFileSync(coveragePath, "utf8")).total;
  lines.push("### Coverage", "", "| Statements | Branches | Functions | Lines |", "| --- | --- | --- | --- |");
  lines.push(
    `| ${total.statements.pct}% | ${total.branches.pct}% | ${total.functions.pct}% | ${total.lines.pct}% |`,
    ""
  );
}

console.log(lines.join("\n"));
