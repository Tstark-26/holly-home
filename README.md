# Holly & Home — Christmas Invitations v4

**Already deployed? Read UPDATE_GUIDE.txt first. Run only supabase/upgrade-v4.sql in your existing database before updating the existing GitHub repository. Do not run the original setup.sql again.**

V4: personalized single-use Christmas cards for Mum, Dad, Martha and Wilfred; copy the whole family invitation or share individually on WhatsApp; welcoming messages before joining and after sign-in.

Existing features: Games & festive fun, prize leaderboard, challenge wheel, Kenyan jokes, virtual surprises, matching couples quiz, room-specific memory wall, polls, annual celebrations, gratitude wall, sealed time capsules, family Secret Santa and family connections. Lilian is now restricted to the couple room. Alexander can choose both rooms. Existing usernames and passwords remain unchanged.

A private, installable Christmas chat app for Alexander and Lilian, with a separate invite-only Family Lounge. It includes two personalized AI-created Christmas artworks inspired by the supplied couple photo. Personal artwork is bundled outside the public directory and is served only after a valid couple-room login. Keep the source repository private and share the deployment link only with intended people.

## Test locally first (no database needed)

1. Extract this ZIP. Install Node.js 20+ from https://nodejs.org if needed.
2. Double-click START_WINDOWS.bat, or open CMD inside the extracted folder and run `npm run dev`.
3. Open http://localhost:3000 in your normal browser and select **Enter as Alexander**.
4. Open the same URL in a different browser profile or an Incognito window and select **Enter as Lilian**.
5. Send each other a Christmas message. Messages synchronize automatically while the page is open (normally within about 4.5 seconds). React, use emoji, and open your private keepsakes.
6. Sign in as Alexander, open Family & invitations, generate a single-use invitation and copy it. Open it in a third independent browser profile to claim a family account. Verify that the family account cannot see the couple room or private artwork.
7. Close the server to end the demo. **Temporary fake records reset when the server restarts. Use fictional test messages and passwords.**

Run `npm test` for the included automated tests.

## Deploy to Vercel: only TWO environment variables

This project intentionally avoids Supabase Authentication user creation, anon/legacy key setup and the four-variable workflow used for Tulia Care. The app manages invitation-only accounts, salted password hashes and opaque HTTP-only sessions. Use a NEW Supabase project, not the nanny agency database.

### Step 1 — create the database

1. Sign in at https://supabase.com/dashboard, then create a new project (e.g. holly-home).
2. Open **SQL Editor > New query**.
3. Open the included file `supabase/setup.sql` in Notepad or VS Code; copy the complete text and paste it into SQL Editor.
4. Click Run once. The final query returns TWO rows, with role, label, and private_invitation_code: owner/Alexander and partner/Lilian.
5. Copy and store BOTH codes privately. The owner code belongs to Alexander; the partner code belongs to Lilian. Each code is single-use and expires after 7 days. Do not share screenshots of them.
6. In Table Editor, verify holly_members, holly_invites, holly_sessions, holly_messages, holly_reactions, and holly_limits exist. Then run supabase/upgrade-v4.sql as a separate query to add v2 activities. Leave all RLS protections enabled. If Data API is disabled, enable it and expose public schema (without granting anon/authenticated table permissions).

**Do NOT create users under Authentication > Users.** Account setup happens inside the app using the codes.

### Step 2 — get two values from Supabase

- Project URL: open your project's dashboard and copy its project ID from the address bar. For example dashboard/project/abcdefghijklmnopqrst becomes https://abcdefghijklmnopqrst.supabase.co (use YOUR id).
- New secret key: Settings > API Keys > Secret keys. Copy the key beginning with sb_secret_. Do NOT use the legacy service_role JWT or the Publishable key with this app. If necessary create a new secret key in the dashboard. Never send or commit the secret.

### Step 3 — upload to GitHub, preserving folders

Use GitHub Desktop (recommended given previous folder upload issues).

1. Create a new PRIVATE repository named holly-home on github.com.
2. In GitHub Desktop, File > Clone Repository > choose holly-home > Clone.
3. Repository > Show in Explorer. Copy all contents of the extracted ZIP into this local repo (do not put them inside a second nested directory).
4. Check that api/, lib/, public/, private/, supabase/, tests/, package.json and vercel.json are at the repository root.
5. Keep .gitignore; never upload a real .env or any invitation codes. Commit changes and Push origin.

private/ contains the personalized artwork. It is intentionally outside public/. The Vercel function bundles these assets and checks the current user's room permission before serving them. Verify that the repository remains private. Anyone with repository access can see these bundled artworks.

### Step 4 — import into Vercel

1. Open https://vercel.com/new and import holly-home from GitHub.
2. Framework preset: Other. Root Directory: repository root (./). Build Command and Install Command blank. Output Directory: public.
3. The supplied vercel.json specifies the static output and function bundle settings.
4. Under the PROJECT's Environment Variables, create TWO separate entries using the new Vercel form:

Variable 1:
- Type: Config
- Key: SUPABASE_URL
- Value: your real Supabase project URL
- Note: leave blank
- Environment: Production (or the deployment environment being used)

Variable 2:
- Type: Secret
- Key: SUPABASE_SECRET_KEY
- Value: your real Supabase sb_secret_ key
- Note: leave blank
- Environment: Production

Save and redeploy after setting both variables. Deploy as a personal, non-commercial project, subject to Vercel Hobby plan limits (if using Hobby).

### Step 5 — verify the actual database connection

Open the deployment's /api address (https://YOUR-APP.vercel.app/api).

