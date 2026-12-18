import { useLocation, useParams, Link, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { Head, Loading, Empty } from '../../components/common/UI'
import { Board } from '../../components/home/Board'
import { Battles, Roadmap } from '../../components/home/Battles'
import { Steps } from './Home'
import { useData, store, http, date, warn } from '../../api'
import toast from 'react-hot-toast'
function Contact() {
  const { settings: s } = store((a) => a.site)
  async function send(e) {
    e.preventDefault()
    const form = e.currentTarget
    try {
      await http.post('/contact', Object.fromEntries(new FormData(form)))
      toast.success('Your enquiry has been saved')
      form.reset()
    } catch (e) {
      warn(e)
    }
  }
  return (
    <div className="short card">
      <h3>{s.address}</h3>
      <a className="link" href={'tel:' + s.phone}>
        {s.phone}
      </a>
      <p>{s.email}</p>
      <form onSubmit={send} className="stack mt-5">
        {['name', 'email', 'message'].map((k) => (
          <label key={k}>
            {k}
            {k === 'message' ? (
              <textarea required name={k} maxLength={1200} />
            ) : (
              <input type={k === 'email' ? 'email' : 'text'} required name={k} />
            )}
          </label>
        ))}
        <button className="btn">Send enquiry</button>
      </form>
    </div>
  )
}
function Verify({ id }) {
  const [c, , error] = useData(id ? '/certificates/verify/' + id : null)
  const go = useNavigate()
  return (
    <div className="card short">
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault()
          go('/verify-certificate/' + encodeURIComponent(e.target.code.value.trim()))
        }}
      >
        <input name="code" required placeholder="Certificate ID" defaultValue={id} />
        <button className="btn">Verify</button>
      </form>
      {id &&
        (error ? (
          <Empty>{error}</Empty>
        ) : !c ? (
          <Loading />
        ) : (
          <div className="stack mt-6">
            <span className="pill">Verified certificate</span>
            <h2>{c.fullName}</h2>
            <h3>{c.title}</h3>
            <p>
              {c.competition} • {c.score} marks {c.rank ? ' • Rank ' + c.rank : ''}
            </p>
            <p>{date(c.date, false)}</p>
          </div>
        ))}
    </div>
  )
}
const policies = {
  rules: [
    'Rules & regulations',
    [
      'One attempt per event',
      'Choose one competition. You can switch before the first level starts. An administrator must record a reason to authorize a retry.',
    ],
    [
      'Time and scoring',
      'The server keeps time through refreshes, sign-outs and lost connections. Saved work is submitted at expiry. Each completed objective can earn partial credit. Incorrect actions carry no penalty.',
    ],
    [
      'Qualification',
      'Level 1 is open to all enrolled students during the event. Levels 2 and 3 each require a passing score in the previous level and separate admin selection from the merit list. A failed level ends the attempt. All students who clear Level 3 are winners.',
    ],
    [
      'Ranking',
      'Higher marks place first. Faster active play breaks a tie. Equal scores and times share rank. Live results are provisional until publication.',
    ],
    [
      'Fair play',
      'Work independently in the virtual lab. Keep your session private. Tab changes may be recorded for review.',
    ],
  ],
  about: [
    'About us',
    [
      'Prakshal IT Academy, Gandhinagar',
      'Tech Battle brings the computer lab into the browser. Students apply their training to real technical tasks, from wiring a network to bringing a faulty computer back to life.',
    ],
    [
      'Our approach',
      'Each track has three timed levels. Practice with the previews, choose a specialty and compete alongside your classmates.',
    ],
  ],
  privacy: [
    'Privacy policy',
    [
      'Account information',
      'Prakshal IT Academy collects your name, roll number, course, batch, mobile and email to manage participation. Passwords are stored as hashes. Essential cookies maintain your login.',
    ],
    [
      'Competition data',
      'The academy stores your submissions, scores, timings and event history. Administrators can review activity and tab changes. Rankings show your name, progress and score. Certificate verification displays the name and award associated with an ID.',
    ],
    [
      'Your information',
      'You can update your profile from your dashboard. Contact the academy about corrections, access or deletion requests.',
    ],
  ],
  terms: [
    'Terms & conditions',
    [
      'Participation',
      'Provide accurate registration information, keep your password private and use one account. Participation is free.',
    ],
    [
      'Competition integrity',
      'Do your own work. Do not share solutions during an event, manipulate game requests or interfere with another student. Administrators can review attempts and disable accounts.',
    ],
    [
      'Results and certificates',
      'Official results are published after review. Awards are personal and may be revoked for invalid attempts. All repair and networking tasks are simulations.',
    ],
  ],
}
export default function Info() {
  const path = useLocation().pathname.split('/')[1],
    { id } = useParams()
  const { site } = store(),
    c = site.competitions.find((t) => t._id === id)
  const choose = path === 'choose-competition',
    official = path === 'winners'
  let title, body, description
  if ((path === 'competitions' && (!id || c)) || choose) {
    title = c?.name || 'Choose Your Battle'
    description =
      c?.tagline ||
      'Select the competition that matches your skills and get ready to prove your technical expertise.'
    body = (
      <>
        <Battles choose={choose} only={id} />
        {c && (
          <div className="mt-10">
            <Roadmap track={id} syllabus />
          </div>
        )}
        <div className="center mt-7">
          <Link className="link" to="/rules">
            View competition rules →
          </Link>
        </div>
      </>
    )
  } else if (path === 'how-to-play') {
    title = 'How to play'
    body = (
      <>
        <Steps />
        <div className="mt-12">
          <Roadmap syllabus />
        </div>
        <div className="center mt-6">
          <Link className="btn" to="/competitions">
            Explore competitions
          </Link>
        </div>
      </>
    )
  } else if (path === 'leaderboard' || official) {
    title = official ? 'Published winners' : 'Live leaderboard'
    description = official
      ? 'Official rankings for students who cleared all three levels.'
      : 'Provisional rankings by marks and active gameplay time.'
    body = <Board official={official} />
  } else if (path === 'contact') {
    title = 'Contact us'
    body = <Contact />
  } else if (path === 'verify-certificate') {
    title = 'Verify a certificate'
    body = <Verify id={id} />
  } else if (Object.hasOwn(policies, path)) {
    const [heading, ...parts] = policies[path]
    title = heading
    body = (
      <>
        <div className="card short stack">
          {parts.map(([t, p]) => (
            <div key={t}>
              <h3>{t}</h3>
              <p>{p}</p>
            </div>
          ))}
          <Link className="link" to="/contact">
            Contact the academy →
          </Link>
        </div>
        {path === 'rules' && (
          <div className="mt-8">
            <Roadmap />
          </div>
        )}
      </>
    )
  } else {
    title = '404 • Page not found'
    body = (
      <div className="center">
        <Link to="/" className="btn">
          Back home
        </Link>
      </div>
    )
  }
  return (
    <div className="wash">
      <section className="wrap section">
        <Head title={title} label={'Prakshal Tech Battle ' + site.event.year}>
          {description}
        </Head>
        {body}
      </section>
    </div>
  )
}
