import type { Metadata } from 'next'
import { Setting } from '@/components/analytics'
import { GA_ID } from '@/lib/analytics'
import { Crumbs, meta, titled } from '@/lib/seo'

/** Who answers for the site. */
const OWNER = { name: 'Yotam Fromm', url: 'https://yotamfromm.dev' }
/** Must match "Event data retention" in the GA4 property. */
const MONTHS = 14
const UPDATED = '31 December 2026'

export const metadata: Metadata = meta('/privacy/', titled('Privacy and analytics'), 'What this site keeps in your browser, what Google Analytics is told after a yes, and how to change your choice at any time.')

export default function Privacy() {
  const owner = <a href={OWNER.url}>{OWNER.name}</a>
  return <main id="main" className="page">
    <Crumbs way={[['Privacy', '/privacy/']]} />
    <h1>Privacy</h1>
    <p className="lead">{GA_ID ? 'Your visit is counted only if you say yes. The site works the same if you say no.' : 'This site does not use analytics.'}</p>
    <h2>Who runs this site</h2>
    <p>{owner} runs this site and decides what is collected. Questions and requests about your data go to {owner}.</p>
    <p>Vercel hosts the site. To send you its pages, Vercel receives your requests, including your IP address.</p>
    <h2>What stays in your browser</h2>
    <p>Your answers, your notes, your team’s standards, your level, the view you used last and the colour theme are saved in this browser’s local storage. Text you paste is not saved; only what is read from it is. None of this is sent as you typed it, and clearing the data of this site removes it.</p>
    {GA_ID ? <>
      <h2>Your choice</h2>
      <Setting />
      <p>The choice is saved in this browser, with its date and the version of the question. You are asked again only if the question changes, if you clear the data of this site, or if your browser does not let the site store your choice.</p>
      <h2>What is collected after a yes, and why</h2>
      <p>The reason is one: to see what helps readers. Google Analytics is told:</p>
      <ul>
        <li>the address and title of the pages you open, the page you came from, your browser and device, and roughly where you are;</li>
        <li>the level you choose, the options of the guide you pick, and the questions you leave out;</li>
        <li>that you copied or downloaded your template, or copied the start prompt;</li>
        <li>that you switched between the factory and the document.</li>
        <li>with your picks, the questions you leave out and the copies and downloads: the level you are on.</li>
      </ul>
      <p>Google Analytics also records clicks on links that leave this site and downloads of files. What you type is not sent: not your own answers, notes, standards or pasted templates.</p>
      <p>Google Analytics sets cookies named <code>_ga</code>, to tell one visit from the next. Storage, user data and personalisation for advertising are denied, and Google signals are off.</p>
      <h2>Legal basis, recipient and time</h2>
      <p>The basis is your consent. The recipient is Google, which provides Google Analytics and may process the data outside your country. Google Analytics keeps the records of single visits for {MONTHS} months; totals in its reports can stay longer.</p>
      <h2>Your rights</h2>
      <p>You can withdraw your consent above at any time, as easily as you gave it. Counting then stops and the <code>_ga</code> cookies of this site are removed; what was counted before stays until its time ends. You can also ask to see, correct or delete data about you, or object to its use, and you can complain to a data protection authority.</p>
    </> : <p>No analytics script is loaded, and no analytics cookie is set.</p>}
    <p className="small">Last updated: {UPDATED}.</p>
  </main>
}
