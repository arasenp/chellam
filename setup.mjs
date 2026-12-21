import { generateKeyPairSync, randomBytes } from "node:crypto";
import { existsSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
if ([".env.local", ".env.morning"].some(existsSync))
  throw Error(
    "Existing local configuration found. Refusing to replace device keys.",
  );
const ui = createInterface({ input: stdin, output: stdout });
try {
  const url = (await ui.question("Supabase project URL > "))
    .trim()
    .replace(/\/$/, "");
  const key = (
    await ui.question("Publishable key (sb_publishable_…) > ")
  ).trim();
  const contact = (
    await ui.question("Email address for VAPID contact > ")
  ).trim();
  if (
    !/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url) ||
    !/^sb_publishable_[\w-]+$/.test(key) ||
    !/^[-.\w+]+@[\w.-]+\.[a-z]+$/i.test(contact)
  )
    throw Error("Check project URL, publishable key and contact email.");
  const { privateKey } = generateKeyPairSync("ec", {
    namedCurve: "prime256v1",
  });
  const { x, y, d } = privateKey.export({ format: "jwk" });
  const pub = Buffer.concat([
    Buffer.from([4]),
    Buffer.from(x, "base64url"),
    Buffer.from(y, "base64url"),
  ]).toString("base64url");
  const options = { mode: 0o600, flag: "wx" };
  writeFileSync(
    ".env.morning",
    `VAPID_CONTACT=mailto:${contact}\nVAPID_PUBLIC_KEY=${pub}\nVAPID_PRIVATE_KEY=${d}\nMORNING_TOKEN=${randomBytes(32).toString("hex")}\n`,
    options,
  );
  writeFileSync(
    ".env.local",
    `VITE_SUPABASE_URL=${url}\nVITE_SUPABASE_PUBLISHABLE_KEY=${key}\nVITE_VAPID_PUBLIC_KEY=${pub}\n`,
    options,
  );
  console.log(
    "Public settings saved to .env.local. Keep .env.morning secret and backed up.",
  );
} finally {
  ui.close();
}
