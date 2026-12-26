# Reminder

A daily dua reader built with React, Bootstrap and Node.js.

## Run locally

Use Node.js 22.13 or newer and npm. Run these commands from the repository root.

```sh
npm ci
npm start
```

Open [Reminder](http://127.0.0.1:3000). Leave the terminal running. Both `npm start` and `npm run dev` watch the project. CSS changes appear in place. Client code, HTML and image changes reload the tab. Node restarts the server on backend edits and the browser reconnects automatically. A full reload can clear unsaved form entries. Run `npm test` for the database and account tests.

The default database is `data/reminder.sqlite`. Keep that directory private and persistent. The application serves only the JavaScript, CSS, HTML and three homepage images.

## Use Supabase Postgres

Set the server environment variable `DATABASE_URL` to the project's PostgreSQL connection string. This is a database URL with credentials, distinct from a Supabase API URL or browser key. For local use you can put it in an ignored `.env` file and run the following commands.

```sh
node --env-file=.env --watch server.js --dev
```

The server creates a dedicated `reminder` schema and tables on startup. The database role needs privileges to create the schema and tables. Keep this schema outside the exposed Data API schemas. Use a trusted TLS certificate chain. If needed, set `NODE_EXTRA_CA_CERTS` to the path to your project's CA certificate before starting Node.

Switching databases starts a separate collection of accounts and cards. Existing SQLite data stays on disk. Authentication and sessions are managed by the Node server. Photos are cropped to square JPEGs in the browser and stored with the profile.

## Using Reminder

- Select **Create account** or **Log in** on the welcome page. After signing in, choose a category in **Discover** to see its public duas. Bookmark a dua to add it to your stack.
- **Create dua** saves a private card by default. Public cards also appear in Discover under your display name. Your avatar opens your profile, including your own public and private cards.
- Swipe a card to the left or press **Next dua**. Finishing all saved cards earns one credit per day in the time zone captured at registration. Reading again does not earn additional credit. Missing a day resets the streak.
- Deleting an authored card removes it from every stack. Deleting an account requires the password and removes all its cards, profile, sessions and saved progress.

The starter collection in `library.js` contains the 17 numbered entries from *17 Duas from the Quran and Sunnah*, with Arabic, transliteration, meaning, benefits and references. Qur’an references link to Quran.com. Community posts are user submissions. Arrange content review before a public launch.

## Hosting

After `npm ci` and `npm run build`, start `node server.js`. Configure `HOST` and `PORT` as needed. Use HTTPS and `NODE_ENV=production` for secure session cookies. Sessions expire after 30 days. The built-in login throttle uses the socket address. Configure rate limiting at the edge if using a shared reverse proxy. Email verification, password resets and moderation tools are outside this build.

Bootstrap 4.5.3 CSS and its MIT license are included in `src/vendor`.
