# Connecting Supabase (real accounts)

The app runs in two modes:

- **Sample mode**: no Supabase values (no `.env` or `.env.local` file). No sign in, everything is saved on the phone. Handy for trying screens.
- **Real mode**: with the values. Our project's are already in `.env`, so this is the default. You sign in with your work email, and stamps, sessions, your status, who's out and the leaderboard all come from Supabase.

These are the steps to switch on real mode. You only do them once. Takes about 15 minutes.

## 1. Make a Supabase project

1. Go to [supabase.com](https://supabase.com) and sign in (GitHub sign in is fine).
2. Click **New project**.
3. Name: `outside-office`. Region: **Central EU (Frankfurt)** or **West EU**, close to Amsterdam.
4. Make up a database password and save it in your password manager. The app never needs it.
5. Click **Create new project** and wait a minute or two until it's ready.

## 2. Build the database

1. In the left menu, open **SQL Editor**, then **New query**.
2. Open the file `supabase/migrations/20261130000000_outside_office.sql` from this repo, copy all of it, and paste it in.
3. Press **Run**. You should see "Success. No rows returned".
   Do the same for every later file in `supabase/migrations/`, in date order (for example `20261209000000_two_rewards_per_card.sql`, which adds the free coffee at 4 stamps).
4. Make another **New query**, paste `supabase/seed.sql`, and change the company names and codes to the real companies in the building first. Press **Run**.
   - `join_code` is the CabFab code people type once to join their company.
   - `email_domain` is optional. Put e.g. `fabrikstudio.nl` and anyone signing in with that email joins that company automatically.

Check it worked: **Table Editor** in the left menu should show `companies`, `profiles`, `sessions`, `statuses` and `vouchers`.

## 3. Let the "Sign in" link come back to the app

People sign in by tapping the **Sign in** link in an email from Supabase (no password).
Supabase only sends people back to addresses you allow:

1. Left menu: **Authentication**, then **URL Configuration** (under Configuration).
2. Under **Redirect URLs**, click **Add URL** and add these three, one at a time:
   - `http://localhost:8081/**` (the app in your browser, when you press `w`)
   - `exp://**` (the app in Expo Go on your phone)
   - `outsideoffice://**` (the real installed app, later)
3. Click **Save**.

Open the email on the same device as the app: on your computer when you test in the browser, on your phone when you test in Expo Go.

Good to know: Supabase's built in email only sends a few emails per hour, and only to people in your Supabase team. That's fine for testing with your own email. Before colleagues join, we connect a proper email service (like Resend). That also lets us change the email's text, and add a 6 digit code (the app already has a "Got a code instead?" box for that).

### Testing without email

Supabase's built in email allows only a few emails per hour. To test without waiting:

1. **Authentication > Users > Add user > Create new user**. Type an email and a password, and tick **Auto Confirm User**.
2. In the app, tap **Sign in with a password instead** and use that email and password.

## 4. Copy two values into the app

1. Left menu: **Project Settings** (the cog), then **API Keys**. Copy the **Publishable key** (starts with `sb_publishable_`). If you only see "anon public", that one works too.
2. Click **Connect** at the top of the dashboard (or Project Settings, **Data API**) and copy the **Project URL** (looks like `https://abcd1234.supabase.co`).
3. In the app folder, copy `.env.example` to a new file called `.env.local`, and paste the two values in:

   ```
   EXPO_PUBLIC_SUPABASE_URL=https://abcd1234.supabase.co
   EXPO_PUBLIC_SUPABASE_KEY=sb_publishable_...
   ```

Both values are safe inside the app. **Never** put the `secret` or `service_role` key in this file or in chat: that one can read everything.

`.env.local` is ignored by git, so it stays on your computer.

## 5. Try it

1. Stop the app if it's running (Ctrl+C in the terminal), then `npx expo start` again. Expo reads `.env.local` at start.
2. The app opens on **Sign in**. Type your email, then open the email and tap **Sign in**.
3. Type your first name and your CabFab code. You land in onboarding, then home.
4. In Supabase, **Table Editor > profiles** now shows you. Check in at a spot and **sessions** gets a row.

## How it fits together

| What | Where it lives |
| --- | --- |
| Sign in (email link, or code later) | Supabase Auth, `src/app/sign-in.tsx` |
| Your name, company, settings | `profiles` table |
| Check in / check out, points | `sessions` table. Points are counted on the server (`check_out` function), so nobody can fake points from a phone |
| Rewards used (free coffee at 4 stamps, unlimited coffee day at 8) | `vouchers` table (`use_voucher` function checks you really earned it) |
| Your status (open to join, focusing, away) | `statuses` table |
| Who's out | `who_is_out` function: colleagues from your company, first names only |
| Leaderboard | `weekly_leaderboard` function: stamps per person this week, companies with 3+ people |

The points rules live in two places that must match: `src/lib/rules.ts` (the phone shows the result straight away) and `score_session` in the SQL (the server has the final say).

## Not connected yet

- Plans and invites ("Plan something together", the coffee walk invite) still use sample people. That's the next step.
- The testing buttons on the "All screens" page only change the phone, so use sample mode for those.

## Update: real colleagues and invites (December 2026)

The Who's out list, Plan something together and invites now use real people.
This needs one more piece of database. Run it once:

1. Supabase, left menu **SQL Editor**, then **New query**.
2. Paste all of `supabase/migrations/20261207000000_people_and_invites.sql` and press **Run**.
   You should see "Success. No rows returned".
3. Check it worked: **Table Editor** now also shows `invitations`, and
   **Database > Publications > supabase_realtime** lists `invitations`.

What it adds:

| What | How |
| --- | --- |
| Everyone who signed up, with status | `people()`: everyone in the building with a name, your own company first. Status is what they shared today, otherwise "Focusing" when checked in for deep work, "Open to join" for any other check in, else "Away". People who switch off "Show me" in Account stay hidden. |
| Invites | `invitations` table. You only see invites you sent or got (row level security). Sending, answering and calling off go through `send_invite`, `answer_invite` and `cancel_plan`. |
| Live | The app listens to `invitations` with Supabase Realtime, so an invite pops up on the other phone within a second. Status changes and check ins reach other phones through a small "people changed" broadcast, with a refresh every 30 seconds as a back up. |
