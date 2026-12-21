# Chellam

A private daily letter and wellbeing journal for two people. This is a local development build. The production version needs a dedicated GitHub Pages origin and a new Supabase project. Do not put real messages into the preview.

## Try it on a Mac

Open the standalone preview in a browser. Use the Preview switch in the top right to change partners. Try opening a letter, sending one back, switching profiles, hiding a goal in Settings and searching Our Words. Refresh resets the sample journal. The standalone preview is for local use only. Keep it outside the GitHub repository.

For a fresh demo with fictional names, use Node 24 in the extracted project directory.

```sh
npm ci
npm test
npm run demo
open preview/index.html
```

## Daily inspiration on both iPhones

The widget works independently of the server. No login, token, or account access is needed. Use a separate copy on each iPhone.

1. Install [Scriptable](https://apps.apple.com/app/id1405459188). Save the supplied Chellam.js in Files. In Scriptable, create a script named Chellam, paste in the contents of widget/Chellam.js and run it once. You can also save the file directly into the Scriptable folder in iCloud Drive if configured.
2. Long-press the Home Screen, choose Edit and Add Widget, select Scriptable and choose medium or large.
3. Hold the widget, choose Edit Widget, then choose the Chellam script. Leave the parameter empty until deployment. Later, enter only your public HTTPS app URL to set the tap destination. iOS may open this link in Safari.
4. The widget displays an original daily thought on forest green. Its 365 entries combine short reflections with recurring prompts. It requests a refresh just after local midnight. iOS chooses the actual refresh time. It never retrieves partner letters. Its date follows the phone. Set the matching zone in Chellam, especially after travel.

## Connect a dedicated backend

1. Create a new Supabase project. Save the project URL and the publishable key locally. Create two confirmed email users under Authentication → Users. Use unpredictable, unique random passwords if required and disable public sign-ups. Leave email sign-in enabled. Only administrators should have access to the dashboard.
2. Configure [custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp) to deliver email to both people. The default sender restricts delivery to project team members. Change the Magic Link email template to include the one-time token, for example `Your Chellam code is {{ .Token }}`. Use a short expiry and rate limits. Confirm delivery to both addresses. See [email OTP](https://supabase.com/docs/guides/auth/auth-email-passwordless).
3. Run supabase/migrations/202612180001_pair.sql once in the SQL Editor. Keep the chellam schema outside exposed schemas. Paste the contents of supabase/pair.example.sql into a new private query. Replace the placeholders there with the two Auth UUIDs and names, verify the time zones, then execute together. Do not save the filled query in your repository. Email verification determines identity. Only the two explicitly enrolled UUIDs can read the private journal. The preview switch is absent from production.
4. From this project folder, run `node setup.mjs`. Supply the project URL, publishable key and contact email. This creates .env.local with three public settings and .env.morning with private signing credentials. Both are ignored by Git. Keep a secure backup of the latter. Never put its contents in GitHub, logs, chat, or the front end.
5. Run `npm run build` followed by `npm run preview`. Open the localhost URL it prints. Test both accounts in separate browser profiles. Use only sample data until acceptance checks pass. To try on iPhone use the deployed HTTPS URL. A plain LAN IP is unsuitable for passkeys and Web Push.

## Configure 7:30 reminders

The server checks each stored time zone once per minute. The default time is 07:30 local. The Edge Function sends generic, encrypted Web Push with a 30-minute lifetime. A lease prevents overlapping jobs. Delivery can be delayed, skipped or repeated if a service fails. A user has one active Apple subscription. Subscribing again from another phone replaces the old subscription.

1. Install the [Supabase CLI](https://supabase.com/docs/guides/local-development/cli/getting-started). Use the reference of the same project.
   
   ```sh
   supabase login
   supabase link --project-ref YOUR_PROJECT_REF
   supabase secrets set --env-file .env.morning
   supabase functions deploy morning
   ```
2. Confirm the function has SUPABASE_URL and a default secret in SUPABASE_SECRET_KEYS. The older service-role key is also supported. JWT verification is disabled for this one scheduled endpoint in supabase/config.toml. The function checks its own long, randomly generated bearer token before accessing the database. Never deploy without the token check.
3. In the Supabase Vault dashboard, add two secrets. Use chellam_url for the project URL without a trailing slash and chellam_token for the exact MORNING_TOKEN value without the key name. Then run supabase/schedule.sql in the SQL Editor. Verify Cron, pg_net and the morning job are active. Monitor usage, delivery failures and project inactivity. See [scheduled functions](https://supabase.com/docs/guides/functions/schedule-functions).
4. Only Apple push endpoints are accepted. On iPhone, open the deployed site in Safari, tap Share → Add to Home Screen, enable Open as Web App if offered, then launch the installed icon. Sign in and confirm the time zone in Settings. Tap Enable morning push and allow notifications. Repeat on the other iPhone. Set the reminder a few minutes ahead to test while the app is closed, then restore 07:30. The notification opens Home and contains no letter text. Check Focus settings. [WebKit guidance](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/).

## GitHub Pages

Use a dedicated origin, ideally a dedicated custom subdomain with HTTPS or a GitHub account hosting only Chellam. Apps at different paths of the same origin share browser storage and a passkey trust boundary. Restrict repository writes and protect the deployment branch. Only public application assets go into dist. Assume the published site is public.

1. Create an empty GitHub repository. Set Settings → Pages → Source to GitHub Actions. Use an eligible plan if you want a private repository.
2. Under Settings → Secrets and variables → Actions → Variables create three repository variables matching .env.local. These are VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY and VITE_VAPID_PUBLIC_KEY. Use a publishable key beginning with sb_publishable_. Never use a service-role key.
3. From the extracted source folder, inspect the staged file list before pushing. Include .github and .gitignore. Do not add a customised preview, credentials or real names.

   ```sh
   git init -b main
   git add .
   git diff --cached --name-only
   git commit -m "Build Chellam for two private accounts"
   git remote add origin https://github.com/YOUR_ACCOUNT/YOUR_REPO.git
   git push -u origin main
   ```
4. The included workflow tests, builds and publishes only dist. Verify the deployment URL under Actions, turn on HTTPS and set Supabase Auth’s site URL. Keep this origin stable for passkeys. Avoid deploying the demo. [Pages deployment documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).

## Privacy and behaviour

- One immutable letter per sender-local day. The recipient has to open a new letter online once before its text can be cached. Opening it records a read receipt. Favourites are private to the recipient. Our Words displays sender-local dates. The Home card follows the sender’s current day. Yesterday’s unread letter remains in Our Words.
- Both devices refresh while the app is visible, roughly every 20 seconds and on reconnect. Settings control which goals the other person sees. The server returns only shared completion states. Hide a goal before recording it if it should stay private. Previously shared information may remain visible on an offline phone until refresh.
- Water and sleep support amounts. Other goals are checkboxes. The optional gratitude note saves on leaving its field. Drafts are local and tied to a day. The app does not make medical recommendations.
- In Settings, enable passkey lock to store the local journal, session and queue encrypted with AES-GCM, using a WebAuthn PRF-capable passkey. The OS selects device verification, which may include Face ID or a passcode. Some browsers lack this feature. Without it, personal data stays in memory during the session. Signing out deletes the local vault. If you lose the passkey, clear the local copy and sign in again. Unsynced changes will be lost. Background locking and app-switcher concealment are best effort on iOS.
- The backend can read stored content. This is not end-to-end encryption. Protect the Supabase administrator account, maintain backups and keep the project dedicated to these two users. Server deletion is an administrator task. Deleting an Auth user cascades to that account’s personal entries and shared letters. Back up any wanted data first.
- Travel requires confirming a new zone in Settings. The widget uses the iPhone clock. Push and background processing depend on iOS and network conditions. Keep Chellam open after reconnecting until pending changes clear. Resolve a version conflict only after copying the local change. Resolution discards the conflicting change and uses the current server record.

## Acceptance before using real data

Run the following in a test checkout. The connected test builds dist with a simulated service URL, so rebuild with real settings afterwards.

```sh
npm ci
npm test
npm run demo
npx playwright install chromium
node tests/flow.mjs
node tests/connected.mjs
npm run build
```

Check both physical phones for email delivery, device verification, relaunch while offline, sign-out, home-screen layout and push. Send a sample letter each way. Check the archive, private gratitude, a hidden goal, and both dates near midnight. Test that an unpaired account has no access. Verify Scriptable changes on the next day. Until these checks pass, treat this as a development build.

The calendar uses a date picker and seven-day history. This release omits custom categories, PDF exports, monthly summaries, instant message alerts and external quote feeds. Rebuild the local daily library and Scriptable script together with `npm run widget`.

## Deployment checks on macOS

With GitHub CLI authenticated and the correct remote set, use `gh variable set --env-file .env.local` to load only the three public variables into GitHub. Check the file contains just those three settings first. Use `gh variable list` to verify the names. Keep .env.morning in Supabase Edge Function secrets only. For a new GitHub repository, push README.md and .gitignore first, set Pages to GitHub Actions, set the public variables, then push the other source files and workflow. This avoids a deployment attempt before Pages is enabled.

To diagnose a missing reminder without revealing device tokens, use the Supabase SQL Editor to run the following read-only queries.

```sql
select p.slot, p.zone, p.reminder, now() at time zone p.zone as local_now,
       (d.owner is not null) as subscribed, d.last_sent
from chellam.people p left join chellam.devices d on d.owner=p.id
order by p.slot;

select jobname, schedule, active from cron.job where jobname='chellam-morning';
```

Expect two account rows, two subscriptions after installation and one active job. The last_sent date records acceptance by the push service. The phone can still delay or silence an alert. If you already tested successfully today, restore 07:30 and wait until the next local day. To check the scheduler without sending private data, open Edge Functions → morning → Invocations. A 204 response is normal, including when nobody is due. A 401 points to the Vault token or JWT settings. A 500 points to a server key, database or signing configuration problem. A 503 indicates a send or result-recording error. Check logs without exposing keys or full subscription URLs.

If a code never arrives, inspect Auth logs, SMTP sender verification, spam and provider limits. If you receive a link, review the Magic Link template. If the account is unpaired, compare the two UUIDs with Authentication → Users and confirm that the Data API is enabled for public. Never expose the chellam schema.

See [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages), [GitHub variables](https://cli.github.com/manual/gh_variable_set), [Supabase Vault](https://supabase.com/docs/guides/database/vault) and [Supabase server keys](https://supabase.com/docs/guides/getting-started/migrating-to-new-api-keys).
