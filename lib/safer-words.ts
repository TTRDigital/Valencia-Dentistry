/**
 * What to do in an emergency: trouble breathing means 911, and difficulty swallowing, swelling with fever or severe
 * bleeding means the nearest emergency room first. The practice's emergency page already sent all of these to the
 * emergency room; the articles on recovery after surgery sent patients to the office instead.
 *
 * Sanity may hold its own copy of a page's text and wins over content/, and both copies start out with the old lines. So
 * the words below are put in place of the old ones on whatever a page reads (local.ts and sanity.ts in lib/content).
 * They match only the exact old text at that one address, so an editor's new wording in /cms is left alone. A list
 * changes as a whole, together with the lines above it: a page never drops a warning without saying what to do instead.
 * Once a line is right in both copies, its entry here can go.
 */
const CALL_911 = "**Trouble breathing:** call 911.";
const FIRST = `${CALL_911}\n\n**Difficulty swallowing, swelling with fever, or severe bleeding that you can't control:** go to the nearest emergency room first, then call us.`;
const FIRST_IN_SHORT = "Trouble breathing: call 911. Difficulty swallowing, swelling with fever, or severe bleeding that you can't control: go to the emergency room first.";
const CANT_REACH_US = "If you can't reach us, go to the nearest emergency room.";
const CANT_REACH_US_IN_SHORT = "If you can't reach us about bleeding or swelling, go to the nearest emergency room.";

