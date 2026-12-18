import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  UserPlus,
  Swords,
  Gamepad2,
  UnlockKeyhole,
  Trophy,
  Cpu,
  Cable,
  Network,
  Stethoscope,
  MonitorCog,
  Globe,
  Play,
  Plus,
  ArrowRight,
  ShieldCheck,
  Timer,
} from 'lucide-react'
import Hero from '../../components/home/Hero'
import { Battles, Roadmap, Preview, previews } from '../../components/home/Battles'
import { Board } from '../../components/home/Board'
import { store } from '../../api'
export function Steps() {
  return (
    <div className="steps">
      {[
        'Create Account',
        'Choose Competition',
        'Complete Challenges',
        'Merit Selection',
        'Become a Winner',
      ].map((s, i) => {
        const Icon = [UserPlus, Swords, Gamepad2, UnlockKeyhole, Trophy][i]
        return (
          <div key={s}>
            <span>
              <Icon size={26} />
            </span>
            <small>STEP {String(i + 1).padStart(2, '0')}</small>
            <h4>{s}</h4>
          </div>
        )
      })}
    </div>
  )
}
function Section({ title, label, children }) {
  return (
    <section className="wrap section">
      <div className="head">
        <span className="eyebrow">{label}</span>
        <h2>{title}</h2>
      </div>
      {children}
    </section>
  )
}
export default function Home() {
  const {
      site: { summary, games },
      user,
    } = store(),
    [preview, show] = useState()
  return (
    <>
      <Hero />
      <section className="wrap battle-guide" aria-label="Competition essentials">
        {[
          [ShieldCheck, 'Fair competition', 'Server-graded challenges and individual attempts.'],
          [Timer, 'Timed practical rounds', 'Complete each level before the timer expires.'],
          [Trophy, 'Earn your achievement', 'Admins select qualifying students for Levels 2 and 3. Pass Level 3 to win.'],
        ].map(([Icon, title, description]) => (
          <article key={title}><span className="guide-icon"><Icon size={23} /></span><div><h3>{title}</h3><p>{description}</p></div></article>
        ))}
      </section>
      <section className="wrap choose">
        <h2 className="title">
          Choose Your <span>Battle</span>
        </h2>
        <Battles />
      </section>
      <Section title="How it works" label="From signup to podium">
        <Steps />
      </Section>
      <div className="wash">
        <Section title="Try a challenge" label="Game previews">
          <div className="previews">
            {previews
              .filter((id) => games.some((g) => g._id === id))
              .map((id) => {
                const Icon = [Cpu, Cable, Network, Stethoscope, MonitorCog, Globe][previews.indexOf(id)]
                return (
                  <button className="card row" key={id} onClick={() => show(id)}>
                    <Icon />
                    <strong>{games.find((g) => g._id === id)?.name}</strong>
                    <Play size={18} />
                  </button>
                )
              })}
          </div>
        </Section>
      </div>
      <Section title="Three levels to victory" label="The level journey">
        <Roadmap />
      </Section>
      <div className="wrap metrics">
        {['registered', 'active', 'qualified', 'winners'].map((key, i) => (
          <div key={key}>
            <strong>{summary[key]}</strong>
            {['Registered students', 'Active players', 'Qualified students', 'Winners'][i]}
          </div>
        ))}
      </div>
      <Section label="Provisional standings" title="Live leaderboard">
        <Board compact />
      </Section>
      <section className="wrap">
        <div className="head">
          <h2>Winner showcase</h2>
        </div>
        <Board compact official />
      </section>
      <Section label="FAQs" title="Before you play">
        <div className="faq">
          {[
            [
              'Who can register?',
              'Students can create an account for free with their email, mobile number and academy roll number.',
            ],
            [
              'How do I enter Level 2 or Level 3?',
              'Pass the previous level and check your dashboard. An admin selects students separately for each round using marks and time.',
            ],
            [
              'Can I switch competitions?',
              'Yes, until you start Level 1. You have one attempt in one track per event.',
            ],
            [
              'What if I lose connection?',
              'Your level clock continues. Reconnect in the same browser and resume before time runs out.',
            ],
            [
              'How do I earn a certificate?',
              'Clear all three levels to become a winner. Published certificates appear in your dashboard. Participation awards depend on the event settings.',
            ],
          ].map(([q, a]) => (
            <details key={q}>
              <summary>
                {q}
                <Plus size={20} />
              </summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </Section>
      <div className="wrap cta row spread">
        <h2>Ready for battle?</h2>
        <Link
          className="btn"
          to={user ? (user.role === 'admin' ? '/admin/dashboard' : '/dashboard') : '/register'}
        >
          {user ? 'Dashboard' : 'Register & Play'}
          <ArrowRight />
        </Link>
      </div>
      {preview && <Preview id={preview} close={() => show(null)} />}
    </>
  )
}
