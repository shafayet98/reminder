import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Compass,
  Layers,
  Plus,
  Search,
  Bookmark,
  X,
  BookOpen,
  Heart,
  Sun,
  ShieldCheck,
  Flower2,
  Sparkles,
  ArrowDownWideNarrow,
  Flame,
  Leaf,
  ArrowLeft,
  Check,
  Trash2,
  Lock,
  Globe,
  Camera,
  LogOut,
  LayoutGrid,
  ChevronDown,
} from 'lucide-react'
import { categories } from './categories'
import './vendor/bootstrap.min.css'
import './style.css'

const icons = {
  Guidance: BookOpen,
  Forgiveness: Heart,
  Ease: Sun,
  Protection: ShieldCheck,
  Gratitude: Flower2,
  Other: Sparkles,
}
function Logo() {
  return (
    <svg width="40" height="40" viewBox="-22 -22 44 44" fill="none" aria-hidden="true">
      {Array.from({ length: 8 }, (_, i) => (
        <path
          key={i}
          transform={'rotate(' + i * 45 + ')'}
          d="M0 -20 Q-13 -8 0 -3 Q13 -8 0 -20Z"
          stroke="currentColor"
          strokeWidth="1.7"
        />
      ))}
      <circle r="3" fill="#c18d41" />
    </svg>
  )
}
function Avatar({ photo, name }) {
  return photo ? (
    <img className="avatar" src={photo} alt="" />
  ) : (
    <span className="avatar">{name?.[0]?.toUpperCase()}</span>
  )
}
function Card({ d, save, remove, gesture }) {
  const Icon = icons[d.category]
  const label = d.saved ? 'Remove from stack' : 'Save to my stack'
  return (
    <article className="card prayer" {...gesture}>
      <div className="d-flex align-items-center">
        <span className={'symbol ' + d.category}>
          <Icon size={22} />
        </span>
        <div className="title">
          <h2>{d.title}</h2>
          {!d.author ? (
            <a
              href={'https://quran.com/' + d.source.replace(':', '/').replace('–', '-')}
              target="_blank"
              rel="noreferrer"
            >
              Qur’an {d.source}
            </a>
          ) : (
            <small>
              {!d.public && <Lock size={12} />} {d.source && d.source + ' · '}
              {d.mine ? 'You' : d.author}
            </small>
          )}
        </div>
        {remove && (
          <button className="icon" title="Delete dua" onClick={remove}>
            <Trash2 />
          </button>
        )}
        <button
          className={'icon bookmark ' + (d.saved ? 'saved' : '')}
          aria-label={label}
          title={label}
          onClick={() => save(d)}
        >
          <Bookmark fill={d.saved ? 'currentColor' : 'none'} />
        </button>
      </div>
      <div className="words">
        <p lang="ar" dir="rtl">
          {d.arabic}
        </p>
        <p>{d.meaning}</p>
      </div>
      <div className="benefit">
        <strong>
          <Leaf size={16} /> Benefit
        </strong>
        {d.benefit}
      </div>
    </article>
  )
}

