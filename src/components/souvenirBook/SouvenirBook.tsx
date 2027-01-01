import logo from '@/assets/logo.jpg';
import { MessageHtml } from '@/components/souvenirBook/MessageHtml';
import { SchoolScene } from '@/components/souvenirBook/SchoolScene';
import type { SouvenirBookData, SouvenirBookPerson } from '@/types/api';
import styles from './souvenirBook.css?inline';

const ORG = 'Jahapur Secondary School Alumni Association';

/** Contact details the admin may leave out of the printed book. */
export interface SouvenirBookOptions {
  phone: boolean;
  email: boolean;
  address: boolean;
}

/** "SSC 2005" → "SSC batch 2005"; people without a batch are listed by what they registered as. */
function groupHeading(heading: string): string {
  const batch = heading.match(/^(SSC|JSC) (\d{4})$/);
  if (batch) return `${batch[1]} batch ${batch[2]}`;
  return { Member: 'Members', Guest: 'Guests' }[heading] ?? heading;
}

function Photo({ src, name }: { src: string | null; name: string | null }) {
  return <div className="book-photo">{src ? <img src={src} alt="" /> : (name?.trim().charAt(0).toUpperCase() ?? '')}</div>;
}

const joined = (...parts: (string | null)[]) => parts.filter((part) => part?.trim()).join(', ');

/** Lets a long email address wrap before its @ instead of in the middle of a word. */
function breakBeforeAt(value: string) {
  const at = value.indexOf('@');
  return at < 1 ? (
    value
  ) : (
    <>
      {value.slice(0, at)}
      <wbr />
      {value.slice(at)}
    </>
  );
}

function Person({ person, show }: { person: SouvenirBookPerson; show: SouvenirBookOptions }) {
  const contact = [show.phone ? person.phone : null, show.email ? person.email : null].filter((value): value is string => Boolean(value?.trim()));
  const work = joined(person.occupation, person.workplace);
  const team = joined(person.team_name, person.institute_name);
  return (
    <div className="book-person">
      <Photo src={person.photo} name={person.name} />
      <div>
        <h4>{person.name}</h4>
        <div className={contact.length ? 'book-details' : 'book-details is-single'}>
          <div>
            {person.father_name?.trim() ? <p>Father: {person.father_name}</p> : null}
            {work ? <p>{work}</p> : null}
            {team ? <p>{team}</p> : null}
            {person.team_members.length ? <p>With {person.team_members.join(', ')}</p> : null}
          </div>
          {contact.length ? (
            <div>
              {contact.map((value) => (
                <p key={value}>{breakBeforeAt(value)}</p>
              ))}
            </div>
          ) : null}
        </div>
        {show.address && person.address?.trim() ? <p>{person.address}</p> : null}
      </div>
    </div>
  );
}

/** The printed souvenir book of an event: A4 pages, broken by the browser when it prints. */
export function SouvenirBook({ book, show }: { book: SouvenirBookData; show: SouvenirBookOptions }) {
  const { event } = book;
  const date = new Date(event.event_at).toLocaleDateString('en-GB', {
    timeZone: 'Asia/Dhaka',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const titleSize = event.title.length > 60 ? 30 : event.title.length > 28 ? 40 : 56;

  return (
    <div className="book">
      <style>{styles}</style>

      <section className="book-page book-cover">
        <SchoolScene withSchool />
        <div>
          <img src={logo} alt="" />
          <b>{ORG}</b>
          <h1 style={{ fontSize: `${titleSize}pt` }}>{event.title}</h1>
          <p className="book-kind">Souvenir book</p>
          <p className="book-when">
            {date}
            {event.location ? (
              <>
                <br />
                {event.location}
              </>
            ) : null}
          </p>
        </div>
      </section>

      {book.messages.map((message) => (
        <section key={message.title} className="book-page">
          <div className="book-from">
            {message.photo ? <img src={message.photo} alt="" /> : null}
            <div>
              <h2>Message from the {message.title}</h2>
              <p>{message.name}</p>
            </div>
          </div>
          <div className="book-letter">
            <MessageHtml html={message.html} />
            <div className="book-signed">
              {message.closing}
              {message.signature ? <img src={message.signature} alt="" /> : null}
              <b>{message.name}</b>
              {message.title}, JSSAA
            </div>
          </div>
        </section>
      ))}

      {book.committees.length ? (
        <section className="book-page">
          {book.committees.map((committee) => (
            <div key={committee.title} className="book-committee">
              <h2 style={{ fontSize: '26pt', marginBottom: '7mm', breakAfter: 'avoid' }}>{committee.title}</h2>
              <ul>
                {committee.people.map((person, index) => (
                  <li key={index}>
                    <Photo src={person.photo} name={person.name} />
                    <b>{person.name}</b>
                    {person.post}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      ) : null}

      {book.groups.length ? (
        <section className="book-page">
          <h2>Participants</h2>
          {book.groups.map((group) => (
            <div key={group.heading} className="book-batch">
              <h3>{groupHeading(group.heading)}</h3>
              {group.people.map((person) => (
                <Person key={person.id} person={person} show={show} />
              ))}
            </div>
          ))}
        </section>
      ) : null}

      {book.photos.length ? (
        <section className="book-page">
          <h2>Photos</h2>
          <div className="book-photos">
            {book.photos.map((photo) => (
              <img key={photo} src={photo} alt="" />
            ))}
          </div>
        </section>
      ) : null}

      <section className="book-page book-cover">
        <SchoolScene withSchool={false} />
        <div style={{ marginTop: '58mm' }}>
          <img src={logo} alt="" />
          <b>{ORG}</b>
          <p style={{ marginTop: '4mm' }}>
            Jahapur Secondary School Campus, Jahapur, Babuganj, Barishal
            <br />
            01686787972, 01832133397, 01707431497
            <br />
            www.jssalumni.org
          </p>
        </div>
      </section>
    </div>
  );
}
