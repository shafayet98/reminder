import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  RotateCw,
  Layers,
  Plus,
  Bookmark,
  X,
  BookOpen,
  ArrowDownWideNarrow,
  Flame,
  ArrowLeft,
  Check,
  Trash2,
  Lock,
  Globe,
  Camera,
  LogOut,
  LayoutGrid,
  ChartNoAxesColumn,
  ChevronDown,
} from 'lucide-react'
import { EmailForm } from './EmailForm'
import { HowToUse, Welcome } from './Welcome'
import { categories } from './categories'
import './vendor/bootstrap.min.css'
import './style.css'
import { Insights } from './Insights'

function Avatar({ photo, name }) {
  return photo ? (
    <img className="avatar" src={photo} alt="" />
  ) : (
    <span className="avatar">{name?.[0]?.toUpperCase()}</span>
  )
}
function quranReference(d) {
  return !d.author && /^(?:Qur’an )?(\d+:\d+(?:–\d+)?)(?=$| · )/.exec(d.source)
}

function DuaHeader({ d, save, Heading = 'h2' }) {
  const label = d.saved ? 'Remove from stack' : 'Save to my stack'
  const verse = quranReference(d)
  return (
    <div className="d-flex align-items-start">
      <div className="title">
        <Heading>{d.title}</Heading>
        {verse ? (
          <small>
            <a
              href={'https://quran.com/' + verse[1].replace(':', '/').replace('–', '-')}
              target="_blank"
              rel="noreferrer"
            >
              Qur’an {verse[1]}
            </a>
            {d.source.slice(verse[0].length)}
          </small>
        ) : (
          <small>
            {!d.public && <Lock size={12} />} {d.source}
            {d.source && d.author && ' · '}
            {d.mine ? 'You' : d.author}
          </small>
        )}
      </div>
      <button
        className={'icon bookmark ' + (d.saved ? 'saved' : '')}
        aria-label={label}
        title={label}
        onClick={() => save(d)}
      >
        <Bookmark fill={d.saved ? 'currentColor' : 'none'} />
      </button>
    </div>
  )
}

const reflections = {
  Guidance:
    'Some choices are hard even when you’ve given them plenty of thought. Ask Allah to help you see what is right and give you the courage to follow it. You can return to these duas as you weigh a decision, seek advice, or take your first step in a new direction.',
  Forgiveness:
    'No matter how far you have strayed or how heavy your sins may feel, never lose hope in Allah’s mercy. His forgiveness is greater than your mistakes, and the door of repentance remains open. Return to Him with a sincere heart, for Allah loves those who repent. Your past does not have to define your future.',
  Ease: 'Before a difficult conversation, an exam, or a long day of caring for someone, take a moment to ask Allah for ease. Name what feels heavy and ask for the strength to do what you can today. You can leave tomorrow’s worries for tomorrow.',
  Protection:
    'When you’re worried about someone you love, it can be hard to settle your thoughts. Bring that person to mind as you ask Allah to keep them safe. You can also seek His protection for yourself, from the dangers you see and the ones you may never notice.',
  Gratitude:
    'Think of a kindness you received today. Perhaps someone made time for you, shared a meal, or called just when you needed to hear a familiar voice. Thank Allah for that moment and ask Him to help you pass the same kindness on to someone else.',
  Other:
    'Sometimes what you want to ask Allah for is very personal. You might be thinking of a friend far away, a hope you’ve kept quiet, or a change at home. Let these duas be a starting point, then speak to Allah in your own words.',
}

function Discover({ duas, select }) {
  return (
    <section className="categories">
      <h1 className="sr-only">Discover</h1>
      <div className="row">
        {categories.map((name) => {
          const entries = duas.filter((d) => d.public && d.category === name)
          const preview = entries.find((d) => d.arabic.length <= 120 && quranReference(d)) || entries[0]
          const count = entries.length
          const noun = count === 1 ? 'dua' : 'duas'
          const topic = name === 'Other' ? `other ${noun}` : `${noun} about ${name.toLowerCase()}`
          return (
            <div className="col-sm-6" key={name}>
              <button
                className="category-card"
                data-category={name}
                aria-label={name}
                onClick={() => select(name)}
              >
                <span className="category-preview">
                  <span lang="ar" dir="rtl">
                    {preview?.arabic ?? 'اللَّهُمَّ اجْعَلْ يَوْمِي هَذَا يَوْمَ خَيْرٍ'}
                  </span>
                  <span className="category-meaning">
                    {preview?.meaning ?? 'O Allah, make this a day of goodness for me.'}
                  </span>
                  <span className="category-source">
                    {preview?.source || preview?.author || 'Example dua'}
                  </span>
                </span>
                <span className="category-details">
                  <strong className="category-name">{name}</strong>
                  <span className="category-reflection">{reflections[name]}</span>
                  <span className="category-count">
                    {count === 0
                      ? 'No public duas yet'
                      : `Discover ${count > 1 ? 'all ' : ''}${count} ${topic}`}
                  </span>
                </span>
              </button>
            </div>
          )
        })}
      </div>
    </section>
  )
}

