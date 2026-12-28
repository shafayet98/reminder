import React, { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Flame,
  Layers,
  LayoutGrid,
} from 'lucide-react'
import { DuaIntro } from './DuaIntro'
import { GuideArt } from './GuideArt'

const chapters = [
  {
    id: 'reading',
    alt: 'A man kneeling on a prayer rug before a sunlit arch.',
    title: 'Make time for dhikr, one dua at a time.',
    intro:
      'Reminder helps you build a personal collection of duas for daily recitation. Explore duas from the Qur’an and Sunnah, browse those shared by the community, or write your own.',
    detail:
      'Read the Arabic alongside the transliteration and English meaning. Save the duas you want to return to in My stack, then read through them at your own pace.',
    examples: [
      [
        'اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْمًا نَافِعًا، وَرِزْقًا طَيِّبًا، وَعَمَلًا مُتَقَبَّلًا.',
        'O Allah, I ask You for knowledge that benefits me, wholesome provision, and deeds that You accept.',
        "Allāhumma innī as'aluka ʿilman nāfiʿan, wa rizqan ṭayyiban, wa ʿamalan mutaqabbalan.",
      ],
      [
        'حَسْبِيَ اللَّهُ لَا إِلَهَ إِلَّا هُوَ ۖ عَلَيْهِ تَوَكَّلْتُ ۖ وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ.',
        'Allah is sufficient for me. None deserves worship but Him. Upon Him I place my trust, and He is the Lord of the immense Throne.',
        'Ḥasbiyallāhu lā ilāha illā huwa, ʿalayhi tawakkaltu, wa huwa rabbul-ʿarshil-ʿaẓīm.',
      ],
      [
        'رَبِّ إِنِّي لِمَا أَنْزَلْتَ إِلَيَّ مِنْ خَيْرٍ فَقِيرٌ.',
        'My Lord, I am in need of whatever good You send down to me.',
        'Rabbi innī limā anzalta ilayya min khayrin faqīr.',
      ],
    ],
  },
  {
    id: 'collecting',
    alt: 'An open Qur’an and prayer beads on a patterned rug, with a mosque in the distance.',
    title: 'Keep the duas you want to come back to.',
    intro:
      'Some days you might be looking for guidance. On others, you might want words of gratitude. Choose a category in Discover to see what other members have shared.',
    detail:
      'Tap the bookmark on a dua to add it to My stack. You can also write a dua of your own. Keep it private for yourself or publish it under your display name for other members to read.',
    examples: [
      [
        '',
        'Before I study, I want to ask Allah for understanding.',
        'Guidance · Save a dua for knowledge',
      ],
      [
        '',
        'When I feel overwhelmed, I want to pause and ask for ease.',
        'Ease · Save a dua for a difficult task',
      ],
      [
        '',
        'At the end of the day, I want to remember the blessings I’ve received.',
        'Gratitude · Save a dua of thanks',
      ],
    ],
  },
  {
    id: 'practice',
    alt: 'The Kaaba beneath a full moon, with warm lights reflected in the courtyard.',
    title: 'Open your stack. Read at your own pace.',
    intro:
      'Swipe left or select Next dua when you finish a card. If you need to step away, Reminder keeps your place for the rest of the day.',
    detail:
      'Finish every card to earn a day on your streak. You can read again whenever you like. Your stack resets at midnight in the time zone you registered with, and missing a day starts a new streak.',
    examples: [
      ['', 'Read the first dua slowly. Take a moment with its meaning.', 'Daily practice · 1 of 3'],
      ['', 'Move to the next card when you’re ready.', 'Daily practice · 2 of 3'],
      ['', 'Finish your last dua and return tomorrow.', 'Daily practice · 3 of 3'],
    ],
  },
]

function Examples({ examples }) {
  const [index, select] = useState(0)
  const touch = useRef(null)
  const [arabic, meaning, note] = examples[index]
  function step(delta) {
    select((i) => (i + delta + examples.length) % examples.length)
  }
  return (
    <div className="examples" role="group" aria-label="Examples">
      <div
        className="example-card"
        aria-live="polite"
        aria-atomic="true"
        onTouchStart={(e) => {
          touch.current = e.touches[0].clientX
        }}
        onTouchEnd={(e) => {
          const delta = e.changedTouches[0].clientX - touch.current
          if (Math.abs(delta) > 50) step(delta < 0 ? 1 : -1)
        }}
      >
        <div key={index} className="example-inner">
          {arabic && (
            <div dir="rtl" lang="ar">
              {arabic}
            </div>
          )}
          <p>{meaning}</p>
          <small>{note}</small>
        </div>
      </div>
      <div className="example-controls">
        <button aria-label="Previous example" onClick={() => step(-1)}>
          <ChevronLeft size={16} />
        </button>
        {examples.map((item, i) => (
          <button
            key={item[1]}
            aria-label={'Example ' + (i + 1)}
            aria-pressed={index === i}
            onClick={() => select(i)}
          >
            <span />
          </button>
        ))}
        <button aria-label="Next example" onClick={() => step(1)}>
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  )
}

