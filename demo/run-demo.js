// Runs each function in src/book-validator.js on a few sample inputs and
// prints the results as Markdown tables. Used by the CI demo job and the README.
// Run: node demo/run-demo.js

const v = require("../src/book-validator");

// Show strings as JSON so quotes and control characters are visible in a table cell.
function show(value) {
  if (value === undefined) return "undefined";
  const text = JSON.stringify(value);
  return "`" + text.replace(/\|/g, "\\|") + "`";
}

function table(title, headers, rows) {
  console.log(`### ${title}\n`);
  console.log(`| ${headers.join(" | ")} |`);
  console.log(`| ${headers.map(() => "---").join(" | ")} |`);
  for (const row of rows) console.log(`| ${row.join(" | ")} |`);
  console.log("");
}

table(
  "isTitle(title)",
  ["Input", "Result"],
  ["War and Peace", "Ich weiß nichts", "Boaty McBoatface", "  leading space", "tab\there", "Dune: Part One"].map(
    (s) => [show(s), show(v.isTitle(s))]
  )
);

table(
  "countPages(range)",
  ["Input", "Result"],
  ["p3", "10-100", "100-10", "1-3,5-6,p9", "1-3-5", "abc"].map((s) => [show(s), show(v.countPages(s))])
);

table(
  "cleanPageNum(text)",
  ["Input", "Result"],
  [" p4\t", "p09", "1e7", "-19"].map((s) => [show(s), show(v.cleanPageNum(s))])
);

table(
  "isSameTitle(a, b)",
  ["A", "B", "Result"],
  [
    ["mañana", "manana"],
    ["ae", "æ"],
    ["ff", "ﬀ"],
    ["War and Peace", "Peace and War"],
  ].map(([a, b]) => [show(a), show(b), show(v.isSameTitle(a, b))])
);

table(
  "cleanForHTML(text)",
  ["Input", "Output"],
  [
    "<b>Bold</b> and <i>italic</i>",
    "<script>alert(1)</script>",
    '<a href="javascript:alert(1)">link</a>',
    "\" onload=\"alert('x')\" \"",
    "<3",
  ].map((s) => [show(s), show(v.cleanForHTML(s))])
);
