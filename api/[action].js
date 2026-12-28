import { emailAuth } from '../email-auth.js'
import { createAPI } from '../api.js'
import { postgresDatabase } from '../database.js'
import { handleAPI } from '../http-api.js'

// Reuse one pool per warm function. Never fall back to local SQLite on Vercel.
let api
function getAPI() {
  if (!process.env.DATABASE_URL) return null
  return (api ??= createAPI(postgresDatabase(process.env.DATABASE_URL), Date.now, emailAuth()))
}

export default function handler(req, res) {
  return handleAPI(req, res, getAPI, { vercel: true })
}
