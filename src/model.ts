import { day, shift } from "./day";
export type Person = { id: string; name: string; zone: string };
export type Letter = {
  sender: string;
  d: string;
  body: string | null;
  opened: boolean;
  fav: boolean;
  stamp: string;
};
export type Entry = {
  owner: string;
  d: string;
  g: number;
  v: number;
  target: number;
  note?: string;
  version: number;
};
export type Data = {
  visible?: number[];
  me: Person;
  other: Person;
  letters: Letter[];
  entries: Entry[];
  hidden: number[];
  water: number;
  reminder: string;
};
export type Change = {
  action: string;
  d?: string;
  g?: number;
  v?: number;
  target?: number;
  note?: string;
  body?: string;
  version?: number;
  flag?: boolean;
  hidden?: number[];
  zone?: string;
  water?: number;
  reminder?: string;
};
export type State = {
  data: Data;
  queue: Change[];
  drafts: Record<string, string>;
};
export const empty = (data: Data): State => ({ data, queue: [], drafts: {} });
export function apply(data: Data, c: Change): Data {
  const { me, other } = data;
  if (c.action === "goal") {
    const entries = data.entries.filter(
      (e) => e.owner !== me.id || e.d !== c.d || e.g !== c.g,
    );
    return {
      ...data,
      entries: [
        ...entries,
        {
          owner: me.id,
          d: c.d!,
          g: c.g!,
          v: c.v!,
          target: c.target!,
          note: c.note,
          version: c.version! + 1,
        },
      ],
    };
  }
  if (c.action === "settings")
    return {
      ...data,
      me: { ...me, zone: c.zone! },
      hidden: c.hidden!,
      water: c.water!,
      reminder: c.reminder!,
    };
  const sender = c.action === "send" ? me.id : other.id;
  const letters = data.letters.filter(
    (l) => l.sender !== sender || l.d !== c.d,
  );
  let letter = data.letters.find((l) => l.sender === sender && l.d === c.d)!;
  if (c.action === "send")
    letter = {
      sender,
      d: c.d!,
      body: c.body!,
      opened: false,
      fav: false,
      stamp: new Date().toISOString(),
    };
  else if (!letter) return data;
  else if (c.action === "open") letter = { ...letter, opened: true };
  else letter = { ...letter, fav: c.flag! };
  return { ...data, letters: [letter, ...letters] };
}
export function example(): Data {
  const me = { id: "a", name: "Alex", zone: "Indian/Mauritius" },
    other = { id: "s", name: "Sam", zone: "Europe/Zurich" };
  const letters: Letter[] = [],
    entries: Entry[] = [];
  for (const p of [me, other]) {
    const d = day(p.zone);
    const messages =
      p === other
        ? [
            "If I could pick one place to have my morning coffee, it would be wherever you are.",
            "I saw something funny on the train and reached for my phone. You’re still the first person I want to tell.",
            "I hope you know how proud I am of you, even on the quiet days.",
          ]
        : [
            "",
            "Save me a little of your evening. I want to hear every detail.",
            "A few more mornings until we wake up in the same place.",
          ];
    messages.forEach((body, i) => {
      if (body)
        letters.push({
          sender: p.id,
          d: shift(d, -i),
          body,
          stamp: new Date(Date.now() - i * 86400000).toISOString(),
          opened: i > 0,
          fav: i === 1 && p === other,
        });
    });
    for (let i = 0; i < 7; i++)
      for (let g = 0; g < 10; g++) {
        const target = g === 0 ? 10 : g === 3 ? 480 : 1;
        if ((g + i) % 10 < (i ? 5 + (i % 5) : p === me ? 4 : 6))
          entries.push({
            owner: p.id,
            d: shift(d, -i),
            g,
            v: g === 0 && !i ? 6 : target,
            target,
            version: 1,
          });
      }
  }
  return {
    me,
    other,
    letters,
    entries,
    hidden: [],
    water: 10,
    reminder: "07:30",
  };
}