function Discover({ duas, save }) {
  const [q, search] = useState('')
  const [filter, choose] = useState('All duas')
  const [sort, order] = useState('Newest')
  const normalize = (s) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
  const list = duas.filter(
    (d) =>
      d.public &&
      (filter === 'All duas' || d.category === filter) &&
      normalize(
        [d.title, d.category, d.source, d.arabic, d.meaning, d.benefit, d.author].join(' '),
      ).includes(normalize(q.trim())),
  )
  if (sort === 'A–Z') list.sort((a, b) => a.title.localeCompare(b.title))
  if (sort === 'Oldest') list.reverse()
  return (
    <>
      <section className="hero">
        <h1>Discover duas</h1>
        <p>Explore supplications and save them to your daily stack.</p>
        <div className="search d-flex align-items-center">
          <Search size={21} />
          <input
            aria-label="Search duas"
            type="search"
            placeholder="Search duas..."
            value={q}
            onChange={(e) => search(e.target.value)}
          />
        </div>
      </section>
      <div className="toolbar d-flex align-items-center">
        <div className="filters d-flex">
          {[
            'All duas',
            ...categories.filter((c) => c !== 'Other' || duas.some((d) => d.public && d.category === c)),
          ].map((c) => {
            const Icon = icons[c] || LayoutGrid
            return (
              <button
                key={c}
                className={'btn pill ' + (filter === c ? 'active' : '')}
                aria-pressed={filter === c}
                onClick={() => choose(c)}
              >
                <Icon size={16} />
                {c}
              </button>
            )
          })}
        </div>
        <div className="sort ml-auto">
          <ArrowDownWideNarrow size={18} />
          <span>{sort}</span>
          <ChevronDown size={15} />
          <select aria-label="Sort duas" value={sort} onChange={(e) => order(e.target.value)}>
            {['Newest', 'Oldest', 'A–Z'].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </div>
      </div>
      <div className="row feed">
        {list.map((d) => (
          <div key={d.id} className="col-md-6 col-lg-4">
            <Card d={d} save={save} />
          </div>
        ))}
      </div>
      {!list.length && (
        <div className="empty">
          <h2>No matching duas</h2>
          <button
            className="btn soft"
            onClick={() => {
              search('')
              choose('All duas')
            }}
          >
            Clear filters
          </button>
        </div>
      )}
    </>
  )
}

function Stack({ duas, user, save, read, discover, busy }) {
  const [replay, setReplay] = useState(null)
  const [dx, move] = useState(0)
  const start = useRef(null)
  const [leaving, leave] = useState(false)
  const saved = duas.filter((d) => d.saved)
  const todo = saved.filter((d) => (replay ? !replay.includes(d.id) : !d.done))
  const current = todo[0]
  function next() {
    if (!current || busy || leaving) return
    leave(true)
    setTimeout(async () => {
      if (replay && current.done) setReplay([...replay, current.id])
      else if ((await read(current.id)) && replay) setReplay([...replay, current.id])
      move(0)
      leave(false)
    }, 180)
  }
  const gesture = {
    onPointerDown(e) {
      if (e.target.closest('button,a') || leaving || e.button !== 0) return
      e.currentTarget.setPointerCapture(e.pointerId)
      start.current = e.clientX
    },
    onPointerMove(e) {
      if (start.current !== null) move(Math.min(0, e.clientX - start.current))
    },
    onPointerUp(e) {
      if (start.current !== null && e.clientX - start.current < -65) next()
      start.current = null
      move(0)
    },
    onPointerCancel() {
      start.current = null
      move(0)
    },
    style: {
      transform: leaving
        ? 'translateX(-110%) rotate(-8deg)'
        : 'translateX(' + dx + 'px) rotate(' + dx / 35 + 'deg)',
      transition: dx ? 'none' : 'all .18s',
      opacity: leaving ? 0 : 1,
    },
  }
  return (
    <section className="stack text-center">
      <div className="streak">
        <Flame size={19} />
        {user.streak} day streak
      </div>
      <h1>My stack</h1>
      {!saved.length ? (
        <div className="empty">
          <Layers size={38} />
          <h2>Your stack is empty</h2>
          <p>Bookmark a dua to start your daily practice.</p>
          <button className="btn primary" onClick={discover}>
            Discover duas
          </button>
        </div>
      ) : !current ? (
        <div className="empty">
          <Check size={42} />
          <h2>{user.completed ? 'Daily stack complete' : 'You’ve read every saved dua'}</h2>
          <p>
            {user.completed
              ? 'Your streak is up to date. Come back tomorrow to keep it going.'
              : 'Save another dua to finish today’s practice.'}
          </p>
          <button className="btn primary" onClick={() => setReplay([])}>
            Read again
          </button>{' '}
          <button className="btn soft" onClick={discover}>
            Discover more
          </button>
        </div>
      ) : (
        <>
          <p>
            {replay ? 'Reading again · ' : ''}
            {saved.length - todo.length + 1} of {saved.length} duas
          </p>
          <div className="deck">
            <Card key={current.id} d={current} save={save} gesture={gesture} />
          </div>
          <button className="btn primary" disabled={busy || leaving} onClick={next}>
            <ArrowLeft size={18} />
            {todo.length === 1 ? 'Finish stack' : 'Next dua'}
          </button>
          <small className="d-block mt-3">Swipe left or use the button to mark as read.</small>
        </>
      )}
    </section>
  )
}

function Dialog({ title, close, children }) {
  const ref = useRef()
  useEffect(() => {
    const el = ref.current
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="modal-content">
        <div className="d-flex justify-content-between mb-3">
          <h2>{title}</h2>
          <button className="icon" aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}

function Field({ name, label, area = false, required = true, ...props }) {
  const Tag = area ? 'textarea' : 'input'
  return (
    <label className="form-group">
      {label}
      <Tag className="form-control" name={name} required={required} {...props} />
    </label>
  )
}
function Profile({ user, edit, logout, remove, duas, save, deleteDua }) {
  return (
    <>
      <div className="account">
        <Avatar {...user} />
        <div className="flex-grow-1">
          <h1>{user.name}</h1>
          <small>
            {user.email} · {user.streak} day streak
          </small>
          <p>{user.bio}</p>
        </div>
        <button className="btn primary" onClick={edit}>
          Edit profile
        </button>
        <button className="btn soft" onClick={logout}>
          <LogOut size={17} /> Log out
        </button>
      </div>
      <h2 className="mb-4">My duas</h2>
      <div className="row feed">
        {duas
          .filter((d) => d.mine)
          .map((d) => (
            <div key={d.id} className="col-md-6 col-lg-4">
              <Card d={d} save={save} remove={() => deleteDua(d)} />
            </div>
          ))}
      </div>
      {!duas.some((d) => d.mine) && <p>Your private and public creations will appear here.</p>}
      <button className="btn btn-link text-danger mt-5 px-0" onClick={remove}>
        Delete account
      </button>
    </>
  )
}
function Photo({ user, onError }) {
  const [photo, set] = useState(user.photo)
  const [loading, load] = useState(false)
  async function change(e) {
    const file = e.target.files[0]
    if (!file) return
    const submit = e.target.form.querySelector('.btn-block')
    submit.disabled = true
    load(true)
    try {
      if (file.size > 10000000) throw Error()
      const img = await createImageBitmap(file)
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = 360
      const size = Math.min(img.width, img.height)
      canvas
        .getContext('2d')
        .drawImage(img, (img.width - size) / 2, (img.height - size) / 2, size, size, 0, 0, 360, 360)
      img.close()
      set(canvas.toDataURL('image/jpeg', 0.82))
      onError('')
    } catch {
      onError('Choose a valid photo under 10 MB.')
    } finally {
      load(false)
      submit.disabled = false
    }
  }
  return (
    <div className="d-flex align-items-center mb-3">
      <Avatar name={user.name} photo={photo} />
      <input type="hidden" name="photo" value={photo} />
      <label className="btn soft ml-2 mb-0">
        <Camera size={16} /> {loading ? 'Processing…' : 'Upload photo'}
        <input className="sr-only" type="file" accept="image/*" onChange={change} />
      </label>
      {photo && (
        <button type="button" className="btn" onClick={() => set('')}>
          Remove
        </button>
      )}
    </div>
  )
}

const titles = {
  login: 'Log in',
  register: 'Create account',
  create: 'Create dua',
  profile: 'Edit profile',
  delete: 'Delete account',
  remove: 'Delete dua',
}
function App() {
  const [data, set] = useState(null)
  const [page, show] = useState('Discover')
  const [modal, open] = useState('')
  const [pending, plan] = useState(null)
  const [error, warn] = useState('')
  const [busy, wait] = useState(false)
  const [notice, say] = useState('')
  const timer = useRef()
  const { user, duas } = data || {}
  function toast(message) {
    say(message)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => say(''), 2400)
  }
  function navigate(p) {
    show(p)
    window.scrollTo(0, 0)
  }
  function dialog(m = '', action = null) {
    warn('')
    plan(action)
    open(m)
  }
  async function call(path, body = {}) {
    wait(true)
    warn('')
    try {
      const r = await fetch('/api/' + path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const result = await r.json()
      if (!r.ok) {
        if (r.status === 401 && path !== 'login') {
          navigate('Discover')
          dialog('login')
          set(null)
        }
        throw Error(result.error)
      }
      set(result)
      return result
    } catch (e) {
      warn(e.message || 'Please try again.')
    } finally {
      wait(false)
    }
  }
  useEffect(() => {
    call('state')
  }, [])
  useEffect(() => {
    function refresh() {
      if (!busy && !modal && document.visibilityState === 'visible') {
        call('state').then((r) => {
          if (r && !r.user) show('Discover')
        })
      }
    }
    document.addEventListener('visibilitychange', refresh)
    const id = setInterval(() => {
      if (user && page === 'My stack') refresh()
    }, 60000)
    return () => {
      document.removeEventListener('visibilitychange', refresh)
      clearInterval(id)
    }
  }, [busy, modal, page, user])
  function go(p) {
    if (p === 'Discover' || user) {
      navigate(p)
      if (!busy)
        call('state').then((r) => {
          if (r && !r.user) show('Discover')
        })
    } else dialog('login', { page: p })
  }
  async function save(d) {
    if (!user) return dialog('login', { save: d.id })
    if (!busy && (await call('save', { id: d.id, saved: !d.saved })))
      toast(d.saved ? 'Removed from your stack' : 'Saved to your stack')
  }
  async function submit(e) {
    e.preventDefault()
    if (busy) return
    const fields = Object.fromEntries(new FormData(e.currentTarget))
    if (modal === 'register') fields.zone = Intl.DateTimeFormat().resolvedOptions().timeZone
    if (modal === 'create') fields.public = fields.visibility === 'public'
    if (modal === 'remove') fields.id = pending.id
    if (!(await call(modal, fields))) return
    dialog()
    if (modal === 'delete') {
      navigate('Discover')
      toast('Account deleted')
    }
    if (modal === 'create') {
      navigate('My stack')
      toast(fields.public ? 'Published and saved' : 'Saved privately')
    }
    if (modal === 'login' || modal === 'register') {
      if (pending?.save && (await call('save', { id: pending.save, saved: true })))
        toast('Saved to your stack')
      if (pending?.page) navigate(pending.page)
      if (pending?.create) dialog('create')
    }
  }
  const auth = modal === 'login' || modal === 'register'
  return (
    <>
      <header>
        <div className="container bar">
          <button className="brand" onClick={() => go('Discover')}>
            <Logo />
            reminder
          </button>
          <nav>
            {[
              ['Discover', Compass],
              ['My stack', Layers],
            ].map(([p, Icon]) => (
              <button key={p} className={page === p ? 'selected' : ''} onClick={() => go(p)}>
                <Icon size={19} />
                {p}
              </button>
            ))}
          </nav>
          <div className="actions">
            <button
              className="btn primary"
              onClick={() => (user ? dialog('create') : dialog('login', { create: true }))}
            >
              <Plus size={18} />
              Create dua
            </button>
            {user ? (
              <button className="profile" aria-label="My profile" onClick={() => go('Profile')}>
                <Avatar {...user} />
              </button>
            ) : (
              <button className="btn login" onClick={() => dialog('login')}>
                Log in
              </button>
            )}
          </div>
        </div>
      </header>
      <main className="container">
        {error && !modal && (
          <div className="alert alert-danger">
            {error}{' '}
            <button className="btn" onClick={() => call('state')}>
              Refresh
            </button>
          </div>
        )}
        {!data && !error && <p role="status">Loading…</p>}
        {data && page === 'Discover' && <Discover {...{ duas, save }} />}
        {user && page === 'My stack' && (
          <Stack
            key={data.today}
            {...{ user, duas, save, busy }}
            read={(id) => call('read', { id })}
            discover={() => go('Discover')}
          />
        )}
        {user && page === 'Profile' && (
          <Profile
            {...{ user, duas, save }}
            edit={() => dialog('profile')}
            logout={async () => {
              if (await call('logout')) navigate('Discover')
            }}
            remove={() => dialog('delete')}
            deleteDua={(d) => dialog('remove', d)}
          />
        )}
      </main>
      {notice && (
        <div role="status" className="notice">
          <Check size={17} />
          {notice}
        </div>
      )}
      {modal && (
        <Dialog
          title={titles[modal]}
          close={() => {
            if (!busy) {
              dialog()
              if (!data) call('state')
            }
          }}
        >
          <form onSubmit={submit} key={modal}>
            {modal === 'profile' && <Photo user={user} onError={warn} />}
            {auth && pending && (
              <p>
                {pending.save
                  ? 'Save this dua and start your daily stack.'
                  : pending.create
                    ? 'Sign in to create a private or public dua.'
                    : 'Sign in to access your daily stack.'}
              </p>
            )}
            {(modal === 'register' || modal === 'profile') && (
              <Field name="name" label="Display name" maxLength={50} defaultValue={user?.name} />
            )}
            {modal === 'profile' && (
              <Field
                area
                name="bio"
                label="Bio"
                required={false}
                maxLength={300}
                defaultValue={user.bio}
              />
            )}
            {auth && <Field name="email" label="Email address" type="email" autoComplete="email" />}
            {modal === 'delete' && (
              <p>
                This permanently deletes your account, saved stack, streak and all duas you’ve published.
                Enter your password to confirm.
              </p>
            )}
            {modal === 'remove' && (
              <p>
                Delete “{pending.title}” from your profile and everyone’s stack? This cannot be undone.
              </p>
            )}
            {(auth || modal === 'delete') && (
              <Field
                name="password"
                label="Password"
                type="password"
                minLength={8}
                maxLength={256}
                autoComplete={modal === 'register' ? 'new-password' : 'current-password'}
                placeholder={modal === 'register' ? 'At least 8 characters' : ''}
              />
            )}
            {modal === 'create' && (
              <>
                <Field name="title" label="Title" maxLength={70} />
                <label className="form-group">
                  Category
                  <select name="category" className="form-control">
                    {categories.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </label>
                <Field area name="arabic" label="Arabic dua" dir="rtl" lang="ar" maxLength={2500} />
                <Field area name="meaning" label="English meaning" maxLength={2500} />
                <Field area name="benefit" label="Benefit" maxLength={800} />
                <Field name="source" label="Source (optional)" required={false} maxLength={100} />
                <div className="d-flex mb-3">
                  <label className="mr-4">
                    <input type="radio" name="visibility" value="private" defaultChecked />{' '}
                    <Lock size={16} /> Private
                  </label>
                  <label>
                    <input type="radio" name="visibility" value="public" /> <Globe size={16} /> Public
                  </label>
                </div>
                <p>
                  Both options save to your stack. Public duas appear in Discover with your display name.
                </p>
              </>
            )}
            {error && (
              <p role="alert" className="text-danger">
                {error}
              </p>
            )}
            <button
              className={
                'btn btn-block ' + (['delete', 'remove'].includes(modal) ? 'btn-danger' : 'primary')
              }
              disabled={busy}
            >
              {modal === 'profile' ? 'Save changes' : titles[modal]}
            </button>
            {auth && (
              <div className="text-center mt-3">
                {modal === 'login' ? 'New to Reminder?' : 'Already registered?'}{' '}
                <button
                  type="button"
                  className="link"
                  onClick={() => {
                    warn('')
                    open(modal === 'login' ? 'register' : 'login')
                  }}
                >
                  {modal === 'login' ? 'Create account' : 'Log in'}
                </button>
              </div>
            )}
          </form>
        </Dialog>
      )}
    </>
  )
}
createRoot(document.getElementById('root')).render(<App />)
