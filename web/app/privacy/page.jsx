import Link from 'next/link';
import { SITE } from '@/lib/site';

export const metadata = { title: 'Privacy', description: 'What Quant.rich collects, why, where it is kept, and how to have it deleted.' };

// Keep this page in step with the code. If a form, a storage place or a tracking tool changes, change this page in the same commit.
export default function Privacy() {
  const telegram = !!process.env.TELEGRAM_BOT_TOKEN && !!process.env.TELEGRAM_CHAT_ID;
  return (
    <div className="wrap narrow prose" style={{ paddingTop: 54, paddingBottom: 40 }}>
      <div className="eyebrow">Privacy</div>
      <h1>What we collect, and what we do not.</h1>
      <p className="big">Short version: you can check any site without an account, we set no cookies, and we only know who you are if you type your email into one of our forms.</p>
      <p className="small muted">Last updated 10 December 2026. {SITE.name} is an independent project run from Almaty, Kazakhstan.</p>

      <h2>When you check a site</h2>
      <ul>
        <li>We scan the domain you type and show the result. The result is public information about that site’s server, not about you.</li>
        <li>Results are kept in memory for up to an hour so the same site is not scanned again and again. We do not record who asked for which site.</li>
        <li>To stop abuse we count requests per network address for ten minutes. The count lives in memory and is never written to a database.</li>
        <li>A result has its own address, such as <code>/scan/example.com</code>, so the sites people check show up in our page-view counts as pages. They are not linked to a person.</li>
      </ul>

      <h2>Counting visits</h2>
      <p>We use Vercel Web Analytics to see how many people visit and which pages they open. It uses no cookies. For each page view it records the time, the page, the page you came from, your country and region, and your browser, operating system and device type. Vercel tells visitors apart with a hash made from the request, which is discarded after 24 hours, so a visit cannot be followed from day to day or across other websites. Vercel describes this in its own <a href="https://vercel.com/docs/analytics/privacy-policy">privacy notes for Web Analytics</a>.</p>
      <p>When someone sends one of our forms, the same counter records that a form was sent, which form it was, and the website the visitor came from. It does not record the email address or anything else typed into the form.</p>
      <p>We do not use advertising trackers, and we load no fonts or scripts from other companies’ servers.</p>

      <h2>When you fill in a form</h2>
      <table>
        <thead><tr><th>Form</th><th>What we save</th><th>What we use it for</th></tr></thead>
        <tbody>
          <tr><td>Site alert</td><td>Your email, the site, and the grade it had when you asked</td><td>To email you once, when that site’s grade changes. We check the site again every week.</td></tr>
          <tr><td>The switch list</td><td>Your email</td><td>To send you the list of who switched after each scan, at most once a week. Reply to any issue to stop.</td></tr>
          <tr><td>Early access</td><td>Your email, and the site you were looking at</td><td>To email you when the report is ready</td></tr>
          <tr><td>Company check: monitoring</td><td>Your email and the list of sites you checked</td><td>To email you when monitoring opens</td></tr>
          <tr><td>Get a consultation</td><td>Your name, company, email and your note</td><td>To reply and set a time</td></tr>
        </tbody>
      </table>
      <p>Each entry is saved with the time it was sent, in a private store at our hosting provider, Vercel.{telegram ? ' A copy is sent to our own Telegram account so that we see it quickly.' : ''} We do not sell it or share it with anyone else, and we only send you what you asked for: the switch list goes only to people who asked for the switch list.</p>
      <p>Running a company check without leaving an email saves nothing. We do not keep the list; each site on it is scanned like any other.</p>

      <h2>Who else handles the data</h2>
      <ul>
        <li><strong>Vercel</strong> hosts the site, stores form entries and counts visits. Like any host it keeps short-lived server logs that include network addresses.</li>
        {telegram ? <li><strong>Telegram</strong> delivers the copy of each form entry to us.</li> : null}
        <li><strong>GitHub</strong> hosts the source code and the public issue tracker. What you write in an issue is public.</li>
      </ul>

      <h2>Seeing or deleting your data</h2>
      <p>You can ask what we hold about you, ask us to correct it, or ask us to delete it, at any time and without giving a reason. {SITE.contact
        ? <>Write to <a href={`mailto:${SITE.contact}`}>{SITE.contact}</a> from the address you used.</>
        : <>Send the request through the <Link href="/company#call">consultation form</Link> with the email address you used and the word “delete” in the note.</>} We delete form entries within 30 days of a request.</p>
      <p>We keep form entries until you ask us to delete them or until the reason we collected them has passed.</p>

      <h2>Companies on the leaderboard</h2>
      <p>The leaderboard is about organisations, not people. Every row comes from a public handshake that anyone can repeat. If a row is wrong, see <Link href="/methodology#corrections">corrections</Link>.</p>

      <h2>Changes</h2>
      <p>If we start collecting something new, this page changes first and the date at the top changes with it. The full history of this page is public in the <a href={SITE.repo}>source repository</a>.</p>
    </div>
  );
}
