import { useState, useEffect, useRef, type FormEvent } from "react";
import { createRoot } from "react-dom/client";
import {
  Home,
  BookOpen,
  Heart,
  Settings,
  Sun,
  Check,
  Mail,
  PenLine,
  CalendarDays,
  ChevronRight,
  ChevronLeft,
  LockKeyhole,
  X,
  Search,
  GlassWater,
  Footprints,
  Coffee,
  Moon,
  Apple,
  Wind,
  Flower2,
  Book,
  Users,
  EyeOff,
  Send,
  ArrowLeftRight,
  Bell,
  ScanFace,
  ListChecks,
  HeartHandshake,
  Sunrise,
  Feather,
  Bookmark,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";
import seal from "./seal.png";
import * as api from "./sync";
import { day, pretty, shift, localZone } from "./day";
import quotes from "./quotes.json";
import type { Data, Letter } from "./model";
import "./style.css";
const icons = [
  GlassWater,
  Footprints,
  Coffee,
  Moon,
  Apple,
  Wind,
  Flower2,
  Book,
  Users,
  Heart,
];
const goals = [
  "Hydration",
  "Movement",
  "Breakfast",
  "Sleep",
  "Fruit & vegetables",
  "Mindfulness",
  "Personal care",
  "Learning",
  "Connection",
  "Gratitude",
];
const hints = [
  "",
  "Take a walk or stretch",
  "Make time for breakfast",
  "",
  "Enjoy something fresh",
  "Pause and take a breath",
  "Make a moment your own",
  "Explore something new",
  "Reach out to someone",
  "Name a small joy",
];
const tabs = ["Home", "My Day", "Their Day", "Our Words"],
  tabIcons = [Home, ListChecks, HeartHandshake, BookOpen];
const dateLabel = (d: string) => pretty(d) + " " + d.slice(0, 4);
const err = (e: unknown) =>
  e instanceof Error ? e.message : "Please try again.";
const ten = goals.map((_, i) => i);
const count = (d: Data, id: string, date: string) =>
  d.entries.filter((e) => e.d === date && e.owner === id && e.v >= e.target)
    .length;
function Brand() {
  return (
    <div className="brand">
      <img src={seal} alt="" />
      Chellam
    </div>
  );
}
function Gate({
  locked,
  configured,
}: {
  locked: boolean;
  configured: boolean;
}) {
  const [email, setEmail] = useState(""),
    [code, setCode] = useState(""),
    [sent, setSent] = useState(false),
    [msg, setMsg] = useState(""),
    [busy, setBusy] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    try {
      if (locked) await api.unlock();
      else if (sent) await api.verify(email, code);
      else {
        await api.requestCode(email);
        setSent(true);
      }
    } catch (e) {
      setMsg(
        locked ? "Could not unlock. Try the same device passkey." : err(e),
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="gate">
      <form onSubmit={submit}>
        <img src={seal} alt="" />
        <h1>Chellam</h1>
        <p className="serif">A little love, every day.</p>
        {!configured ? (
          <p>
            This build needs its private connection. Follow the setup guide to
            connect Supabase.
          </p>
        ) : locked ? (
          <>
            <button className="primary" disabled={busy}>
              <ScanFace />
              Unlock with passkey
            </button>
            <button type="button" onClick={api.logout}>
              Erase local copy and sign out
            </button>
          </>
        ) : (
          <>
            <label>
              {sent ? "Enter your email code" : "Your invited email"}
              <input
                type={sent ? "text" : "email"}
                autoComplete={sent ? "one-time-code" : "email"}
                required
                inputMode={sent ? "numeric" : "email"}
                value={sent ? code : email}
                onChange={(e) =>
                  sent
                    ? setCode(e.target.value)
                    : setEmail(e.target.value.trim())
                }
              />
            </label>
            <button className="primary" disabled={busy}>
              {busy
                ? "One moment…"
                : sent
                  ? "Open Chellam"
                  : "Send a sign-in code"}
              <ArrowRight />
            </button>
            {sent && (
              <button type="button" onClick={() => setSent(false)}>
                Change email or resend
              </button>
            )}
            <small>
              <LockKeyhole /> Invitation only
            </small>
          </>
        )}
        <p role="status">{msg}</p>
      </form>
    </main>
  );
}
function Landscape() {
  return (
    <svg
      className="landscape"
      viewBox="0 0 450 230"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="wash" x2="0" y2="1">
          <stop stopColor="#1f5c48" />
          <stop offset="1" stopColor="#073329" />
        </linearGradient>
      </defs>
      <path
        fill="url(#wash)"
        d="M0 129Q60 100 140 176T304 177T450 109V230H0Z"
      />
      {Array.from({ length: 15 }, (_, i) => (
        <path
          key={i}
          d={`M-10 ${112 + i * 6} Q48 ${124 + i * 3} 127 ${190 + i * 5} T300 ${184 + i * 5} T460 ${117 + i * 6}`}
          fill="none"
          stroke="#e7cc82"
          strokeWidth=".65"
          opacity={0.38 - i * 0.018}
        />
      ))}
      {Array.from({ length: 11 }, (_, i) => (
        <path
          key={i}
          d={`M-10 ${175 + i * 6} Q72 ${114 + i * 6} 175 ${197 + i * 4} T460 ${148 + i * 6}`}
          fill="none"
          stroke="#b9d8b8"
          strokeWidth=".6"
          opacity=".24"
        />
      ))}
      <g fill="#edce80">
        {[
          [82, 51],
          [343, 68],
          [120, 88],
          [373, 32],
          [60, 94],
          [315, 39],
        ].map(([x, y], i) => (
          <path
            key={i}
            transform={`translate(${x} ${y}) scale(${i % 2 ? 0.55 : 1})`}
            d="M0 -5Q0 0 4 0 Q0 0 0 5 Q0 0 -4 0 Q0 0 0 -5"
          />
        ))}
      </g>
    </svg>
  );
}
function Envelope() {
  return (
    <div className="envelope" aria-hidden="true">
      <i />
      <img alt="" src={seal} />
    </div>
  );
}
function Ring({ done, total }: { done: number; total: number }) {
  return (
    <span
      className="ring"
      style={{
        background: `conic-gradient(#b78b37 ${(done / Math.max(total, 1)) * 360}deg,#eae8de 0)`,
      }}
    >
      <b>
        {done}
        <small>/{total}</small>
      </b>
    </span>
  );
}
function App() {
  const [, update] = useState(0),
    [tab, setTab] = useState(0),
    [sheet, setSheet] = useState(""),
    [selected, pick] = useState(""),
    [term, search] = useState(""),
    [savedOnly, filter] = useState(false),
    [toast, tell] = useState(""),
    [pushed, setPush] = useState(false),
    [opening, open] = useState(""),
    [clock, refresh] = useState(Date.now()),
    [notice, notify] = useState(""),
    [sender, by] = useState(""),
    [history, historyDay] = useState("");
  const timer = useRef(0),
    dialog = useRef<HTMLDialogElement>(null);
  function flash(s: string) {
    tell(s);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => tell(""), 3000);
  }
  function go(i: number) {
    setTab(i);
    pick("");
    setSheet("");
    window.scrollTo(0, 0);
  }
  useEffect(() => {
    api.observe(() => update((x) => x + 1));
    void api.init();
    const tick = () => {
      refresh(Date.now());
      if (!document.hidden) void api.sync();
    };
    const t = setInterval(tick, 20000);
    navigator.serviceWorker?.addEventListener("message", (e) => {
      if (e.data === "home") {
        go(0);
        tick();
      }
    });
    document.addEventListener("visibilitychange", () => {
      document.documentElement.classList.toggle(
        "covered",
        document.hidden && !__DEMO__,
      );
      if (document.hidden && api.snapshot().protected && api.snapshot().state)
        void api.lock();
      if (!document.hidden) tick();
    });
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    notify("");
    if (sheet) {
      dialog.current?.showModal();
      if (sheet === "settings")
        api
          .pushStatus()
          .then(setPush)
          .catch(() => {});
    } else dialog.current?.close();
  }, [sheet]);
  const {
    state,
    configured,
    locked,
    offline,
    issue,
    conflict,
    protected: safe,
  } = api.snapshot();
  if (!state) return <Gate locked={locked} configured={configured} />;
  const { data: d, queue, drafts } = state,
    { me, other, entries, letters } = d;
  const today = day(me.zone),
    away = day(other.zone),
    mine = selected || today,
    visible = d.visible || ten;
  const hour = +new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    hourCycle: "h23",
    timeZone: me.zone,
  }).format(clock);
  const greeting = hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening";
  const quote = quotes[((Date.parse(today) / 86400000) * 47) % quotes.length];
  const sent = letters.find((l) => l.sender === me.id && l.d === today),
    received = letters.find((l) => l.sender === other.id && l.d === away);
  const draft = drafts[today] || "",
    waiting = queue.some((c) => c.action === "send" && c.d === today);
  const own = tab !== 2,
    dd = own ? mine : away,
    person = own ? me : other;
  const done = count(d, person.id, dd),
    total = own ? 10 : visible.length;
  const shown = letters.find((l) => l.sender === other.id && l.d === opening);
  function reveal(l: Letter) {
    if (!l.body && offline) {
      flash("Reconnect to open this letter for the first time.");
      return;
    }
    open(l.d);
    setSheet("read");
    if (!l.opened) api.change({ action: "open", d: l.d });
  }
  const mark = (l: Letter) => (
    <button
      aria-label={l.fav ? "Remove favourite" : "Save favourite"}
      className="mark"
      onClick={() => api.change({ action: "fav", d: l.d, flag: !l.fav })}
    >
      <Heart fill={l.fav ? "currentColor" : "none"} />
      {l.fav ? "Saved" : "Save"}
    </button>
  );
  function prefs(
    changes: Partial<{
      zone: string;
      water: number;
      hidden: number[];
      reminder: string;
    }>,
  ) {
    api.change({
      action: "settings",
      zone: me.zone,
      water: d.water,
      hidden: d.hidden,
      reminder: d.reminder,
      ...changes,
    });
  }
  function row(g: number) {
    const Icon = icons[g],
      entry = entries.find(
        (e) => e.owner === person.id && e.g === g && e.d === dd,
      );
    const v = entry?.v || 0,
      target =
        g === 0
          ? dd === today
            ? d.water
            : entry?.target || d.water
          : g === 3
            ? 480
            : 1,
      completed = own ? v >= target : v >= 1;
    const editable = own && dd === today;
    function set(v: number, note = entry?.note) {
      api.change({
        action: "goal",
        d: dd,
        g,
        v,
        target,
        note,
        version: entry?.version || 0,
      });
    }
    return (
      <article key={g} className={"goal " + (completed ? "done" : "")}>
        <div className="flex">
          <span className="tile">
            <Icon />
          </span>
          <div className="grow">
            <strong>{goals[g]}</strong>
            <small>
              {!own
                ? completed
                  ? "Done for today"
                  : "Not yet completed"
                : g === 0
                  ? v + " of " + target + " glasses"
                  : g === 3
                    ? Math.floor(v / 60) + "h " + (v % 60) + "m of 8 hours"
                    : hints[g]}
            </small>
          </div>
          {own && d.hidden.includes(g) && <EyeOff size={16} />}
          <button
            disabled={!editable}
            aria-label={goals[g]}
            aria-pressed={completed}
            className="check"
            onClick={() => set(completed ? 0 : target)}
          >
            <span>{completed && <Check size={16} />}</span>
          </button>
        </div>
        {editable && g === 0 && (
          <div className="drops">
            {Array.from({ length: target }, (_, i) => (
              <button
                key={i}
                className={i < v ? "filled" : ""}
                aria-label={i + 1 + " glasses"}
                onClick={() => set(i + 1 === v ? i : i + 1)}
              >
                <GlassWater size={18} />
              </button>
            ))}
          </div>
        )}
        {editable && g === 3 && (
          <input
            type="range"
            aria-label="Minutes asleep"
            min="0"
            max="1440"
            step="15"
            value={v}
            onChange={(e) => set(+e.target.value)}
          />
        )}
        {g === 9 &&
          own &&
          (editable ? (
            <textarea
              key={dd}
              aria-label="Private gratitude note"
              placeholder="A private note, just for you"
              defaultValue={entry?.note || ""}
              maxLength={500}
              onBlur={(e) => {
                if (e.target.value !== (entry?.note || ""))
                  set(e.target.value.trim() ? 1 : v, e.target.value);
              }}
            />
          ) : (
            entry?.note && <p>{entry.note}</p>
          ))}
      </article>
    );
  }
  return (
    <div className="app">
      <header>
        <Brand />
        <div className="flex">
          {__DEMO__ && (
            <button
              className="preview"
              aria-label="Switch preview profile"
              onClick={() => {
                api.swap();
                go(0);
                search("");
                filter(false);
                by("");
                historyDay("");
              }}
            >
              <ArrowLeftRight size={14} /> Preview
            </button>
          )}
          <button
            className="round"
            aria-label="Settings"
            onClick={() => setSheet("settings")}
          >
            <Settings size={21} />
          </button>
        </div>
      </header>
      {(__DEMO__ || offline || issue || queue.length > 0) && (
        <aside role="status">
          {__DEMO__
            ? "Sample data · Tap Preview to switch partners. Refresh to reset."
            : issue ||
              (offline ? "Offline · " : "") +
                (queue.length
                  ? queue.length +
                    " waiting to sync" +
                    (!safe ? " · Keep this window open" : "")
                  : "Showing saved data")}
          {issue && (
            <button onClick={conflict ? api.resolve : api.sync}>
              {conflict ? "Resolve" : "Retry"}
            </button>
          )}
        </aside>
      )}
      <main key={tab + me.id}>
        {tab === 0 && (
          <>
            <div className="intro">
              <div className="kicker">
                {hour >= 18 ? <Moon /> : hour < 12 ? <Sunrise /> : <Sun />}
                {pretty(today)}
              </div>
              <h1>
                Good {greeting}, <em>{me.name}</em>
              </h1>
            </div>
            <section className="hero">
              <Landscape />
              <Envelope />
              <h2>
                {received
                  ? (received.opened ? "Your letter from " : "A letter from ") +
                    other.name
                  : "A quiet moment"}
              </h2>
              <p>
                {received
                  ? received.opened
                    ? "Some words are worth reading twice."
                    : "A little love is waiting for you."
                  : "No letter yet today. There’s time."}
              </p>
              {received && (
                <button onClick={() => reveal(received)}>
                  {received.opened ? "Read again" : "Open your letter"}
                  <ArrowRight size={17} />
                </button>
              )}
            </section>
            <button className="compose flex" onClick={() => setSheet("write")}>
              <span className="tile">{sent ? <Check /> : <Feather />}</span>
              <span className="grow">
                <strong>
                  {sent
                    ? "Your letter to "
                    : draft
                      ? "Continue writing to "
                      : "Write to "}
                  {other.name}
                </strong>
                <small>
                  {sent
                    ? waiting
                      ? "Waiting to send"
                      : sent.opened
                        ? "Opened with love"
                        : "Sent with love"
                    : draft
                      ? "Your draft is here"
                      : "A few words for their day"}
                </small>
              </span>
              <ChevronRight />
            </button>
            <section className="thought">
              <div className="kicker">
                <span />A thought for today
                <span />
              </div>
              <blockquote>“{quote}”</blockquote>
            </section>
            <div className="progress">
              {[me, other].map((p, i) => (
                <button key={p.id} onClick={() => go(i + 1)}>
                  <Ring
                    done={count(d, p.id, i ? away : today)}
                    total={i ? visible.length : 10}
                  />
                  <span>{i ? other.name + "’s day" : "Your day"}</span>
                </button>
              ))}
            </div>
          </>
        )}
        {(tab === 1 || tab === 2) && (
          <>
            <div className="pageTitle">
              <h1>{own ? "My Day" : other.name + "’s Day"}</h1>
              {own && (
                <button
                  className="round"
                  onClick={() => setSheet("calendar")}
                  aria-label="History"
                >
                  <CalendarDays />
                </button>
              )}
            </div>
            <div className="dates">
              {own && (
                <button
                  aria-label="Previous day"
                  onClick={() => pick(shift(dd, -1))}
                >
                  <ChevronLeft />
                </button>
              )}
              {dateLabel(dd)}
              {own && (
                <button
                  disabled={dd >= today}
                  aria-label="Next day"
                  onClick={() => pick(shift(dd, 1))}
                >
                  <ChevronRight />
                </button>
              )}
            </div>
            <div className="summary flex">
              <Ring done={done} total={total} />
              <div>
                <h2>
                  {done === total && total
                    ? "Beautiful progress"
                    : own
                      ? "One step at a time"
                      : "A little encouragement"}
                </h2>
                <small>
                  {own
                    ? dd === today
                      ? "Every small act of care counts."
                      : "From your daily logbook"
                    : other.zone.replaceAll("_", " ") + " · Shared goals"}
                </small>
              </div>
            </div>
            {own && dd !== today && (
              <button onClick={() => pick("")}>Return to today</button>
            )}
            {(own ? ten : visible).map(row)}
            {!total && <p>Progress is private today.</p>}
          </>
        )}
        {tab === 3 && (
          <>
            <div className="pageTitle">
              <h1>Our Words</h1>
              <button
                className={"round " + (savedOnly ? "selected" : "")}
                aria-label="Favourites only"
                aria-pressed={savedOnly}
                onClick={() => filter(!savedOnly)}
              >
                <Heart fill={savedOnly ? "currentColor" : "none"} />
              </button>
            </div>
            <div className="search">
              <Search />
              <input
                type="search"
                aria-label="Search letters"
                placeholder="Search our letters"
                value={term}
                onChange={(e) => search(e.target.value)}
              />
            </div>
            <div className="filters">
              <select
                aria-label="Sender"
                value={sender}
                onChange={(e) => by(e.target.value)}
              >
                <option value="">Both of us</option>
                {[me, other].map((p) => (
                  <option value={p.id} key={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <input
                type="month"
                aria-label="Month"
                value={history}
                onChange={(e) => historyDay(e.target.value)}
              />
              {history && (
                <button aria-label="Clear month" onClick={() => historyDay("")}>
                  <X />
                </button>
              )}
            </div>
            {(() => {
              const list = letters
                .filter(
                  (l) =>
                    (!sender || l.sender === sender) &&
                    (!savedOnly || (l.sender === other.id && l.fav)) &&
                    l.d.startsWith(history) &&
                    [
                      l.body,
                      l.d,
                      dateLabel(l.d),
                      l.sender === me.id ? me.name : other.name,
                    ]
                      .join(" ")
                      .toLowerCase()
                      .includes(term.toLowerCase()),
                )
                .sort((a, b) => b.stamp.localeCompare(a.stamp));
              return list.length ? (
                list.map((l) => (
                  <article key={l.sender + l.d} className="letter">
                    <div className="kicker">
                      From {l.sender === me.id ? me.name : other.name}
                    </div>
                    <small>{dateLabel(l.d)}</small>
                    {l.sender === other.id && !l.opened ? (
                      <button className="primary" onClick={() => reveal(l)}>
                        <Mail />
                        Open letter
                      </button>
                    ) : (
                      <>
                        <p>{l.body || "Reconnect to read this letter."}</p>
                        {l.sender !== me.id && mark(l)}
                      </>
                    )}
                  </article>
                ))
              ) : (
                <p className="empty">No letters here yet.</p>
              );
            })()}
          </>
        )}
      </main>
      <nav>
        {tabs.map((t, i) => {
          const I = tabIcons[i];
          return (
            <button
              key={t}
              aria-current={tab === i ? "page" : undefined}
              onClick={() => go(i)}
            >
              <I />
              {t}
            </button>
          );
        })}
      </nav>
      <dialog
        ref={dialog}
        onCancel={() => setSheet("")}
        onClick={(e) => {
          if (e.target === dialog.current) setSheet("");
        }}
      >
        <div className="sheet">
          <button
            aria-label="Close"
            className="close round"
            onClick={() => setSheet("")}
          >
            <X />
          </button>
          {sheet === "write" && (
            <>
              <div className="kicker">
                <PenLine />
                Your Chellam
              </div>
              <h2>For {other.name}</h2>
              {sent ? (
                <div className="letter">
                  <p>{sent.body}</p>
                  <small>
                    {waiting ? "Waiting to send" : "Sent with love"}
                  </small>
                </div>
              ) : (
                <>
                  <p>What would you like {other.name} to carry into the day?</p>
                  <textarea
                    rows={6}
                    maxLength={1000}
                    aria-label="Your letter"
                    placeholder="Write something from your heart…"
                    value={draft}
                    onChange={(e) => api.draft(today, e.target.value)}
                  />
                  <small>{draft.length} / 1,000 · One letter a day</small>
                  <button
                    className="primary"
                    disabled={!draft.trim()}
                    onClick={() => {
                      api.change({
                        action: "send",
                        d: today,
                        body: draft.trim(),
                      });
                      setSheet("");
                      flash(
                        __DEMO__
                          ? "Letter added to this preview"
                          : offline
                            ? "Waiting to send"
                            : "Check delivery on Home",
                      );
                    }}
                  >
                    <Send />
                    Send with love
                  </button>
                  <button
                    className="full"
                    onClick={() => {
                      setSheet("");
                      flash(
                        safe
                          ? "Draft saved on this phone"
                          : "Draft kept for this session",
                      );
                    }}
                  >
                    Keep draft
                  </button>
                </>
              )}
            </>
          )}
          {sheet === "read" && shown && (
            <>
              <div className="kicker">
                <Mail />
                From {other.name}
              </div>
              <div className="letter">
                <p>{shown.body || issue || "Opening your letter…"}</p>
                <small>
                  {dateLabel(shown.d)} · {other.zone}
                </small>
                {shown.body && mark(shown)}
              </div>
              {!sent && (
                <button className="primary" onClick={() => setSheet("write")}>
                  <Feather />
                  Write back
                </button>
              )}
            </>
          )}
          {sheet === "calendar" && (
            <>
              <h2>My logbook</h2>
              <label>
                Choose a date
                <input
                  type="date"
                  max={today}
                  value={mine}
                  onChange={(e) => {
                    if (e.target.value && e.target.value <= today) {
                      pick(e.target.value);
                      setSheet("");
                    }
                  }}
                />
              </label>
              {Array.from({ length: 7 }, (_, i) => shift(today, -i)).map(
                (s) => (
                  <button
                    className="log"
                    key={s}
                    onClick={() => {
                      pick(s);
                      setSheet("");
                    }}
                  >
                    {pretty(s)}
                    <b>{count(d, me.id, s)} / 10</b>
                  </button>
                ),
              )}
            </>
          )}
          {sheet === "settings" && (
            <>
              <h2>Settings</h2>
              <p>
                {me.name} &amp; {other.name}
              </p>
              {__DEMO__ ? (
                <button
                  className="primary"
                  onClick={() => {
                    api.swap();
                    go(0);
                    search("");
                    filter(false);
                    by("");
                    historyDay("");
                  }}
                >
                  <ArrowLeftRight />
                  Preview as {other.name}
                </button>
              ) : (
                <>
                  <h3>
                    <ShieldCheck />
                    Device privacy
                  </h3>
                  {safe ? (
                    <button className="primary" onClick={api.lock}>
                      Lock now
                    </button>
                  ) : (
                    <>
                      <p>
                        Enable encrypted storage to keep letters and unsent
                        changes after closing. Requires a passkey with
                        encryption support. Otherwise this session stays in
                        memory.
                      </p>
                      <button
                        className="primary"
                        onClick={async () => {
                          try {
                            await api.protect();
                            flash("Private storage enabled");
                          } catch {
                            notify(
                              "Passkey encryption unavailable or cancelled. Your session is still in memory.",
                            );
                          }
                        }}
                      >
                        <ScanFace />
                        Enable passkey lock
                      </button>
                    </>
                  )}
                </>
              )}
              <h3>
                <Bell />
                Morning reminder
              </h3>
              <label>
                Local time
                <input
                  type="time"
                  value={d.reminder}
                  onChange={(e) =>
                    e.target.value && prefs({ reminder: e.target.value })
                  }
                />
              </label>
              <label>
                Time zone
                <select
                  value={me.zone}
                  onChange={(e) => prefs({ zone: e.target.value })}
                >
                  {Array.from(
                    new Set([
                      me.zone,
                      localZone(),
                      ...Intl.supportedValuesOf("timeZone"),
                    ]),
                  ).map((z) => (
                    <option key={z}>{z}</option>
                  ))}
                </select>
              </label>
              {localZone() !== me.zone && (
                <button onClick={() => prefs({ zone: localZone() })}>
                  Use {localZone()}
                </button>
              )}
              {__DEMO__ ? (
                <p>
                  Push and passkey setup are available in the connected iPhone
                  build.
                </p>
              ) : (
                <button
                  className="primary"
                  onClick={async () => {
                    try {
                      await api.notifications(!pushed);
                      setPush(!pushed);
                      notify("Reminder preference updated.");
                    } catch (e) {
                      notify(err(e));
                    }
                  }}
                >
                  {pushed ? "Turn off notifications" : "Enable morning push"}
                </button>
              )}
              {notice && (
                <p className="warn" role="status">
                  {notice}
                </p>
              )}
              <h3>
                <GlassWater />
                Water target
              </h3>
              <label>
                Glasses a day
                <select
                  value={d.water}
                  onChange={(e) => {
                    const water = +e.target.value;
                    prefs({ water });
                    const entry = entries.find(
                      (e) => e.owner === me.id && e.d === today && e.g === 0,
                    );
                    if (entry)
                      api.change({
                        action: "goal",
                        d: today,
                        g: 0,
                        v: Math.min(water, entry.v),
                        target: water,
                        version: entry.version,
                      });
                  }}
                >
                  {Array.from({ length: 30 }, (_, i) => (
                    <option key={i}>{i + 1}</option>
                  ))}
                </select>
              </label>
              <h3>
                <EyeOff />
                Shared with {other.name}
              </h3>
              <p>Only completion is shared. Notes and amounts stay private.</p>
              {goals.map((g, i) => (
                <label className="switch" key={g}>
                  {g}
                  <input
                    type="checkbox"
                    checked={!d.hidden.includes(i)}
                    onChange={(e) =>
                      prefs({
                        hidden: e.target.checked
                          ? d.hidden.filter((x) => x !== i)
                          : [...d.hidden, i],
                      })
                    }
                  />
                </label>
              ))}
              <h3>
                <Bookmark />
                Daily widget
              </h3>
              <p>
                Import Chellam.js into Scriptable, then add a medium Scriptable
                widget and select Chellam. It shows the daily thought without
                access to letters.
              </p>
              {!__DEMO__ && (
                <button className="full" onClick={api.logout}>
                  Sign out and clear this phone
                </button>
              )}
            </>
          )}
        </div>
      </dialog>
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
