import { chromium } from "playwright";
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import { join } from "node:path";
const url = "https://test-pair.supabase.co";
execFileSync("npm", ["run", "build"], {
  env: {
    ...process.env,
    VITE_SUPABASE_URL: url,
    VITE_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_TEST",
    VITE_VAPID_PUBLIC_KEY: "public",
  },
});
const host = createServer((req, res) => {
  const path = req.url.slice(1);
  if (!path.startsWith("test/") || path.includes(".."))
    return res.writeHead(404).end();
  const file = path.slice(5) || "index.html";
  const mime = {
    js: "text/javascript",
    css: "text/css",
    html: "text/html",
    webmanifest: "application/manifest+json",
    png: "image/png",
  }[file.split(".").pop()];
  try {
    const bytes = readFileSync(join("dist", file));
    res.writeHead(200, { "Content-Type": mime });
    res.end(bytes);
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((r) => host.listen(0, "127.0.0.1", r));
const browser = await chromium.launch({
  executablePath: process.env.CHROME || undefined,
  args: ["--no-sandbox"],
});
try {
  const ctx = await browser.newContext({
    viewport: { width: 440, height: 956 },
  });
  const p = await ctx.newPage();
  const cdp = await ctx.newCDPSession(p);
  await cdp.send("WebAuthn.enable");
  await cdp.send("WebAuthn.addVirtualAuthenticator", {
    options: {
      protocol: "ctap2",
      ctap2Version: "ctap2_1",
      transport: "internal",
      hasResidentKey: true,
      hasUserVerification: true,
      isUserVerified: true,
      automaticPresenceSimulation: true,
      hasPrf: true,
    },
  });
  p.setDefaultTimeout(4500);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (["error", "warning"].includes(m.type())) console.log(m.text());
  });
  const me = {
    id: "12345678-1234-1234-1234-123456789001",
    name: "First",
    zone: "Indian/Mauritius",
  };
  const data = {
    me,
    other: { ...me, id: "2", name: "Second" },
    entries: [],
    letters: [],
    hidden: [],
    water: 10,
    reminder: "07:30",
  };
  const token = [
    '{"alg":"HS256","typ":"JWT"}',
    JSON.stringify({ sub: me.id, exp: Math.round(Date.now() / 1000) + 3600 }),
    "mock",
  ]
    .map((s) => Buffer.from(s).toString("base64url"))
    .join(".");
  const user = {
    id: me.id,
    email: "local@example.org",
    aud: "authenticated",
    app_metadata: {},
    user_metadata: {},
  };
  let otp,
    requests = 0;
  await ctx.route(url + "/**", async (route) => {
    const req = route.request(),
      path = new URL(req.url()).pathname;
    let json = {};
    if (path.endsWith("otp")) otp = req.postDataJSON();
    if (path.endsWith("verify"))
      json = {
        access_token: token,
        token_type: "bearer",
        expires_in: 3600,
        refresh_token: "stub",
        user,
      };
    if (path.endsWith("user")) json = user;
    if (path.endsWith("chellam_app")) {
      requests++;
      json = data;
      const c = req.postDataJSON().c;
      if (c?.action === "send")
        data.letters.push({
          sender: me.id,
          d: c.d,
          body: c.body,
          opened: false,
          fav: false,
          stamp: new Date().toISOString(),
        });
    }
    await route.fulfill({
      json,
      headers: { "Access-Control-Allow-Origin": "*" },
    });
  });
  await p.goto("http://localhost:" + host.address().port + "/test/");
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await p.getByLabel("Your invited email").fill(user.email);
  await p.getByText("Send a sign-in code").click();
  await p.getByLabel("Enter your email code").fill("123456");
  assert.equal(otp.create_user, false);
  await p.getByText("Open Chellam").click();
  await p.getByText("Write to Second").click();
  await p.getByLabel("Your letter").fill("hello");
  await p.getByText("Send with love").click();
  await p.getByText("Sent with love").waitFor();
  assert.equal(data.letters[0].body, "hello");
  assert(requests >= 2);
  await p.getByRole("button", { name: "Settings" }).click();
  await p.getByText("Enable passkey lock").click();
  await p.getByText("Lock now").waitFor();
  await Promise.all([
    p.waitForEvent("load", {timeout: 12000}),
    p.getByText("Lock now").click(),
  ]);
  await p.getByText("Unlock with passkey").waitFor();
  assert.equal(await p.getByText("Your letter to Second").count(), 0);
  assert.equal(await p.evaluate(() => localStorage.length), 0);
  await ctx.setOffline(true);
  await cdp.send("Network.overrideNetworkState", {
    offline: true,
    latency: 0,
    downloadThroughput: 0,
    uploadThroughput: 0,
  });
  await ctx.route("http://localhost:*/test/**", (route) => route.abort());
  await p.reload();
  await p.getByText("Unlock with passkey").click();
  await p.getByText("Your letter to Second").waitFor();
  await p.getByText("My Day", { exact: true }).click();
  await p.getByRole("button", { name: "Breakfast", exact: true }).click();
  assert.equal(await p.evaluate(() => navigator.onLine), false);
  await p.getByText(/1 waiting to sync/).waitFor();
  await ctx.unroute("http://localhost:*/test/**");
  await ctx.setOffline(false);
  await cdp.send("Network.overrideNetworkState", {
    offline: false,
    latency: 0,
    downloadThroughput: -1,
    uploadThroughput: -1,
  });
  await p.getByText(/waiting to sync/).waitFor({ state: "hidden" });
  await p.getByRole("button", { name: "Settings" }).click();
  p.once("dialog", (d) => d.accept());
  await Promise.all([
    p.waitForEvent("load", {timeout: 12000}),
    p.getByText("Sign out and clear this phone").click(),
  ]);
  await p.getByLabel("Your invited email").waitFor();
  await p.reload();
  await p.getByLabel("Your invited email").waitFor();
  assert.equal(await p.getByText("Unlock with passkey").count(), 0);
  assert.deepEqual(errors, []);
  console.log(
    "Passed mock OTP, session, sending, virtual passkey, offline reload, decryption, queued goal and retry",
  );
} finally {
  await browser.close();
  host.close();
}
