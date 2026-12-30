import React, { useEffect, useRef, useState } from 'react'

export function EmailForm({ call, busy, error, clearError, done, deleteEmail }) {
  const [email, setEmail] = useState(deleteEmail || '')
  const [{ step, ticket }, change] = useState({ step: 'email' })
  const [seconds, countdown] = useState(0)
  const form = useRef()
  useEffect(() => {
    form.current.querySelector('input')?.focus()
  }, [step])
  useEffect(() => {
    if (!seconds) return
    const timer = setTimeout(() => countdown(seconds - 1), 1000)
    return () => clearTimeout(timer)
  }, [seconds])

  async function send(address) {
    const result = await call(deleteEmail ? 'senddelete' : 'sendcode', { email: address })
    if (result) {
      setEmail(address)
      change(result)
      countdown(60)
      form.current.reset()
      form.current.elements.code?.focus()
    }
  }

  async function submit(e) {
    e.preventDefault()
    if (busy) return
    const fields = Object.fromEntries(new FormData(e.currentTarget))
    if (step === 'email') return send(deleteEmail || fields.email.trim())
    const result = step === 'code'
      ? await call(deleteEmail ? 'delete' : 'verify', { email, code: fields.code })
      : await call('complete', {
          ...fields, email, ticket, zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        })
    if (result?.step) change(result)
    else if (result) done()
  }

  const label = {
    email: 'Send code',
    code: deleteEmail ? 'Delete account' : 'Verify code',
    name: 'Create account',
    link: 'Continue',
  }[step]
  return (
    <form ref={form} onSubmit={submit} className="email-form">
      {deleteEmail && (
        <p>Deleting your account permanently removes your profile, stack, reading history and all your duas.</p>
      )}
      {step === 'email' && (deleteEmail ? (
        <p>We’ll send a confirmation code to <strong>{email}</strong>.</p>
      ) : (
        <>
          <p>We’ll email you a six-digit code to sign in or create an account.</p>
          <label className="form-group">
            Email address
            <input className="form-control" type="email" name="email" autoComplete="email"
              defaultValue={email} maxLength={254} required />
          </label>
        </>
      ))}
      {step === 'code' && (
        <>
          <p role="status">Enter the code sent to <strong>{email}</strong>. It expires in 10 minutes.</p>
          <label className="form-group">
            Verification code
            <input className="form-control" name="code" autoComplete="one-time-code"
              inputMode="numeric" maxLength={6} pattern="[0-9]{6}" required />
          </label>
        </>
      )}
      {step === 'name' && (
        <>
          <p>Email verified. Choose the name people will see when you share a dua.</p>
          <label className="form-group">
            Display name
            <input className="form-control" name="name" autoComplete="nickname" maxLength={50} required />
          </label>
        </>
      )}
      {step === 'link' && (
        <>
          <p>Enter your current Reminder password once to keep your saved duas. Next time, you’ll only need an email code.</p>
          <label className="form-group">
            Current password
            <input className="form-control" name="password" type="password"
              autoComplete="current-password" maxLength={256} required />
          </label>
        </>
      )}
      {error && <p role="alert" className="form-error">{error}</p>}
      <button className="btn btn-block primary" disabled={busy}>{busy ? 'Please wait…' : label}</button>
      {step !== 'email' && (
        <div className="d-flex justify-content-between mt-3">
          {!deleteEmail && (
            <button type="button" className="link" disabled={busy} onClick={() => {
              clearError()
              change({ step: 'email' })
            }}>Change email</button>
          )}
          <button type="button" className="link" disabled={busy || seconds > 0} onClick={() => send(email)}>
            {seconds ? 'Resend in ' + seconds + 's' : 'Resend code'}
          </button>
        </div>
      )}
    </form>
  )
}