export function Welcome({ actionLabel, onAction }) {
  const guide = useRef(null)
  const introScene = useRef(null)
  return (
    <>
      <DuaIntro intro={introScene} />
      <div className="welcome" ref={guide}>
        <GuideArt guide={guide} intro={introScene} />
        {chapters.map(({ id, alt, title, intro, detail, examples }, i) => {
          const Heading = i === 0 ? 'h1' : 'h2'
          return (
            <section key={id} className="chapter" id={id} aria-labelledby={id + '-title'}>
              <div className="chapter-heading">
                <span className="chapter-no">0{i + 1}</span>
                <Heading id={id + '-title'}>{title}</Heading>
              </div>
              <div className="art-slot">
                <canvas role="img" aria-label={alt} />
                <img hidden src={'/assets/' + id + '.png'} alt="" decoding="async" />
              </div>
              <div className="chapter-body">
                <Examples examples={examples} />
                <p>{intro}</p>
                <p>{detail}</p>
                {id === 'collecting' ? (
                  <a href="#practice">
                    See how daily practice works <ArrowRight size={17} />
                  </a>
                ) : (
                  <div className="chapter-actions">
                    <button className="btn primary" onClick={onAction}>
                      {actionLabel} <ArrowRight size={17} />
                    </button>
                    {id === 'reading' && (
                      <a href="/how-to-use">
                        <BookOpen size={17} aria-hidden="true" /> How to use
                      </a>
                    )}
                  </div>
                )}
              </div>
            </section>
          )
        })}
      </div>
    </>
  )
}

export function HowToUse({ onBack, actionLabel, onAction }) {
  useEffect(() => {
    const title = document.title
    document.title = 'How to use Reminder'
    return () => {
      document.title = title
    }
  }, [])

  return (
    <article className="how-to">
      <button className="back-categories" onClick={onBack}>
        <ArrowLeft size={17} /> Back to home
      </button>
      <h1>How to use Reminder</h1>
      <ol>
        <li>
          <LayoutGrid aria-hidden="true" />
          <div>
            <h2>Find a dua</h2>
            <p>
              After you sign in, choose a category in <strong>Discover</strong>. Read the Arabic
              and follow the transliteration when available. Select <strong>Find More Details</strong>{' '}
              for the English meaning and the benefits of reciting the dua.
            </p>
          </div>
        </li>
        <li>
          <Bookmark aria-hidden="true" />
          <div>
            <h2>Save it to your stack</h2>
            <p>
              Tap the bookmark in the top right of a card to save it to <strong>My stack</strong>.
              A filled bookmark means the dua is saved. Tap it again to remove it.
            </p>
          </div>
        </li>
        <li>
          <Layers aria-hidden="true" />
          <div>
            <h2>Read at your own pace</h2>
            <p>
              Open <strong>My stack</strong> to read your saved duas one by one. Tap the circular
              arrow to flip a card and see its meaning and benefits. Swipe left or select{' '}
              <strong>Next dua</strong> to mark it as read.
            </p>
            <p>
              Read the whole stack in one sitting or come back later the same day. Reminder keeps
              your place. On the last card, select <strong>Finish stack</strong>.
            </p>
          </div>
        </li>
        <li>
          <Flame aria-hidden="true" />
          <div>
            <h2>Keep your daily streak going</h2>
            <p>
              Finish your stack before midnight to add a day to your streak. Reminder uses the time
              zone from when you created your account. If you miss a day, your streak resets.
            </p>
            <p>
              Select <strong>Read again</strong> as often as you like. Only your first complete
              reading each day counts toward your streak.
            </p>
          </div>
        </li>
      </ol>
      <button className="btn primary" onClick={onAction}>
        {actionLabel} <ArrowRight size={17} />
      </button>
    </article>
  )
}
