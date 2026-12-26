import React from 'react'
import { ArrowDown } from 'lucide-react'

const prayers = [
  'رَبِّ زِدْنِي عِلْمًا',
  'اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ',
  'رَبِّ اغْفِرْ وَارْحَمْ',
  'رَبِّ اشْرَحْ لِي صَدْرِي',
  'وَيَسِّرْ لِي أَمْرِي',
  'رَبِّ أَعُوذُ بِكَ',
]

export function DuaIntro({ intro }) {
  return (
    <div className="dua-intro" ref={intro}>
      <div className="dua-intro-stage">
        <div className="dua-intro-field" aria-hidden="true" lang="ar" dir="rtl">
          {Array.from({ length: 63 }, (_, i) => (
            <span key={i}>{i === 31 ? '' : prayers[(i * 5 + Math.floor(i / 7)) % prayers.length]}</span>
          ))}
        </div>
        <figure className="dua-intro-verse">
          <blockquote>
            <p lang="ar" dir="rtl">
              {prayers[0]}
            </p>
            <p>My Lord, increase me in knowledge.</p>
          </blockquote>
          <figcaption>Qur’an 20:114</figcaption>
        </figure>
        <span className="dua-intro-book-label" aria-hidden="true">
          The Qur’an
        </span>
        <a className="dua-intro-link" href="#reading">
          Explore Reminder <ArrowDown size={15} />
        </a>
      </div>
    </div>
  )
}
