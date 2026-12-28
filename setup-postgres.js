import { setupPostgres } from './database.js'

const url = process.env.DATABASE_SETUP_URL || process.env.DATABASE_URL
if (!url) {
  console.error('Set DATABASE_SETUP_URL or DATABASE_URL in .env before running npm run db:setup.')
  process.exitCode = 1
} else {
  try {
    await setupPostgres(url)
    console.log('Reminder schema and starter duas are ready.')
  } catch (error) {
    // Driver errors may contain connection details or SQL parameters.
    console.error('PostgreSQL setup failed. Check the URL, TLS certificate and permissions.', error.code)
    process.exitCode = 1
  }
}
