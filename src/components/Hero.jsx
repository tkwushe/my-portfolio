import { ZimFlag } from './Card';
import FormBoard from './FormBoard';
import { MdSportsCricket } from 'react-icons/md';
import { FaFileDownload } from 'react-icons/fa';
import { profile } from '../data/profile';
import crest from '../assets/arsenal-crest.svg';


export default function Hero({ entrance = false, waiting = false, returning = false }) {
  const [main, ...alt] = profile.positions;
  return (
    <section className={`hero${entrance ? ' hero--entrance' : ''}${waiting ? ' hero--waiting' : ''}${returning ? ' hero--returning' : ''}`} id="top">
      {/* The ground at night: the crowd in the stand, the floodlights and the pitch running away from the camera. */}
      <div className="hero__stand" aria-hidden="true" />
      <div className="hero__beam hero__beam--left" aria-hidden="true" />
      <div className="hero__beam hero__beam--right" aria-hidden="true" />
      <div className="hero__floor" aria-hidden="true" />

      <div className="hero__inner">
        <div className="hero__copy">
          <p className="live">
            <span className="live__dot" aria-hidden="true" />
            Live · {profile.location}
          </p>
          <h1 className="hero__title" tabIndex={-1}>
            <span className="hero__first">{profile.firstName}</span>
            <span className="hero__last">{profile.lastName}</span>
          </h1>
          {/* Positions, as on a player card: the main one first, then the others I can play. */}
          <div className="hero__positions">
            <p className="hero__positions-label">Positions</p>
            <ul className="hero__role">
              <li className="hero__role-main">{main}</li>
              {alt.map((pos) => (
                <li key={pos}>{pos}</li>
              ))}
            </ul>
          </div>
          <p className="hero__tagline">{profile.tagline}</p>
          <a className="hero__result" href={profile.headline.href}>
            <span className="hero__result-label">Latest result</span>
            <span className="hero__result-value">{profile.headline.value}</span>
            <span className="hero__result-detail">{profile.headline.detail} · {profile.headline.project}</span>
          </a>
          <div className="hero__actions">
            <a className="button button--primary" href="#squad">View the squad</a>
            <a className="button" href={profile.cv} download>
              <FaFileDownload aria-hidden="true" /> Download CV
            </a>
          </div>
          <ul className="allegiance">
            <li>
              <ZimFlag className="allegiance__icon" />
              <span>
                <span className="allegiance__label">Nation</span>
                {profile.nation}
              </span>
            </li>
            <li>
              <img className="allegiance__icon allegiance__icon--crest" src={crest} alt="" width="292" height="343" />
              <MdSportsCricket className="allegiance__icon allegiance__icon--cricket" aria-hidden="true" />
              <span>
                <span className="allegiance__label">Interests</span>
                Football and Cricket
              </span>
            </li>
          </ul>
        </div>

        <FormBoard />
      </div>

      {/* Where I am now and what I work with; the tagline above says what I'm after. */}
      <dl className="statbar statbar--words">
        <div>
          <dt>Open to</dt>
          <dd>ML · AI · Data roles</dd>
        </div>
        <div>
          <dt>Studying · Warwick</dt>
          <dd>MSc Applied AI</dd>
        </div>
        <div>
          <dt>Toolkit</dt>
          <dd>PyTorch · Python · SQL</dd>
        </div>
        <div>
          <dt>Before that</dt>
          <dd>BSc, First Class</dd>
        </div>
      </dl>
    </section>
  );
}
