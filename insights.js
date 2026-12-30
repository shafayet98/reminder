import { check } from './auth-helpers.js'

export async function recordRead(run, uid, id, today, replay) {
  const [saved] = await run(
    'UPDATE saved SET read_day=? WHERE uid=? AND dua=? RETURNING dua',
    today,
    uid,
    id,
  )
  check(saved, 'Card unavailable.', 404)

  // A normal pass has one read per card per day. Each "Read again" pass
  // has its own ID so retrying a request doesn't add another read or finish.
  const [recorded] = await run(
    `INSERT INTO dua_reads(uid,read_day,dua,category,last_replay)
     SELECT ?,?,id,category,? FROM duas WHERE id=?
     ON CONFLICT(uid,read_day,dua) DO UPDATE
       SET reads=dua_reads.reads+1, last_replay=excluded.last_replay
       WHERE excluded.last_replay IS NOT NULL
         AND dua_reads.last_replay IS DISTINCT FROM excluded.last_replay
     RETURNING dua`,
    uid,
    today,
    replay,
    id,
  )
  if (replay && !recorded) return
  const pending = replay
    ? await run(
        `SELECT 1 FROM saved s LEFT JOIN dua_reads r
           ON r.uid=s.uid AND r.dua=s.dua AND r.read_day=?
         WHERE s.uid=? AND r.last_replay IS DISTINCT FROM ? LIMIT 1`,
        today,
        uid,
        replay,
      )
    : await run('SELECT 1 FROM saved WHERE uid=? AND read_day IS DISTINCT FROM ? LIMIT 1', uid, today)
  if (pending.length) return

  await run(
    `INSERT INTO stack_days(uid,read_day) VALUES (?,?)
     ON CONFLICT(uid,read_day) DO UPDATE SET finishes=stack_days.finishes+1 WHERE ?=1`,
    uid,
    today,
    Number(!!replay),
  )
  await run(
    `UPDATE users SET streak=CASE WHEN last_day=? THEN streak+1 ELSE 1 END,last_day=?
     WHERE id=? AND last_day IS DISTINCT FROM ?`,
    today - 1,
    today,
    uid,
    today,
  )
}

export async function getInsights(run, uid, today) {
  const byDua = await run(
    `SELECT dua,category,CAST(SUM(reads) AS INTEGER) AS reads,MAX(imported) AS imported
     FROM dua_reads WHERE uid=? GROUP BY dua,category`,
    uid,
  )
  const recent = await run(
    `SELECT read_day,CAST(SUM(reads) AS INTEGER) AS reads FROM dua_reads
     WHERE uid=? AND read_day BETWEEN ? AND ? GROUP BY read_day`,
    uid,
    today - 29,
    today,
  )
  const days = await run(
    'SELECT read_day,finishes,imported FROM stack_days WHERE uid=? ORDER BY read_day',
    uid,
  )
  let streak = 0
  let longest = 0
  let finishes = 0
  let previous
  for (const day of days) {
    streak = previous === day.read_day - 1 ? streak + 1 : 1
    previous = day.read_day
    longest = Math.max(longest, streak)
    finishes += day.finishes
  }
  return {
    byDua,
    recent,
    finishes,
    longest,
    completedDays: days.length,
    partial: byDua.some((row) => row.imported) || days.some((day) => day.imported),
  }
}
