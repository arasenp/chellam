import { chromium } from "playwright";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || undefined,
  args: ["--no-sandbox"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 440, height: 956 },
    isMobile: true,
    hasTouch: true,
  });
  page.setDefaultTimeout(3200);
  page.on("pageerror", (e) => console.error(e));
  page.on("console", (m) => {
    if (m.type() === "error") console.log(m.text());
  });
  await page.goto(
    pathToFileURL(resolve(process.argv[2] || "preview/index.html")).href,
  );
  const button = (name) => page.getByRole("button", { name, exact: true });
  const click = async (name) => button(name).click();
  const screen = async (name) => {
    if (process.env.SHOTS)
      await page.screenshot({ path: "../" + name + ".png" });
  };
  await page.waitForTimeout(600);
  await screen("home");
  await click("Open your letter");
  await page.waitForTimeout(450);
  await screen("open");
  await click("Save favourite");
  await click("Write back");
  await page.getByLabel("Your letter").fill("Tea on the balcony?");
  await click("Send with love");
  await click("My Day");
  await click("7 glasses");
  await click("Mindfulness");
  await page.waitForTimeout(450);
  await screen("myday");
  await click("History");
  await click("Close");
  await click("Previous day");
  await click("Next day");
  await click("Settings");
  await page.getByRole("checkbox", { name: "Mindfulness" }).uncheck();
  await click("Close");
  await click("Switch preview profile");
  await click("Their Day");
  assert.equal(await page.getByText("Mindfulness").count(), 0);
  await click("Home");
  await click("Open your letter");
  await page.getByText("Tea on the balcony?").waitFor();
  await click("Close");
  await click("Our Words");
  await page.getByLabel("Search letters").fill("balcony");
  assert.equal(await page.locator("article").count(), 1);
  await click("Switch preview profile");
  await click("Our Words");
  await click("Favourites only");
  assert.equal(await page.locator("article").count(), 2);
  for (const width of [320, 375, 440, 1280]) {
    await page.setViewportSize({ width, height: 850 });
    for (const name of ["Home", "My Day", "Their Day", "Our Words"]) {
      await click(name);
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        width + " " + name,
      );
    }
  }
  console.log(
    "Passed letter exchange, favourite, goals, history, visibility, search, four responsive layouts",
  );
} finally {
  await browser.close();
}