Expected: {"mode":"live","database":"connected","version":3}

Unlike a configuration-only test, this calls a database function. If database:error appears, the response includes a safe diagnostic code:
- DATABASE_CONFIG: project URL missing or incorrect key type; must use the new sb_secret_ key.
- DATABASE_AUTH: key rejected or permissions wrong. Make sure the secret came from the SAME project whose URL is configured.
- DATABASE_SCHEMA: run setup.sql once in the correct project and ensure the Data API is active and public schema exposed.
- DATABASE_CONNECTION: check the actual URL or Supabase project availability.
- DATABASE_ERROR: inspect the Vercel runtime logs for sanitized database status/code.

If mode:setup, check the exact two variable names, values, environment and redeploy.

### Step 6 — join as Alexander and Lilian

1. Open the deployed home page, click **Use invitation**, paste Alexander's owner invitation code.
2. Enter display name Alexander, username alex (or another name of your choice), and a strong password (at least 10 characters). Create account.
3. Send the website link and ONLY Lilian's partner invitation code privately to Lilian. She uses **Use invitation**, enters the code, chooses her own username and password, creates her account.
4. Both of you can now send and receive messages in Just us; no fake messages are inserted in the live database.
5. For relatives, Alexander opens People / Family & invitations, creates a Family lounge only invitation, and shares the generated one-time link privately. Relatives create their own accounts. Each gets access to Family Lounge only; couple messages and artwork remain restricted. Alex can revoke unused invitations or remove family access from the same page.

If the initial codes are lost before the accounts are created, use this query in SQL Editor to create NEW initial codes only for unclaimed roles (never expose codes). The app restricts one owner and one partner even if multiple unclaimed codes exist:

```sql
set search_path = public, extensions;
with roles(role,label) as (values ('owner','Alexander'),('partner','Lilian')),
codes as materialized (
 select role,label,encode(gen_random_bytes(20),'hex') as code
 from roles where not exists
 (select 1 from public.holly_members m where m.role=roles.role)
), inserted as (
 insert into public.holly_invites(code_hash,role,label,expires_at)
 select encode(digest(code,'sha256'),'hex'),role,label,now()+interval '7 days' from codes
 returning code_hash
)
select role,label,code as private_invitation_code
from codes join inserted on inserted.code_hash=encode(digest(codes.code,'sha256'),'hex');
```

If a role already claimed its account, this recovery query deliberately does not create another account. Store passwords safely; there is no automated password reset or email recovery in this starter.

## Install to phone

- Android: open deployed HTTPS URL in Chrome, menu > Install app or Add to Home screen.
- iPhone: open in Safari, Share > Add to Home Screen (enable Open as Web App if offered).
- Desktop: install using the browser address bar or menu. The app provides its own Install button with instructions.
- Browser support varies. After initial loading, the service worker caches the public shell only. Live chat and private photos need connectivity; messages and personal images are deliberately not cached. Device alerts while the app is open are available in Fun & games; no background push notifications are included.
- Localhost is useful on your computer; for two phones, deploy the HTTPS version. A local HTTP network address is not usually sufficient for installable PWA behavior.

## Privacy and future improvements

The app is invite-only and authenticates with password hashes using salted scrypt, random hashed session tokens and HTTP-only cookies. The database tables and functions have RLS and no direct anon/authenticated grants. App API authorizes every private action and each room. The key remains server-side. Public assets are generic Christmas décor only; private photos are delivered by an authenticated photo endpoint and are never cached by the service worker. Session expires after 30 days. Rate limits protect login, invite claims, chat sending and invitations.

This is a testable personal starter, not an independently security-audited or end-to-end encrypted messenger. Database/project and repo administrators can access content. Other members in a room may retain or screenshot messages. Use strong unique passwords, keep the Git repo and invitation codes private, and add MFA/account recovery and stronger anti-abuse features if expanding beyond the immediate family. Children should use the app with appropriate parental permission and supervision. Do not use it for highly sensitive communications. Restrict admin access and agree how family images/messages can be shared.

The model is intentionally extensible: separate members, invitations, sessions, room-scoped messages and reactions; role-gated couple/family spaces. Invite family members now without changing the schema. Later extend with event pages, family-only photo uploads, games, Christmas awards, Secret Santa, or further named rooms using database migrations. Change text and colours in public/index.html and public/styles.css. Change features in public/app.js, api/index.js and lib/store.js. The artwork can be replaced in private/ after consent. To update cached public assets, bump the CACHE name in public/sw.js.

## Verification and limits

Automated API tests cover separate Alexander/Lilian sessions, bidirectional chat, reactions, single-use invitations, family room boundaries, restricted photo access, unauthorized deletion, revocation and logout. The modern secret-key header is tested with a mocked REST response. SQL syntax and API schema were reviewed, but no live Supabase project was connected here. Verify on the deployed URL with real credentials, from two phones, before relying on it. Browser render and native installation are not verified in this environment.


## v2 verification

The automated test suite checks account and room isolation, scored games, private couples quiz, Secret Santa recipient visibility, polls, challenge approval, sealed time capsules, memory access, celebration records, prizes, family connections and v2 screen markup. Actual live Supabase/Vercel deployment, rendered browser UI and phone installation have not been verified in this environment.


## Version 3

See UPDATE_GUIDE.txt for the current upgrade process. Memory Galore is the first screen after sign-in, with separate family and couple albums, original generated instrumental music, slideshow controls, new reactions and comments, and a larger family championship. For a fresh install, run setup.sql and then upgrade-v3.sql. For an existing install, use upgrade-v3.sql only.