function ReadingSection({ label, children, arabic = false }) {
  return (
    <p
      className={arabic ? 'reading-section reading-arabic' : 'reading-section'}
      role="region"
      aria-label={label}
      tabIndex={0}
      lang={arabic ? 'ar' : undefined}
      dir={arabic ? 'rtl' : undefined}
    >
      {children}
    </p>
  )
}

function DuaReading({ d, save, onDetails, onEdit }) {
  const details = !onDetails && !onEdit
  const action = onEdit ? 'Edit' : 'Find More Details'
  return (
    <article className={details ? 'dua-reading dua-detail' : 'dua-reading dua-preview'}>
      <DuaHeader d={d} save={save} Heading={details ? 'h1' : 'h2'} />
      <ReadingSection label="Arabic dua" arabic>
        {d.arabic}
      </ReadingSection>
      <div className="reading-text">
        {details && <h2>Transliteration</h2>}
        <ReadingSection label="Transliteration">
          {d.transliteration || 'Transliteration not provided.'}
        </ReadingSection>
        {details && (
          <>
            <h2>Meaning</h2>
            <ReadingSection label="Meaning">{d.meaning}</ReadingSection>
            <h2>Benefits</h2>
            <ReadingSection label="Benefits">{d.benefit}</ReadingSection>
          </>
        )}
      </div>
      {!details && (
        <button
          id={'dua-' + d.id}
          className="reading-link"
          onClick={onEdit || onDetails}
          aria-label={`${action} for ${d.title}`}
        >
          {action}
        </button>
      )}
    </article>
  )
}

function CategoryDuas({ duas, save, category, go }) {
  const [sort, order] = useState('Newest')
  const [selection, select] = useState(null)
  const list = duas.filter((d) => d.public && d.category === category)
  const current = selection && list.find((d) => d.id === selection.id)
  function back() {
    select(null)
    requestAnimationFrame(() => {
      window.scrollTo(0, selection.scroll)
      document.getElementById('dua-' + selection.id)?.focus({ preventScroll: true })
    })
  }
  if (current) {
    return (
      <section className="reading-page">
        <button className="back-categories" onClick={back} autoFocus>
          <ArrowLeft size={17} /> Back to {category}
        </button>
        <DuaReading d={current} save={save} />
      </section>
    )
  }
  if (sort === 'A–Z') list.sort((a, b) => a.title.localeCompare(b.title))
  if (sort === 'Oldest') list.reverse()
  return (
    <>
      <button className="back-categories" onClick={() => go('Discover')}>
        <ArrowLeft size={17} /> Back to Discover
      </button>
      <div className="toolbar d-flex align-items-center">
        <h1>{category}</h1>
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
      <div className="row feed category-feed">
        {list.map((d) => (
          <div key={d.id} className="col-md-6">
            <DuaReading
              d={d}
              save={save}
              onDetails={() => {
                select({ id: d.id, scroll: window.scrollY })
                window.scrollTo(0, 0)
              }}
            />
          </div>
        ))}
      </div>
      {!list.length && (
        <div className="empty">
          <h2>No duas in this category yet</h2>
          <button className="btn" onClick={() => go('Discover')}>
            Choose another category
          </button>
        </div>
      )}
    </>
  )
}

function StackCard({ d, gesture }) {
  const [flipped, flip] = useState(false)
  return (
    <article className="stack-card" aria-label={d.title} {...gesture}>
      <div className="stack-turn">
        <div className="stack-face" inert={flipped}>
          <ReadingSection label="Arabic dua" arabic>
            {d.arabic}
          </ReadingSection>
          <ReadingSection label="Transliteration">
            {d.transliteration || 'Transliteration not provided.'}
          </ReadingSection>
        </div>
        <div className="stack-face stack-back" inert={!flipped}>
          <div>
            <h2>Meaning</h2>
            <ReadingSection label="Meaning">{d.meaning}</ReadingSection>
          </div>
          <div>
            <h2>Benefits</h2>
            <ReadingSection label="Benefits">{d.benefit}</ReadingSection>
          </div>
        </div>
      </div>
      <button
        className="btn flip-button"
        aria-label="Flip"
        aria-pressed={flipped}
        onClick={() => flip(!flipped)}
      >
        <RotateCw size={20} aria-hidden="true" />
      </button>
    </article>
  )
}

