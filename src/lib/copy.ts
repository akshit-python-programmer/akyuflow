import { audience, type Audience } from './audience'

/**
 * The page's words, in two voices.
 *
 * `adhd` is how the page has always spoken and stays the default. `productivity`
 * is the same page for people who came for an AI productivity assistant: same
 * product, same sections, the ADHD-specific lines gently reworded so it does not
 * read as someone else's page. Neither voice promises more than the other.
 */
export interface Copy {
  hero: {
    kicker: string
    headline: { lead: string; mark: string; tail: string }
    /** The one sentence under the home page's headline. */
    short: string
    /** The longer version, at the top of the Features page. */
    sub: string
  }
  familiar: {
    title: string
    soft: string
    lede: string
    fine: string
    /** What the footer's recap calls this section. */
    recap: string
  }
  plan: { title: string; lede: string }
  nudge: { title: string; lede: string }
  faq: { otherQuestion: string; otherAnswer: string }
  pages: {
    aboutHeadline: { lead: string; mark: string }
    aboutAside: string
    termsMedical: string
    privacyAlways: string
  }
}

const COPY: Record<Audience, Copy> = {
  adhd: {
    hero: {
      kicker: 'The desktop assistant built for ADHD brains',
      headline: { lead: 'Built for ', mark: 'ADHD brains', tail: ' that lose track of time.' },
      short: 'Akyu is a tiny ghost that sits on your Windows desktop while you study or work. It talks with you, keeps time in sight and gently brings you back when you drift.',
      sub: 'Akyu is a tiny ghost that lives on your screen. Tell it your day out loud and it plans it. It keeps time where you can see it, gently brings you back when you drift, and tidies your messages in any app.',
    },
    familiar: {
      title: 'Sound familiar?',
      soft: 'Akyu was made for exactly this.',
      lede: "Plans that fall apart, tasks that won't start, messages that take forever. Akyu takes the managing off your plate and works with an ADHD brain instead of against it.",
      fine: 'Akyu is a productivity tool, not a treatment for ADHD. Plenty of people without a diagnosis lose time too.',
      recap: 'Sound familiar?',
    },
    plan: {
      title: 'Tell it your day. Get a calm, timed plan, and a new one when it slips.',
      lede: 'Say or type what today holds. Akyu fits it around your fixed events and deadlines, puts the first step first, and shows you the plan before anything changes.',
    },
    nudge: {
      title: 'Drift off? Akyu notices, kindly.',
      lede: 'During a focus session, Akyu checks whether the window in front fits your task. Wander for a few minutes and it simply asks. Two buttons, same size. Neither is the wrong answer.',
    },
    faq: {
      otherQuestion: 'Is Akyu a treatment for ADHD?',
      otherAnswer:
        'No. Akyu is a personal assistant that helps you plan, follow through and stay aware of time, built for ADHD brains. It is not a medical device, and it does not diagnose or treat anything.',
    },
    pages: {
      aboutHeadline: { lead: 'A personal assistant for time and focus, ', mark: 'built for ADHD brains' },
      aboutAside:
        'Akyu is a productivity tool. It is not a medical device, and it does not diagnose or treat anything.',
      termsMedical:
        'Akyu is built for ADHD brains and time blindness, but it is a productivity tool. It is not a medical device, and it does not diagnose, treat or cure anything. Nothing on this site is medical advice.',
      privacyAlways:
        'To notice drift, Akyu reads the name of the app you have in front and the title of its window. In a browser, that title usually includes the name of the page you are on. These go into an activity log that is stored only on your PC.',
    },
  },
  productivity: {
    hero: {
      kicker: 'An AI assistant for the workday you actually have',
      headline: { lead: "You don't need another productivity system. You need ", mark: 'an assistant', tail: '.' },
      short: 'Akyu is a tiny ghost that sits on your Windows desktop while you work. It talks with you, keeps time in sight and checks in when you lose the thread.',
      sub: 'Akyu is a tiny ghost that lives on your screen. Tell it your day out loud and it builds the plan. It keeps time visible, checks in when you lose the thread, and polishes your messages in any app.',
    },
    familiar: {
      title: 'Sound like your week?',
      soft: 'Akyu is built for exactly this.',
      lede: 'Plans that fall apart, tasks that stall, messages that take forever. Akyu is an AI assistant that takes the managing off your plate and keeps your day moving instead of fighting it.',
      fine: 'Akyu is a productivity tool, not another system to maintain. If it does not save you time, it is not doing its job.',
      recap: 'Sound like your week?',
    },
    plan: {
      title: 'Tell it your day. Get a timed plan, and a new one when things change.',
      lede: 'Say or type what today holds. Akyu fits it around your meetings and deadlines, puts the first step first, and shows you the plan before anything changes.',
    },
    nudge: {
      title: 'Lose the thread? Akyu checks in.',
      lede: 'During a focus session, Akyu checks whether the window in front fits your task. Wander for a few minutes and it simply asks. Two buttons, same size. No nagging.',
    },
    faq: {
      otherQuestion: 'Is Akyu just another productivity app?',
      otherAnswer:
        'No. There is nothing to set up and nothing to maintain. Akyu builds your plan from a sentence you say, then stays beside you while you do the work.',
    },
    pages: {
      aboutHeadline: { lead: 'A personal assistant for time and focus, ', mark: 'built to keep your day moving' },
      aboutAside:
        'Akyu is a productivity tool. It is not a medical device, and it does not diagnose or treat anything.',
      termsMedical:
        'Akyu is a focus and time-management tool. It is not a medical device, and it does not diagnose, treat or cure anything. Nothing on this site is medical advice.',
      privacyAlways:
        'To notice when you switch tasks, Akyu reads the name of the app you have in front and the title of its window. In a browser, that title usually includes the name of the page you are on. These go into an activity log that is stored only on your PC.',
    },
  },
}

/** The words for this page view. */
export function copy(): Copy {
  return COPY[audience()]
}
