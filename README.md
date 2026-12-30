# Reminder

A daily dua reader built with React, Bootstrap and Node.js.

## Run locally

Use Node.js 22 (22.13 or later in that major version) and npm. Run these commands from the repository root.

```sh
npm ci
npm start
```

Open [Reminder](http://127.0.0.1:3000). Leave the terminal running. Both `npm start` and `npm run dev` watch the project. CSS changes appear in place. Client code, HTML and image changes reload the tab. Node restarts the server on backend edits and the browser reconnects automatically. A full reload can clear unsaved form entries. Run `npm test` for the database and account tests.

The default database is `data/reminder.sqlite`. Keep that directory private and persistent. The application serves only the JavaScript, CSS, HTML, header logo, three homepage images and the My Stack frame.

## Deploy to Vercel and Supabase

One Vercel project serves the static frontend and the Node function in `api/[action].js`. Supabase provides PostgreSQL. Reminder manages sessions and defaults to password login until email codes are enabled. Profile photos are cropped to square JPEGs in the browser and stored in the database.

**A fresh checkout seeds 17 duas and no accounts.** With the optional local collection, setup seeds 87 duas. Setup leaves local SQLite accounts, cards and progress on disk. Plan a separate migration before launch if you need that data.

### 1. Initialize Supabase from your computer

1. Create a Supabase project in Sydney to match the Vercel function region (`syd1` in `vercel.json`). Keep the `reminder` schema outside the exposed Data API schemas.
2. Copy `.env.example` to a private `.env` file. In Supabase **Connect**, copy the [session pooler](https://supabase.com/docs/guides/database/connecting-to-postgres) URI (port 5432) into `DATABASE_SETUP_URL`. Replace the password placeholder with the URL-encoded database password. Keep this admin connection local.
3. Run `npm ci` and `npm run db:setup` from the repository root. Setup creates the private schema, tables and starter collection in one transaction. Repeat it before deploying schema or library updates. The app never runs PostgreSQL setup during build or on incoming requests.
4. Create a dedicated [login role](https://supabase.com/docs/guides/database/postgres/roles) named `reminder_app` with a unique password and no administrative privileges. In the Supabase SQL Editor, grant it access to the application tables. Repeat the grants after adding new tables.

```sql
GRANT USAGE ON SCHEMA reminder TO reminder_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA reminder TO reminder_app;
GRANT USAGE ON ALL SEQUENCES IN SCHEMA reminder TO reminder_app;
```

### 2. Connect Vercel

1. Import the GitHub repository into Vercel using the repository root and the **Other** framework preset. Use `main` for production. The checked-in [Vercel configuration](https://vercel.com/docs/project-configuration/vercel-json) sets the build command, `dist` output, security headers and the `/how-to-use` rewrite.
2. Set **Production** → `DATABASE_URL` to the Supabase **transaction pooler** URI (port 6543). Change the username to `reminder_app.PROJECT_REF`, retaining your actual project reference, and use the URL-encoded role password. Keep credentials server-side. Use a separate database for Preview deployments. Requests without a configured database return 503.
3. The Supabase shared pooler uses the [public Supabase root certificate](https://supabase-downloads.s3-ap-southeast-1.amazonaws.com/prod/ssl/prod-ca-2021.crt) bundled in `certs/`. Both setup and runtime verify the server certificate and hostname. Set `DATABASE_CA_CERT` to a replacement PEM if the provider rotates its CA.
4. Deploy and open the generated HTTPS URL. Verify the landing images and a direct visit to `/how-to-use`. Create a test account, bookmark a dua, finish the stack, log out and sign in again. Check the bookmark and streak. Redeploy after changing environment variables.

For an existing deployment, run `npm run db:setup` and repeat the table grants in step 1 before deploying Insights. This adds `dua_reads` and `stack_days`. SQLite applies the upgrade on startup. Both databases import the last recorded read per bookmark and the most recent streak. Earlier activity cannot be reconstructed. Running setup again preserves the recorded counts.

For local PostgreSQL testing, set `DATABASE_URL` in `.env` to a separate test database and run `node --env-file=.env --watch server.js --dev`. Plain `npm start` uses SQLite unless the shell exports `DATABASE_URL`.

### 3. Enable email codes

1. Configure custom SMTP in Supabase Auth. Keep the SMTP credential there. Enable email confirmations and new signups. Set the [email OTP](https://supabase.com/docs/guides/auth/auth-email-passwordless) length to six digits and expiration to 600 seconds. Use a 60-second sending interval.
2. In **Authentication → Emails → Templates**, paste the full [HTML source](emails/sign-in.html) into **Confirm sign up** and **Magic Link**. Use **Your Reminder verification code** as both subjects. Keep `{{ .Token }}` in the body.
3. Set `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` in the private local `.env` file. Use the project URL and publishable key from the same project. No service-role key is needed. For a local test with temporary Reminder data run `DATABASE_URL=:memory: AUTH_MODE=email node --env-file=.env server.js --dev`. Requesting a code contacts that Supabase Auth project and sends real email. Use a test inbox. Check signup, logout and subsequent login before enabling production.
4. Before switching Vercel, repeat the PostgreSQL setup and grants above for the new `users.auth_id` column and `email_challenges` table. Configure the two Supabase variables and `AUTH_MODE=email` in the target environment and redeploy. Use separate projects for tests and production.

In email mode, Reminder allows five verification attempts per code. It asks new users for a display name after verification. Existing password accounts must verify the inbox and supply their original password once, because those addresses were never verified. Linking retains the profile and stack, revokes old sessions and removes the password hash. Reverting to password mode will leave linked accounts unable to sign in with a password.

## Using Reminder

- Select **Continue with email**, **Create account** or **Log in** on the welcome page. After signing in, choose a category in **Discover** to see its public duas. Bookmark a dua to add it to your stack.
- **Create dua** saves a private card by default. Public cards also appear in Discover under your display name. Your avatar opens your profile, including your own public and private cards.
- Swipe a card to the left or press **Next dua**. Finishing all saved cards earns one credit per day in the time zone captured at registration. Reading again does not earn additional credit. Missing a day resets the streak.
- Open **My profile → Insights** for private reading totals, current and longest streaks, stack completions, daily activity over 7 or 30 days, and reads by category and dua. **Read again** counts each marked card and each complete pass. Opening a preview in Discover does not count. Creation totals reflect the current visibility of your existing duas. Removing a bookmark preserves reading history. Reads of deleted or inaccessible cards appear together under **Unavailable duas**.
- Deleting an authored card removes it from every stack. Deleting an account requires a fresh email code in email mode or the password in password mode. It removes the Reminder profile, cards, sessions and saved progress. Supabase Auth retains the email identity until an administrator removes it separately.

The starter collection in `library.js` contains the original 17 entries from *17 Duas from the Quran and Sunnah*. To include the 70 additional entries in a new database, place `daily-remind-70-expanded.json` in the project root before setup. Git and Vercel ignore this file. Production reads the expanded collection directly from Supabase. Running setup without the file leaves previously imported entries in place.

The cards use the title, category, Arabic, transliteration, meaning, benefit and source. Qur’an references link to Quran.com. Community posts are user submissions. Arrange content review before a public launch.

## Operations

For standalone hosting, run `npm ci`, `npm run build` and `node server.js`. Configure `HOST` and `PORT` as needed. Use HTTPS and `NODE_ENV=production` for secure session cookies. Vercel functions always set secure cookies. New sessions expire 48 hours after sign-in. Returning in the same browser does not extend that deadline. Signing out revokes the session immediately. Registration, login and deletion share a database-backed limit of 40 attempts per client IP per ten-minute window. Standalone hosting uses the socket address and Vercel uses its [forwarded client IP](https://vercel.com/docs/headers/request-headers#x-vercel-forwarded-for).

Password resets and moderation tools are outside this build. Signed-in responses currently include all visible cards. Monitor payload size and paginate before approaching [Vercel's response limit](https://vercel.com/docs/functions/limitations).

Bootstrap 4.5.3 CSS and its MIT license are included in `src/vendor`.