function Stack({ duas, user, read, openDiscover, busy }) {
  const [replay, setReplay] = useState(null)
  const [dx, move] = useState(0)
  const start = useRef(null)
  const [leaving, leave] = useState(false)
  const saved = duas.filter((d) => d.saved)
  const todo = saved.filter((d) => (replay ? !replay.done.includes(d.id) : !d.done))
  const current = todo[0]
  function next() {
    if (!current || busy || leaving) return
    leave(true)
    setTimeout(async () => {
      if ((await read(current.id, replay?.id)) && replay)
        setReplay({ ...replay, done: [...replay.done, current.id] })
      move(0)
      leave(false)
    }, 180)
  }
  const gesture = {
    onPointerDown(e) {
      if (e.target.closest('button,a') || leaving || e.button !== 0) return
      if (start.current) return
      start.current = { x: e.clientX, y: e.clientY, id: e.pointerId }
      e.currentTarget.setPointerCapture(e.pointerId)
    },
    onPointerMove(e) {
      const origin = start.current
      if (!origin || origin.id !== e.pointerId) return
      const x = e.clientX - origin.x
      const y = e.clientY - origin.y
      if (!origin.horizontal) {
        if (Math.max(Math.abs(x), Math.abs(y)) < 8) return
        if (Math.abs(y) >= Math.abs(x)) {
          start.current = null
          return
        }
        origin.horizontal = true
      }
      move(Math.min(0, x))
    },
    onPointerUp(e) {
      const origin = start.current
      if (!origin || origin.id !== e.pointerId) return
      const distance = origin.x - e.clientX
      if (distance > 65 && distance > Math.abs(e.clientY - origin.y)) next()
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
          <button className="btn primary" onClick={openDiscover}>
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
          <button
            className="btn primary"
            onClick={() => setReplay({ id: crypto.randomUUID(), done: [] })}
          >
            Read again
          </button>{' '}
          <button className="btn" onClick={openDiscover}>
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
            <StackCard key={current.id} d={current} gesture={gesture} />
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

function DuaTextArea({ label, name, required = true, ...props }) {
  const initial = props.dir === 'rtl' ? 152 : 110
  const [height, setHeight] = useState(initial)
  const drag = useRef(null)
  const resize = (value) => setHeight(Math.max(initial - 32, value))
  return (
    <div className="form-group dua-textarea">
      <label className="mb-0" htmlFor={name}>
        {label}
      </label>
      <textarea
        id={name}
        className="form-control"
        name={name}
        required={required}
        style={{ height }}
        {...props}
      />
      <button
        type="button"
        className="resize-grip"
        aria-label={`Resize ${label}`}
        aria-controls={name}
        title="Drag to resize or click to expand and restore"
        onPointerDown={(e) => {
          if (e.button !== 0) return
          e.currentTarget.setPointerCapture(e.pointerId)
          drag.current = { id: e.pointerId, y: e.clientY, height, moved: false }
        }}
        onPointerMove={(e) => {
          const start = drag.current
          if (!start || start.id !== e.pointerId) return
          const delta = e.clientY - start.y
          if (!start.moved && Math.abs(delta) < 3) return
          start.moved = true
          resize(start.height + delta)
        }}
        onPointerCancel={() => {
          drag.current = null
        }}
        onPointerUp={() => {
          if (drag.current) drag.current.id = null
        }}
        onClick={(e) => {
          if (!drag.current?.moved || e.detail === 0) setHeight(height > initial ? initial : initial * 2)
          drag.current = null
        }}
        onKeyDown={(e) => {
          if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
          e.preventDefault()
          resize(height + (e.key === 'ArrowDown' ? 32 : -32))
        }}
      >
        <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
          <path d="M2 18 18 2M11 18 18 11" stroke="currentColor" strokeWidth="2" />
        </svg>
      </button>
    </div>
  )
}

function Profile({ user, edit, logout, duas, save, editDua, insights }) {
  return (
    <section className="profile-page">
      <div className="account">
        <Avatar {...user} />
        <div className="flex-grow-1">
          <h1>{user.name}</h1>
          <small>
            {user.email} · {user.streak} day streak
          </small>
          <p>{user.bio}</p>
        </div>
        <div className="account-actions">
          <button className="btn" onClick={insights}>
            <ChartNoAxesColumn size={18} /> Insights
          </button>
          <button className="btn primary" onClick={edit}>
            Edit profile
          </button>
          <button className="btn" onClick={logout}>
            <LogOut size={17} /> Log out
          </button>
        </div>
      </div>
      <h2 className="mb-4">My duas</h2>
      <div className="row feed">
        {duas
          .filter((d) => d.mine)
          .map((d) => (
            <div key={d.id} className="col-md-6">
              <DuaReading d={d} save={save} onEdit={() => editDua(d)} />
            </div>
          ))}
      </div>
      {!duas.some((d) => d.mine) && <p>Your private and public creations will appear here.</p>}
    </section>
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
      <label className="btn ml-2 mb-0">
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
  edit: 'Edit dua',
  profile: 'Edit profile',
  delete: 'Delete account',
  remove: 'Delete dua',
}
function App() {
  const [data, set] = useState(null)
  const [page, show] = useState(window.location.pathname === '/how-to-use' ? 'How to use' : 'Discover')
  const category = categories.includes(page) ? page : null
  const activeTab = category ? 'Discover' : page
  const [modal, open] = useState('')
  const [pending, plan] = useState(null)
  const [error, warn] = useState('')
  const [busy, wait] = useState(false)
  const [notice, say] = useState('')
  const timer = useRef()
  const { user, duas } = data || {}
  const howTo = page === 'How to use'
  const stateAction = page === 'Insights' ? 'insights' : 'state'
  const landing = !howTo && (!user || page === 'Welcome')
  const startLabel = user ? 'Browse duas' : data?.emailAuth ? 'Continue with email' : 'Create account'
  const start = user ? () => go('Discover') : () => dialog('register')
  const signedInGuide = user ? ' signed-in-guide' : ''
  function toast(message) {
    say(message)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => say(''), 2400)
  }
  function navigate(p) {
    if (howTo || window.location.hash)
      window.history.replaceState(null, '', '/' + window.location.search)
    show(p)
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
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
          set({ user: null, duas: [], emailAuth: data?.emailAuth })
        }
        throw Error(result.error)
      }
      if (!result.step) set(result)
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
        call(stateAction).then((r) => {
          if (r && !r.user && !howTo) show('Discover')
        })
      }
    }
    document.addEventListener('visibilitychange', refresh)
    const id = setInterval(() => {
      if (user && (page === 'My stack' || page === 'Insights')) refresh()
    }, 60000)
    return () => {
      document.removeEventListener('visibilitychange', refresh)
      clearInterval(id)
    }
  }, [busy, modal, page, user])
  useEffect(() => {
    if (user && page === 'Insights' && !data.insights && !busy && !error) call('insights')
  }, [page, data, busy, error])
  function go(p) {
    navigate(p)
    if (user && !busy && p !== 'Insights') call('state')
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
    if (modal === 'create' || modal === 'edit') fields.public = fields.visibility === 'public'
    if (modal === 'remove' || modal === 'edit') fields.id = pending.id
    if (!(await call(modal, fields))) return
    finishDialog(fields)
  }
  function finishDialog(fields) {
    dialog()
    if (modal === 'delete') {
      navigate('Discover')
      toast('Account deleted')
    }
    if (modal === 'edit') toast('Dua updated')
    if (modal === 'create') {
      navigate('My stack')
      toast(fields.public ? 'Published and saved' : 'Saved privately')
    }
    if (auth) navigate('Discover')
  }
  const auth = modal === 'login' || modal === 'register'
  const emailFlow = data?.emailAuth && (auth || modal === 'delete')
  const deleteModal = modal === 'profile' ? 'delete' : modal === 'edit' ? 'remove' : null
  return (
    <>
      <header className={landing ? 'welcome-header' + signedInGuide : undefined}>
        <div className={landing ? 'container bar guide-bar' : 'container bar'}>
          <button className="brand" onClick={() => navigate('Welcome')}>
            <img src="/assets/reminder-header.svg" alt="Reminder" width="2159" height="526" />
          </button>
          {user && (
            <nav>
              {[
                ['Discover', LayoutGrid],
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
              <a
                href="/how-to-use"
                aria-current={howTo ? 'page' : undefined}
                className={howTo ? 'selected' : ''}
              >
                <BookOpen size={19} aria-hidden="true" />
                How to use
              </a>
            </nav>
          )}
          {data && !user && landing && (
            <div className="guide-links" role="navigation" aria-label="About Reminder">
              <a href="#reading">
                <BookOpen size={16} />
                Reading
              </a>
              <a href="#collecting">
                <Layers size={16} />
                Your stack
              </a>
              <a href="#practice">
                <Flame size={16} />
                Daily practice
              </a>
            </div>
          )}
          <div className="actions">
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
      <main className={landing ? 'container guide-main' + signedInGuide : 'container'}>
        {error && !modal && (
          <div className="alert alert-danger">
            {error}{' '}
            <button className="btn" onClick={() => call(stateAction)}>
              Refresh
            </button>
          </div>
        )}
        {!data && !error && <p role="status">Loading…</p>}
        {data && landing && <Welcome actionLabel={startLabel} onAction={start} />}
        {howTo && (
          <HowToUse
            onBack={() => navigate('Welcome')}
            actionLabel={startLabel}
            onAction={start}
          />
        )}
        {user && page === 'Discover' && <Discover duas={duas} select={go} />}
        {user && category && <CategoryDuas key={page} {...{ duas, save, category, go }} />}
        {user && page === 'My stack' && (
          <Stack
            key={data.today}
            {...{ user, duas, busy }}
            read={(id, replay) => call('read', { id, replay })}
            openDiscover={() => go('Discover')}
          />
        )}
        {user && page === 'Insights' && (
          <Insights {...data} busy={busy} go={go} />
        )}
        {user && page === 'Profile' && (
          <Profile
            {...{ user, duas, save }}
            insights={() => go('Insights')}
            edit={() => dialog('profile')}
            logout={async () => {
              if (await call('logout')) navigate('Discover')
            }}
            editDua={(d) => dialog('edit', d)}
          />
        )}
      </main>
      {notice && (
        <div role="status" className="notice">
          <Check size={17} />
          {notice}
        </div>
      )}
      {emailFlow && (
        <Dialog title={auth ? 'Continue with email' : titles.delete} close={() => !busy && dialog()}>
          <EmailForm
            key={modal}
            {...{ call, busy, error }}
            clearError={() => warn('')}
            deleteEmail={modal === 'delete' ? user.email : null}
            done={finishDialog}
          />
        </Dialog>
      )}
      {modal && !emailFlow && (
        <Dialog
          title={titles[modal]}
          close={() => {
            if (!busy) {
              dialog()
              if (!data) call('state')
            }
          }}
        >
          <form
            onSubmit={submit}
            key={modal}
            className={modal === 'create' || modal === 'edit' ? 'dua-form' : undefined}
          >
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
                This permanently deletes your account, saved stack, reading history and all your duas.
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
            {(modal === 'create' || modal === 'edit') && (
              <>
                <Field name="title" defaultValue={pending?.title} label="Title" maxLength={70} />
                <label className="form-group">
                  Category
                  <select name="category" defaultValue={pending?.category} className="form-control">
                    {categories.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </label>
                <DuaTextArea
                  name="arabic"
                  defaultValue={pending?.arabic}
                  label="Arabic dua"
                  dir="rtl"
                  lang="ar"
                  maxLength={2500}
                />
                <DuaTextArea
                  name="transliteration"
                  defaultValue={pending?.transliteration}
                  label="Transliteration (optional)"
                  required={false}
                  maxLength={5000}
                />
                <DuaTextArea
                  name="meaning"
                  defaultValue={pending?.meaning}
                  label="English meaning"
                  maxLength={2500}
                />
                <DuaTextArea
                  name="benefit"
                  defaultValue={pending?.benefit}
                  label="Benefit"
                  maxLength={800}
                />
                <Field
                  name="source"
                  defaultValue={pending?.source}
                  label="Source (optional)"
                  required={false}
                  maxLength={100}
                />
                <div className="d-flex mb-3">
                  <label className="mr-4">
                    <input
                      type="radio"
                      name="visibility"
                      value="private"
                      defaultChecked={!pending?.public}
                    />{' '}
                    <Lock size={16} /> Private
                  </label>
                  <label>
                    <input
                      type="radio"
                      name="visibility"
                      value="public"
                      defaultChecked={!!pending?.public}
                    />{' '}
                    <Globe size={16} /> Public
                  </label>
                </div>
                <p>
                  Other members can see public duas and your display name.
                  {modal === 'create' && ' Both options save to your stack.'}
                  {!!pending?.public &&
                    ' Making this dua private removes it from other members’ stacks.'}
                </p>
              </>
            )}
            {error && (
              <p role="alert" className="form-error">
                {error}
              </p>
            )}
            <button
              className={
                'btn btn-block ' + (['delete', 'remove'].includes(modal) ? 'danger-button' : 'primary')
              }
              disabled={busy}
            >
              {modal === 'profile' || modal === 'edit' ? 'Save changes' : titles[modal]}
            </button>
            {deleteModal && (
              <button
                type="button"
                className="btn btn-block danger-button mt-3"
                disabled={busy}
                onClick={() => dialog(deleteModal, pending)}
              >
                <Trash2 size={16} /> {titles[deleteModal]}
              </button>
            )}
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
