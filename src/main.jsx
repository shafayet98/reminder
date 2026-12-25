import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Library,
  Layers,
  Plus,
  Bookmark,
  X,
  BookOpen,
  Heart,
  Sun,
  Moon,
  ShieldCheck,
  Flower2,
  Sparkles,
  ArrowDownWideNarrow,
  Flame,
  Leaf,
  ArrowLeft,
  ArrowRight,
  MoonStar,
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
      <circle r="3" fill="var(--logo-dot)" />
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

function Categories({ duas, select }) {
  const totals = new Map()
  for (const dua of duas) {
    if (dua.public) totals.set(dua.category, (totals.get(dua.category) || 0) + 1)
  }
  return (
    <section className="categories">
      <h1>Categories</h1>
      <div className="row">
        {categories.map((name) => {
          const Icon = icons[name]
          const count = totals.get(name) || 0
          return (
            <div className="col-md-6 col-lg-4" key={name}>
              <button className="category-card" onClick={() => select(name)}>
                <span className={'symbol ' + name}>
                  <Icon size={25} />
                </span>
                <ArrowRight className="category-arrow" size={22} />
                <span className="category-name">{name}</span>
                <span className="category-count">
                  {count} {count === 1 ? 'dua' : 'duas'}
                </span>
                <span className="category-pattern">
                  <Logo />
                </span>
              </button>
            </div>
          )
        })}
      </div>
    </section>
  )
}

function PublicFeed({ duas, save, category, go }) {
  const [filter, choose] = useState('All duas')
  const [sort, order] = useState('Newest')
  const topic = category || filter
  const list = duas.filter((d) => d.public && (topic === 'All duas' || d.category === topic))
  if (sort === 'A–Z') list.sort((a, b) => a.title.localeCompare(b.title))
  if (sort === 'Oldest') list.reverse()
  return (
    <>
      {category ? (
        <button className="back-categories" onClick={() => go('Categories')}>
          <ArrowLeft size={17} /> All categories
        </button>
      ) : (
        <h1 className="sr-only">Discover</h1>
      )}
      <div className="toolbar d-flex align-items-center">
        {category ? (
          <h1>{category}</h1>
        ) : (
          <div className="filters d-flex">
            {[
              'All duas',
              ...categories.filter(
                (c) => c !== 'Other' || duas.some((d) => d.public && d.category === c),
              ),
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
        )}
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
          <h2>No duas in this category yet</h2>
          <button className="btn soft" onClick={() => (category ? go('Discover') : choose('All duas'))}>
            Show all duas
          </button>
        </div>
      )}
    </>
  )
}

function Stack({ duas, user, save, read, openFeed, busy }) {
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
          <button className="btn primary" onClick={openFeed}>
            Browse duas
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
          <button className="btn soft" onClick={openFeed}>
            Browse duas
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
function ThemeToggle() {
  const [dark, setDark] = useState(() => document.documentElement.dataset.theme === 'dark')
  const label = dark ? 'Switch to light mode' : 'Switch to dark mode'

  function toggle() {
    const theme = dark ? 'light' : 'dark'
    document.documentElement.dataset.theme = theme
    setDark(!dark)
    try {
      localStorage.setItem('reminder.theme', theme)
    } catch {
      // The current page still works when browser storage is disabled.
    }
  }

  return (
    <button className="icon theme-toggle" aria-label={label} title={label} onClick={toggle}>
      {dark ? <Sun /> : <Moon />}
    </button>
  )
}

function Welcome({ register }) {
  return (
    <div className="welcome">
      <section className="intro">
        <div className="intro-copy">
          <h1>
            A daily moment
            <br />
            for <em>dhikr.</em>
          </h1>
          <p>
            Reminder helps you make time to remember Allah. Collect the duas that matter to you and read
            them one card at a time.
          </p>
          <button className="btn primary" onClick={register}>
            Create account <ArrowRight size={19} />
          </button>
        </div>
        <div className="sample-stack" aria-hidden="true">
          <div className="sample-card">
            <MoonStar size={38} strokeWidth={1.4} />
            <div lang="ar" dir="rtl">
              سُبْحَانَ اللَّهِ
            </div>
            <span>Glory be to Allah.</span>
            <div className="ornament">
              <Logo />
            </div>
          </div>
        </div>
      </section>
      <section className="row steps" aria-label="How Reminder works">
        {[
          [
            BookOpen,
            'Read with meaning',
            'Explore duas by topic, with Arabic text, English meanings and a reflection on each benefit.',
          ],
          [
            Layers,
            'Build your stack',
            'Save duas from the community or write your own. Keep them private or share them with other members.',
          ],
          [
            Flame,
            'Keep a daily streak',
            'Swipe left after reading each dua. Finish your stack to add a day to your streak.',
          ],
        ].map(([Icon, title, text]) => (
          <div className="col-md-4" key={title}>
            <Icon size={26} />
            <h2>{title}</h2>
            <p>{text}</p>
          </div>
        ))}
      </section>
    </div>
  )
}

function App() {
  const [data, set] = useState(null)
  const [page, show] = useState('Categories')
  const category = categories.includes(page) ? page : null
  const activeTab = category ? 'Categories' : page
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
          navigate('Categories')
          dialog('login')
          set({ user: null, duas: [] })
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
          if (r && !r.user) show('Categories')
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
    navigate(p)
    if (user && !busy) call('state')
  }
  async function save(d) {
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
      navigate('Categories')
      toast('Account deleted')
    }
    if (modal === 'create') {
      navigate('My stack')
      toast(fields.public ? 'Published and saved' : 'Saved privately')
    }
    if (auth) navigate('Categories')
  }
  const auth = modal === 'login' || modal === 'register'
  return (
    <>
      <header>
        <div className={user ? 'container bar' : 'container bar guest-bar'}>
          <button className="brand" onClick={() => go('Categories')}>
            <Logo />
            reminder
          </button>
          {user && (
            <nav>
              {[
                ['Categories', LayoutGrid],
                ['Discover', Library],
                ['My stack', Layers],
              ].map(([p, Icon]) => (
                <button
                  key={p}
                  aria-current={activeTab === p ? 'page' : undefined}
                  className={activeTab === p ? 'selected' : ''}
                  onClick={() => go(p)}
                >
                  <Icon size={19} />
                  {p}
                </button>
              ))}
            </nav>
          )}
          <div className="actions">
            <ThemeToggle />
            {user ? (
              <>
                <button
                  className="btn primary create"
                  aria-label="Create dua"
                  onClick={() => dialog('create')}
                >
                  <Plus size={18} />
                  <span>Create dua</span>
                </button>
                <button className="profile" aria-label="My profile" onClick={() => go('Profile')}>
                  <Avatar {...user} />
                </button>
              </>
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
        {data && !user && <Welcome register={() => dialog('register')} />}
        {user && page === 'Categories' && <Categories duas={duas} select={go} />}
        {user && (page === 'Discover' || category) && (
          <PublicFeed key={page} {...{ duas, save, category, go }} />
        )}
        {user && page === 'My stack' && (
          <Stack
            key={data.today}
            {...{ user, duas, save, busy }}
            read={(id) => call('read', { id })}
            openFeed={() => go('Discover')}
          />
        )}
        {user && page === 'Profile' && (
          <Profile
            {...{ user, duas, save }}
            edit={() => dialog('profile')}
            logout={async () => {
              if (await call('logout')) navigate('Categories')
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
                  Both options save to your stack. Other members can see public duas and your display
                  name.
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
