import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import test from "node:test";
import { day, shift } from "../src/day.ts";
test("Date rollover and Swiss daylight saving", () => {
  const x = new Date("2026-12-31T21:00:00Z");
  assert.equal(day("Indian/Mauritius", x), "2027-01-01");
  assert.equal(day("Europe/Zurich", x), "2026-12-31");
  assert.equal(
    day("Europe/Zurich", new Date("2026-06-30T22:30Z")),
    "2026-07-01",
  );
  assert.equal(shift("2028-03-01", -1), "2028-02-29");
});
test("two accounts, privacy, message lock, reminders and offline conflicts", async () => {
  const db = new PGlite();
  const id = (n) => "12345678-1234-1234-1234-12345678900" + n;
  await db.exec(`create role authenticated;create role anon;create role service_role;
 create schema auth;create table auth.users(id uuid primary key);
 create function auth.uid() returns uuid language sql as $$select current_setting('test.uid')::uuid$$;
 insert into auth.users values('${id(1)}'),('${id(2)}'),('${id(3)}');`);
  await db.exec(
    readFileSync("supabase/migrations/202612180001_pair.sql", "utf8"),
  );
  await db.exec(
    `insert into chellam.people(id,slot,name,zone)values('${id(1)}',1,'First','Indian/Mauritius'),('${id(2)}',2,'Second','Europe/Zurich')`,
  );
  const user = async (n) =>
    db.exec(`set role authenticated;set test.uid='${id(n)}'`);
  const rpc = async (c = {}) =>
    (
      await db.query("select public.chellam_app($1::jsonb) as item", [
        JSON.stringify(c),
      ])
    ).rows[0].item;
  await user(3);
  await assert.rejects(rpc(), /No invitation/);
  await user(1);
  await assert.rejects(
    db.query("select * from chellam.entries"),
    /permission denied/,
  );
  await assert.rejects(
    db.query("select * from public.chellam_due()"),
    /permission denied/,
  );
  const d = day("Indian/Mauritius");
  const l = { action: "send", d, body: "Private", sender: id(2) };
  assert.equal((await rpc(l)).letters[0].sender, id(1));
  await rpc(l);
  await assert.rejects(rpc({ ...l, body: "overwrite" }), /Already sent/);
  const goal = {
    action: "goal",
    d,
    g: 9,
    v: 1,
    target: 1,
    note: "personal",
    version: 0,
  };
  await rpc(goal);
  await assert.rejects(rpc({ ...goal, v: 0 }), /Goal conflict/);
  await rpc({ ...goal, g: 2 });
  await rpc({
    action: "settings",
    water: 10,
    zone: "Indian/Mauritius",
    hidden: [2],
    reminder: "07:30",
  });
  await assert.rejects(
    rpc({ action: "subscribe", sub: { endpoint: "https://example.org" } }),
  );
  await user(2);
  const view = await rpc();
  assert.equal(view.letters[0].body, null);
  assert.equal(view.entries.length, 1);
  assert.equal(view.entries[0].note, undefined);
  assert(!view.visible.includes(2));
  assert.equal((await rpc({ action: "open", d })).letters[0].body, "Private");
  assert((await rpc({ action: "fav", d, flag: true })).letters[0].fav);
  await user(1);
  assert(!(await rpc()).letters[0].fav);
  await db.exec(`reset role;update chellam.people set reminder=(now() at time zone zone)::time where slot=1;
 insert into chellam.devices(owner,sub) values('${id(1)}','{"endpoint":"valid"}'); set role service_role;`);
  const due = await db.query("select * from public.chellam_due()");
  assert.equal(due.rows.length, 1);
  assert.equal(
    (await db.query("select * from public.chellam_due()")).rows.length,
    0,
  );
  await db.query("select public.chellam_result($1,'valid',$2,201)", [id(1), d]);
  assert.equal(
    (await db.query("select * from public.chellam_due()")).rows.length,
    0,
  );
  await db.close();
});