export const SAFER_WORDS: Readonly<Record<string, readonly (readonly [old: string, now: string])[]>> = {
  "/is-tooth-extraction-painful/": [
    [
      "Pain that worsens after 72 hours, fever, heavy bleeding or a foul taste are reasons to call the office right away.",
      `${FIRST_IN_SHORT} Pain that worsens after 72 hours, fever without swelling, or a foul taste are reasons to call the office right away.`,
    ],
    [
      `Call right away if you notice any of the following:

- Pain that increases after 72 hours instead of improving
- Heavy bleeding that soaks through gauze every 30 to 60 minutes
- Fever above 100.4°F (38°C) or swelling that worsens quickly
- A foul taste or drainage from the socket
- Difficulty breathing or swallowing`,
      `${FIRST}

Call us right away if you notice any of the following:

- Pain that increases after 72 hours instead of improving
- Bleeding that soaks through gauze every 30 to 60 minutes. ${CANT_REACH_US}
- Swelling that worsens quickly, even without a fever. ${CANT_REACH_US}
- Fever above 100.4°F (38°C) without swelling
- A foul taste or drainage from the socket`,
    ],
    [
      "Call the office rather than extending antibiotics on your own.",
      "If the swelling comes with a fever or difficulty swallowing, go to the nearest emergency room first. Otherwise, call the office rather than extending antibiotics on your own.",
    ],
  ],

  "/do-dental-implants-hurt-recovery-pain-healing-guide/": [
    [
      "Pain that increases after 72 hours, fever, drainage or persistent numbness are reasons to call the office.",
      `${FIRST_IN_SHORT} Pain that increases after 72 hours, fever without swelling, drainage or persistent numbness are reasons to call the office.`,
    ],
    [
      `Call the office if you notice:

- Pain that increases after 72 hours instead of improving
- Uncontrolled swelling, fever or drainage from the site
- Difficulty breathing or swallowing (rare, and urgent)
- Persistent numbness`,
      `Some signs are rare, and urgent.

${FIRST}

Call the office if you notice:

- Pain that increases after 72 hours instead of improving
- Uncontrolled swelling, even without a fever. ${CANT_REACH_US}
- Fever without swelling, or drainage from the site
- Persistent numbness`,
    ],
  ],

  "/tooth-extraction-healing-diet-guide/": [
    [
      "Increasing pain after 48 to 72 hours, pus, a foul taste or fever are reasons to call the office promptly.",
      `${FIRST_IN_SHORT} Increasing pain after 48 to 72 hours, pus, a foul taste, or fever without swelling are reasons to call the office promptly.`,
    ],
    [
      `Call if you notice:

- Increasing or severe pain after 48 to 72 hours, especially if it radiates to the ear
- A foul taste, pus in the socket, or dark material that does not clear with gentle rinsing
- Fever, uncontrolled bleeding or difficulty breathing
- Swelling that gets worse after the first 72 hours`,
      `Some signs can't wait.

${FIRST}

Call us if you notice:

- Increasing or severe pain after 48 to 72 hours, especially if it radiates to the ear
- A foul taste, pus in the socket, or dark material that does not clear with gentle rinsing
- Fever without swelling
- Bleeding that soaks through gauze every 30 to 60 minutes. ${CANT_REACH_US}
- Swelling that gets worse after the first 72 hours, even without a fever. ${CANT_REACH_US}`,
    ],
    [
      "Call for red flags such as increasing pain, pus or fever.",
      "Call for red flags such as increasing pain, pus, or fever without swelling, and go to the nearest emergency room first for swelling with fever.",
    ],
  ],

  "/best-foods-after-dental-implant-surgery/": [
    [
      "Call the office for bleeding that persists past 24 hours, uncontrolled pain, fever above 100.4 F or swelling that worsens after 48 to 72 hours.",
      `${FIRST_IN_SHORT} Call the office for bleeding that persists past 24 hours, uncontrolled pain, fever above 100.4 F without swelling, or swelling that worsens after 48 to 72 hours. ${CANT_REACH_US_IN_SHORT}`,
    ],
    [
      `Contact us right away if you notice any of the following:

- Persistent or increasing bleeding after 24 hours
- Severe pain that medication does not control
- Fever above 100.4 F (38 C) or other signs of infection
- Swelling that worsens after 48 to 72 hours, or any difficulty breathing`,
      `${FIRST}

Call us right away if you notice any of the following:

- Persistent or increasing bleeding after 24 hours. ${CANT_REACH_US}
- Severe pain that medication does not control
- Fever above 100.4 F (38 C) without swelling, or other signs of infection
- Swelling that worsens after 48 to 72 hours, even without a fever. ${CANT_REACH_US}`,
    ],
  ],

  "/all-on-x-recovery-timeline/": [
    [
      "Fever, spreading redness, bleeding that soaks through gauze, or a loose implant are reasons to call the office right away.",
      `${FIRST_IN_SHORT} Fever without swelling, spreading redness, bleeding that soaks through gauze, or a loose implant are reasons to call the office right away. ${CANT_REACH_US_IN_SHORT}`,
    ],
    [
      "Swelling peaks around days 2 to 4. Light oozing is common for the first 48 hours. Bleeding that soaks through several gauze pads, or that restarts after a calm day, needs clinical attention. Some patients notice a dark clot or sloughing tissue between days 3 and 10; this is often part of normal healing but should be checked if it comes with increasing pain or fever. High fever, spreading redness or a bad taste that suggests infection are reasons to call right away.",
      `${FIRST}

Swelling peaks around days 2 to 4. Light oozing is common for the first 48 hours. Bleeding that soaks through several gauze pads, or that restarts after a calm day, needs clinical attention: call us right away. ${CANT_REACH_US} Some patients notice a dark clot or sloughing tissue between days 3 and 10; this is often part of normal healing but should be checked if it comes with increasing pain or fever. High fever without swelling, spreading redness or a bad taste that suggests infection are reasons to call right away.`,
    ],
    ["Seek care promptly for a fever above 101.5 F,", `${FIRST_IN_SHORT} Also seek care promptly for a fever above 101.5 F,`],
  ],

  "/emergency-dental/": [
    [
      "Facial swelling can become serious. Call us right away; if you have trouble breathing, go to the ER.",
      "Facial swelling can become serious. If you have trouble breathing, call 911. With a fever or difficulty swallowing, go to the nearest emergency room first. Otherwise, call us right away; if you can't reach us, go to the emergency room.",
    ],
    [
      "**Swelling with fever, or difficulty breathing or swallowing:** go to the nearest emergency room first, then call us.",
      `${CALL_911}\n\n**Swelling with fever, or difficulty swallowing:** go to the nearest emergency room first, then call us.`,
    ],
    [
      "Call the office and follow the instructions on the message. For swelling that affects breathing or swallowing, severe bleeding or facial trauma, go to the nearest emergency room first.",
      "If you have trouble breathing, call 911. For difficulty swallowing, swelling with fever, severe bleeding or facial trauma, go to the nearest emergency room first. For anything else, call the office and follow the instructions on the message.",
    ],
  ],

  "/contact/": [
    [
      "For emergencies, please phone the office directly.",
      "For dental emergencies, please phone the office directly. If you have trouble breathing, call 911. For difficulty swallowing, swelling with fever, or severe bleeding that you can't control, go to the nearest emergency room first.",
    ],
  ],
};

function reword(value: unknown, pairs: (typeof SAFER_WORDS)[string]): unknown {
  if (typeof value === "string") return pairs.reduce((text, [old, now]) => text.replaceAll(old, now), value);
  if (Array.isArray(value)) return value.map((v) => reword(v, pairs));
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, reword(v, pairs)]));
}

/** The page or article with the safer words for its address; any other comes back as it is. */
export function withSaferWords<T>(doc: T): T {
  const pairs = SAFER_WORDS[(doc as { path?: string }).path ?? ""];
  return pairs ? (reword(doc, pairs) as T) : doc;
}
