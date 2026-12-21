import fs from "node:fs";
const lines = `Even on busy days, there is time to be kind.
A small beginning counts as a beginning.
Rest belongs in a life you love.
The day has room for a change of mind.
The best part of a letter is the person behind it.
There is courage in asking for a hand.
A familiar voice can turn a room into home.
Distance changes the view between us.
A little light still reaches a long way.
A day can be good without going to plan.
Small promises are worth keeping.
There is no prize for hurrying through joy.
There is beauty in being known by someone.
Gentleness takes practice.
A slow morning is still a start.
Some days, showing up takes real courage.
Your company is a gift.
The ordinary things we share become our story.
A pause can be a turning point.
You have time to learn as you go.
Love lives in the details we remember.
Patience makes space for new answers.
Hope can be a very quiet thing.
You are allowed to feel proud of small things.
One good moment can change an afternoon.
Every friendship began with a hello.
What matters deserves your attention.
Kind words travel well.
A kind choice need only take a second.
There is more to you than what you finish.
A good question can open a door.
One honest sentence can bring two people closer.
There are many ways to say I love you.
The little things add up to a life.
A different pace can reveal a different view.
An imperfect day can hold a beautiful memory.
Someone is glad you are here.`.split("\n");
const ends = `Let that be enough for today.
Give yourself a moment to take it in.
Carry that thought with you today.
Keep a little space for wonder.
Take the next step at your own pace.
Start with one small act of care.
Share a quiet moment with someone you love.
Notice what makes you smile today.
Save some kindness for yourself, too.
Let today unfold a little at a time.`.split("\n");
const quotes = Array.from(
  { length: 365 },
  (_, i) => lines[i % 37] + " " + ends[i % 10],
);
quotes[0] = lines[0];
quotes[7] =
  "Distance changes the view between us. It never changes who I look for first.";
quotes[44] =
  "We see the same sky at different hours. Somewhere between them is our morning.";
if (new Set(quotes).size !== 365) throw Error("Duplicate daily reading");
fs.writeFileSync("src/quotes.json", JSON.stringify(quotes, null, 2));
fs.writeFileSync(
  "widget/Chellam.js",
  `// Chellam · Medium or large Scriptable widget. No network access.
// Optional widget parameter: your public HTTPS app URL, without secrets.
const quotes=${JSON.stringify(quotes)}
const now=new Date()
const day=Math.floor(Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())/86400000)
const w=new ListWidget()
w.backgroundColor=new Color('#123D32')
w.setPadding(15,18,15,18)
const header=w.addStack()
header.centerAlignContent()
const icon=header.addImage(Image.fromData(Data.fromBase64String('${fs.readFileSync("widget/badge.png").toString("base64")}')))
icon.imageSize=new Size(22,22)
icon.cornerRadius=6
header.addSpacer(7)
const brand=header.addText('Chellam')
brand.font=Font.boldSystemFont(14)
brand.textColor=new Color('#E2CF96')
header.addSpacer()
const date=header.addText(now.toLocaleDateString('en-GB',{weekday:'short',day:'numeric'}).toUpperCase())
date.font=Font.mediumSystemFont(11)
date.textColor=new Color('#E2CF96')
w.addSpacer()
const q=w.addText(quotes[(day*47)%365])
q.font=new Font('Georgia-Italic',config.widgetFamily==='large'?25:18)
q.textColor=new Color('#FAF8F2')
q.minimumScaleFactor=0.65
w.addSpacer()
const param=args.widgetParameter||''
if(/^https:\\/\\//i.test(param))w.url=param
w.refreshAfterDate=new Date(now.getFullYear(),now.getMonth(),now.getDate()+1,0,1)
if(config.runsInWidget)Script.setWidget(w)
else await w.presentMedium()
Script.complete()
`,
);
