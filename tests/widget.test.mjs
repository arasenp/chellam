import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const quotes = JSON.parse(readFileSync("src/quotes.json", "utf8"));
test("Scriptable has 365 unique local entries, same daily quote, no network", async () => {
  assert.equal(new Set(quotes).size, 365);
  const src = readFileSync("widget/Chellam.js", "utf8");
  const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
  const run = new AsyncFunction(
    "ListWidget",
    "Color",
    "Font",
    "config",
    "args",
    "Script",
    "Image",
    "Data",
    "Size",
    src,
  );
  class Widget {
    centerAlignContent() {}
    addImage() {
      return {};
    }
    addStack() {
      return this;
    }
    addText(t) {
      this.text = t;
      return {};
    }
    addSpacer() {}
    setPadding() {}
  }
  class Font {
    static boldSystemFont() {}
    static mediumSystemFont() {}
  }
  let current;
  await run(
    Widget,
    class {},
    Font,
    { runsInWidget: true },
    {},
    { setWidget: (w) => (current = w), complete: () => {} },
    { fromData: (v) => v },
    { fromBase64String: (v) => v },
    class {},
  );
  const date = new Date();
  const today =
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000;
  assert.equal(current.text, quotes[(today * 47) % 365]);
  assert(current.refreshAfterDate > date);
  assert(!src.includes("new Request"));
});
