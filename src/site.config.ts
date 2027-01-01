/** Public settings for the marketing pages and support forms. */

/**
 * What Akyu can do, and when. Every demo on the page reads its tag from here:
 *   'launch' shows "In the app"
 *   'later'  shows "Coming later" (and belongs on the What's next page)
 */
export type Availability = 'launch' | 'later'

export const capabilities = {
  /** The ghost timer that sits on top of the screen. */
  focusGhost: 'launch',
  /** The two-button nudge when you drift. */
  nudge: 'launch',
  /** Type your day in one line and get a timed plan. */
  planDay: 'launch',
  /** The plan shown as time blocks on a day calendar. */
  dayCalendar: 'launch',
  /** A small notes field on each task. */
  taskNotes: 'launch',
  /** One-click replan when something runs over. */
  replan: 'launch',
  /** The end-of-day recap of where the time went. */
  dayRecap: 'launch',
  /** Akyu reads the email in front (no selecting) and drafts a reply. Not in the app yet. */
  emailReply: 'later',
  /** Akyu fixes typos and wording in a message you are writing. */
  fixMessage: 'launch',
  /** Akyu reads an error or dialog on screen and explains it. Not in the app yet. */
  explainThis: 'later',
} satisfies Record<string, Availability>

export type Capability = keyof typeof capabilities

export type AnalyticsConfig =
  | { provider: 'none' }
  /** Umami (cloud.umami.is has a free tier, no cookies). Copy both values from Settings > Websites > Tracking code. */
  | { provider: 'umami'; scriptSrc: string; websiteId: string }
  /** Plausible (no cookies). Paste the script URL from your site's installation page. `domain` is only for the older data-domain snippet. */
  | { provider: 'plausible'; scriptSrc: string; domain?: string }

export const site = {
  /**
   * When Akyu ships. 'YYYY-MM' shows as "December 2026", 'YYYY-MM-DD' as
   * "14 December 2026"; any other text is shown exactly as written.
   * This is the Windows launch.
   */
  shipDate: '2026-12-10',

  /** The handwritten note above the pricing. Set `show` to false to hide it. */
  founder: {
    show: true,
    name: 'Akshit Kumar Lall',
    /** How the note is signed off. */
    signature: 'Akshit Kumar Lall',
    /** The founder's own website, linked next to the name. Set to '' to show no link. */
    website: 'https://akshitkumarlall.com',
  },

  /**
   * What real people said about Akyu, shown above the plans and on the pricing page (the first
   * three). Only exact words the person agreed to in writing. `gotItFree` is true for anyone who
   * was given Akyu, and the page says so. Empty shows nothing.
   */
  quotes: [] as { words: string; name: string; does: string; gotItFree: boolean }[],

  waitlist: {
    /**
     * Where the email form posts. Any endpoint that accepts a form POST and
     * answers with JSON works: Formspree, Web3Forms, Getform, Kit, Basin...
     * e.g. 'https://formspree.io/f/abcdwxyz'
     * While this is empty the waitlist form is hidden on the live site.
     */
    endpoint: 'https://api.web3forms.com/submit',
    extraFields: { access_key: 'cd2520bb-cc41-4abc-85d3-8cbbea81d347', subject: 'New Akyu waitlist signup' } as Record<string, string>,
  },

  /**
   * Set to true once you have checked, against the real app, every privacy
   * statement on the page: the Privacy section and the FAQ answers about what
   * Akyu can see and read. Until then the dev-mode checklist reminds you.
   */
  privacyConfirmed: true,

  /**
   * True only while the reminder before a trial's first payment is really being sent (the
   * `trialmail` function in akyu-admin, with TRIAL_MAIL=on). The site then promises it.
   */
  reminderEmail: false,

  /** Public contact address, used for refund requests. Leave empty to show none. */
  supportEmail: 'akyuflow@gmail.com',

  /**
   * The Contact page's message form. It posts the same way the waitlist does.
   * Leave `endpoint` empty to reuse waitlist.endpoint; set it to send messages
   * somewhere else.
   */
  contact: {
    endpoint: 'https://api.web3forms.com/submit',
    extraFields: { access_key: 'cd2520bb-cc41-4abc-85d3-8cbbea81d347', subject: 'New message from the Akyu site' } as Record<string, string>,
  },

  /**
   * Facts the Privacy and Terms pages state. Keep them true: change them here
   * when you change provider, and bump `updated` whenever either page's words change.
   */
  legal: {
    /** Shown as "Last updated" on both pages. */
    updated: '1 January 2027',
    /** Who takes the payment at checkout. */
    paymentProvider: 'Dodo Payments',
    /** Who delivers the waitlist form to your inbox. */
    waitlistFormProvider: 'Web3Forms',
    /** Who delivers the contact form to your inbox. */
    contactFormProvider: 'Web3Forms',
    /**
     * e.g. 'India'. While empty, the Terms page says nothing about governing law.
     * Fill it in once you have decided (ideally with legal advice).
     */
    governingLaw: '',
  },

  /** Counts marketing page visits and interactions. See README for what each event means. */
  analytics: {
    provider: 'umami',
    scriptSrc: 'https://cloud.umami.is/script.js',
    websiteId: '9cc3f284-656d-4757-a95e-d60b64d4a95b',
  } as AnalyticsConfig,

  /**
   * The film at the top of the home page, made in the app repository (demo/promo). `loop` is twelve
   * silent seconds of it that play in the page; `src` is the whole film, loaded only when someone
   * opens it. All four files are in /public. With src set to '' the recording below is shown.
   */
  film: {
    loop: './film-loop.mp4',
    poster: './film-poster.webp',
    src: './film.mp4',
    captions: './film.vtt',
    seconds: 45,
  },

  /**
   * The recording shown in the film's place to people who came for the productivity wording: 17 seconds of the real app on a whole Windows
   * desktop at double speed, cut from the owner's recordings of 4 December 2026. What is said in it is listed in
   * src/components/DemoVideo.tsx. Both files are in /public. With src set to '' the page shows
   * the drawn scene instead.
   */
  demoVideo: {
    src: './demo.mp4',
    poster: './demo-poster.webp',
  },
}

export const waitlistOpen = site.waitlist.endpoint.trim() !== ''
