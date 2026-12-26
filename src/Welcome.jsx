import React, { useRef, useState } from 'react'
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react'
import { DuaIntro } from './DuaIntro'
import { GuideArt } from './GuideArt'

const chapters = [
  {
    id: 'reading',
    alt: 'A man kneeling on a prayer rug before a sunlit arch.',
    title: 'Make time for dhikr, one dua at a time.',
    intro:
      'Reminder is a place to read and collect duas, the supplications we make to Allah. Dhikr means remembering Allah, and even a few words can be part of that practice.',
    detail:
      'Read the Arabic alongside its English meaning. Each card includes a short reflection on the benefit of the dua, so you can pause and think about the words you’re saying.',
    examples: [
      ['سُبْحَانَ اللَّهِ', 'Glory be to Allah.', 'A moment of remembrance'],
      ['الْحَمْدُ لِلَّهِ', 'All praise is due to Allah.', 'A moment of gratitude'],
      ['اللَّهُ أَكْبَرُ', 'Allah is the Greatest.', 'A moment of reflection'],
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
    alt: 'A woman praying in a pool of golden light inside a mosque.',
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
                {i === 1 ? (
                  <a href="#practice">
                    See how daily practice works <ArrowRight size={17} />
                  </a>
                ) : (
                  <button className="btn primary" onClick={onAction}>
                    {actionLabel} <ArrowRight size={17} />
                  </button>
                )}
              </div>
            </section>
          )
        })}
      </div>
    </>
  )
}
