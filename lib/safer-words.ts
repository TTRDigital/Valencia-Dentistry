/**
 * What to do in an emergency: trouble breathing means 911, and difficulty swallowing, swelling with fever, swelling that
 * spreads to the eye or neck or severe bleeding means the nearest emergency room first. The practice's emergency page
 * already sent most of these to the emergency room; the articles on recovery after surgery sent patients to the office.
 *
 * Sanity may hold its own copy of a page's text and wins over content/, and both copies start out with the old lines. So
 * the words below are put in place of the old ones on whatever a page reads (local.ts and sanity.ts in lib/content).
 * They match only the exact old text at that one address, so an editor's new wording in /cms is left alone. A list
 * changes as a whole, together with the lines above it: a page never drops a warning without saying what to do instead.
 * Once a line is right in both copies, its entry here can go.
 */
const CALL_911 = "**Trouble breathing:** call 911.";
const FIRST = `${CALL_911}

**Go to the nearest emergency room first, then call us, if you have:**

- Difficulty swallowing
- Swelling with a fever above 100.4°F (38°C)
- Swelling that spreads to your eye or neck
- Severe bleeding that doesn't slow when you bite firmly on gauze`;
const FIRST_IN_SHORT = "Trouble breathing: call 911. Go to the nearest emergency room first for difficulty swallowing, swelling with a fever above 100.4°F (38°C), swelling that spreads to your eye or neck, or severe bleeding that doesn't slow with firm pressure.";
/**
 * The same, for the articles on bone grafts and on deciding about an extraction. Chills count like a fever, which pain
 * relievers can hide. "Such as" biting on gauze, because bone may come from the chin or the hip.
 */
const FIRST_WITH_CHILLS = `${CALL_911}

**Go to the nearest emergency room first, then call us, if you have:**

- Difficulty swallowing
- Swelling with a fever above 100.4°F (38°C)
- Swelling with chills, with or without a fever
- Swelling that spreads to your eye or neck
- Severe bleeding that doesn't slow with firm pressure, such as biting on gauze

If you can't get there safely, call 911.`;
const FIRST_WITH_CHILLS_IN_SHORT = "Trouble breathing: call 911. Go to the nearest emergency room first for difficulty swallowing, swelling with chills or a fever above 100.4°F (38°C), swelling that spreads to your eye or neck, or severe bleeding that doesn't slow with firm pressure. If you can't get there safely, call 911.";
const CANT_REACH_US = "If you can't reach us right away, go to the nearest emergency room.";
const CANT_REACH_US_IN_SHORT = "If you can't reach us right away about bleeding or swelling, go to the nearest emergency room.";

export const SAFER_WORDS: Readonly<Record<string, readonly (readonly [old: string, now: string])[]>> = {
  "/is-tooth-extraction-painful/": [
    [
      "Pain that worsens after 72 hours, fever, heavy bleeding or a foul taste are reasons to call the office right away.",
      `${FIRST_IN_SHORT} Pain that worsens after 72 hours, swelling that worsens quickly, bleeding that soaks through gauze, fever without swelling, or a foul taste are reasons to call the office right away. ${CANT_REACH_US_IN_SHORT}`,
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
      "If you have trouble breathing, call 911. If the swelling comes with a fever above 100.4°F (38°C) or difficulty swallowing, or spreads to your eye or neck, go to the nearest emergency room first. Otherwise, call the office rather than extending antibiotics on your own.",
    ],
  ],

  "/do-dental-implants-hurt-recovery-pain-healing-guide/": [
    [
      "Pain that increases after 72 hours, fever, drainage or persistent numbness are reasons to call the office.",
      `${FIRST_IN_SHORT} Pain that increases after 72 hours, swelling that worsens quickly, bleeding that soaks through gauze, fever without swelling, drainage or persistent numbness are reasons to call the office. ${CANT_REACH_US_IN_SHORT}`,
    ],
    [
      `Call the office if you notice:

- Pain that increases after 72 hours instead of improving
- Uncontrolled swelling, fever or drainage from the site
- Difficulty breathing or swallowing (rare, and urgent)
- Persistent numbness`,
      `Some signs are rare, and urgent.

${FIRST}

Call the office right away if you notice:

- Pain that increases after 72 hours instead of improving
- Bleeding that soaks through gauze every 30 to 60 minutes. ${CANT_REACH_US}
- Swelling that worsens quickly, or is still growing after 72 hours, even without a fever. ${CANT_REACH_US}
- Fever without swelling, or drainage from the site
- Persistent numbness`,
    ],
  ],

  "/tooth-extraction-healing-diet-guide/": [
    [
      "Increasing pain after 48 to 72 hours, pus, a foul taste or fever are reasons to call the office promptly.",
      `${FIRST_IN_SHORT} Increasing pain after 48 to 72 hours, swelling that worsens quickly, bleeding that soaks through gauze, pus, a foul taste, or fever without swelling are reasons to call the office promptly. ${CANT_REACH_US_IN_SHORT}`,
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
- Swelling that worsens quickly, or gets worse after the first 72 hours, even without a fever. ${CANT_REACH_US}`,
    ],
    [
      "Call for red flags such as increasing pain, pus or fever.",
      "Call for red flags such as increasing pain, pus, or fever without swelling. The signs that need 911 or the emergency room are listed above.",
    ],
  ],

  "/best-foods-after-dental-implant-surgery/": [
    [
      "Call the office for bleeding that persists past 24 hours, uncontrolled pain, fever above 100.4 F or swelling that worsens after 48 to 72 hours.",
      `${FIRST_IN_SHORT} Call the office for bleeding that soaks through gauze or persists past 24 hours, uncontrolled pain, fever above 100.4 F without swelling, or swelling that worsens quickly or after 48 to 72 hours. ${CANT_REACH_US_IN_SHORT}`,
    ],
    [
      `Contact us right away if you notice any of the following:

- Persistent or increasing bleeding after 24 hours
- Severe pain that medication does not control
- Fever above 100.4 F (38 C) or other signs of infection
- Swelling that worsens after 48 to 72 hours, or any difficulty breathing`,
      `${FIRST}

Call us right away if you notice any of the following:

- Bleeding that soaks through gauze every 30 to 60 minutes, or that persists or increases after 24 hours. ${CANT_REACH_US}
- Severe pain that medication does not control
- Fever above 100.4 F (38 C) without swelling, or other signs of infection
- Swelling that worsens quickly, or gets worse after 48 to 72 hours, even without a fever. ${CANT_REACH_US}`,
    ],
  ],

  "/all-on-x-recovery-timeline/": [
    [
      "Fever, spreading redness, bleeding that soaks through gauze, or a loose implant are reasons to call the office right away.",
      `${FIRST_IN_SHORT} Swelling that worsens quickly or keeps growing after day 4, fever without swelling, spreading redness, bleeding that soaks through gauze, or a loose implant are reasons to call the office right away. ${CANT_REACH_US_IN_SHORT}`,
    ],
    [
      "Swelling peaks around days 2 to 4. Light oozing is common for the first 48 hours. Bleeding that soaks through several gauze pads, or that restarts after a calm day, needs clinical attention. Some patients notice a dark clot or sloughing tissue between days 3 and 10; this is often part of normal healing but should be checked if it comes with increasing pain or fever. High fever, spreading redness or a bad taste that suggests infection are reasons to call right away.",
      `${FIRST}

Swelling peaks around days 2 to 4. If it worsens quickly, or keeps growing after day 4, call us right away, even without a fever. ${CANT_REACH_US}

Light oozing is common for the first 48 hours. Bleeding that soaks through several gauze pads, or that restarts after a calm day, needs clinical attention: call us right away. ${CANT_REACH_US}

Some patients notice a dark clot or sloughing tissue between days 3 and 10; this is often part of normal healing but should be checked if it comes with increasing pain or fever. High fever without swelling, spreading redness or a bad taste that suggests infection are reasons to call right away.`,
    ],
    ["Seek care promptly for a fever above 101.5 F,", `${FIRST_IN_SHORT} Also seek care promptly for swelling that worsens quickly or keeps growing after day 4, a fever above 101.5 F even without swelling,`],
  ],

  "/bone-grafting-for-dental-implants-guide/": [
    [
      "Increasing pain after 72 hours, spreading swelling, fever, drainage or visible graft material are reasons to contact the office immediately.",
      `${FIRST_WITH_CHILLS_IN_SHORT} Increasing pain after 72 hours, swelling that worsens quickly or keeps spreading, bleeding that soaks through gauze, drainage, visible graft material, or fever or chills without swelling are reasons to contact the office immediately. ${CANT_REACH_US_IN_SHORT}`,
    ],
    [
      "If graft material becomes visible, or you develop increasing pain, swelling, fever or drainage, contact the office immediately. Early intervention prevents bigger problems.",
      `Some signs can't wait.

${FIRST_WITH_CHILLS}

Contact the office immediately if you notice:

- Graft material that becomes visible
- Pain that increases after 72 hours instead of improving
- Swelling that worsens quickly, keeps spreading, or is still growing after 72 hours, even without a fever. ${CANT_REACH_US}
- Bleeding that soaks through gauze every 30 to 60 minutes. ${CANT_REACH_US}
- Fever or chills without swelling, or drainage from the site

Early intervention prevents bigger problems.`,
    ],
    [
      "Increasing pain, fever or visible graft material should be reported promptly.",
      `${FIRST_WITH_CHILLS_IN_SHORT} Contact the office immediately about pain that increases after 72 hours, swelling that worsens quickly or is still growing after 72 hours, bleeding that soaks through gauze, visible graft material, or fever or chills without swelling. ${CANT_REACH_US_IN_SHORT}`,
    ],
    [
      "Warning signs include pain that increases after the first 72 hours, spreading swelling, persistent drainage, fever or visible graft material.",
      `Warning signs include pain that increases after the first 72 hours, spreading swelling, drainage, fever, or visible graft material. ${FIRST_WITH_CHILLS_IN_SHORT} For the other warning signs, or bleeding that soaks through gauze, contact the office immediately. ${CANT_REACH_US_IN_SHORT}`,
    ],
  ],

  "/bone-grafting-is-it-painful/": [
    [
      "is common and often manageable, with many patients essentially pain-free within about a week.",
      "is common and often manageable, but call the office so we can check it. Many patients are essentially pain-free within about a week.",
    ],
    [
      "Pain that increases after day four, fever, new drainage or visible graft material can signal infection or exposure and warrant a call.",
      `${FIRST_WITH_CHILLS_IN_SHORT} Pain that increases after 72 hours, swelling that worsens quickly or is still growing after 72 hours, bleeding that soaks through gauze, new drainage, visible graft material, or fever or chills without swelling are reasons to call the office right away. ${CANT_REACH_US_IN_SHORT}`,
    ],
    [
      "If you develop fever, chills, swelling that increases after day four or new drainage, contact the office immediately. These are the signs clinicians use to separate normal healing from a complication.",
      `Some signs can't wait.

${FIRST_WITH_CHILLS}

Contact the office immediately if you notice:

- Pain that increases after 72 hours instead of improving
- Swelling that worsens quickly, or is still growing after 72 hours, even without a fever. ${CANT_REACH_US}
- Bleeding that soaks through gauze every 30 to 60 minutes. ${CANT_REACH_US}
- Fever or chills without swelling
- New drainage, or graft material that becomes visible

These are the signs clinicians use to separate normal healing from a complication.`,
    ],
    [
      "If pain increases after the first week, contact the office, since infection or exposure may be developing.",
      "If pain increases after 72 hours, contact the office right away, since infection or exposure may be developing.",
    ],
    [
      "Warning signs are increasing pain, persistent drainage, fever or visible graft material through the gum.",
      `Warning signs are increasing pain or swelling, new drainage, fever, or graft material that shows through the gum. ${FIRST_WITH_CHILLS_IN_SHORT} For the other warning signs, or bleeding that soaks through gauze, contact the office immediately. ${CANT_REACH_US_IN_SHORT}`,
    ],
  ],

  "/when-is-tooth-extraction-necessary/": [
    [
      "Your dentist should explain the prognosis for both paths.",
      `Ask your dentist about the prognosis for both paths. If your face is swollen, don't wait for an appointment: swelling can become serious. If you have trouble breathing, call 911. If you have difficulty swallowing, or the swelling comes with chills or a fever above 100.4°F (38°C) or spreads to your eye or neck, go to the nearest emergency room first, or call 911 if you can't get there safely. For any other swelling, call us right away. ${CANT_REACH_US}`,
    ],
    [
      "Call if pain increases after the first 72 hours, or if you have increasing swelling, fever, persistent bleeding, or numbness that does not improve. These can indicate infection, dry socket or other complications that need prompt care.",
      `${FIRST_WITH_CHILLS_IN_SHORT} Call us right away if pain increases after the first 72 hours, or if you have swelling that worsens quickly or is still growing after 72 hours, bleeding that soaks through gauze or persists, numbness that does not improve, or fever or chills without swelling. These can indicate infection, dry socket or other complications that need prompt care. ${CANT_REACH_US_IN_SHORT}`,
    ],
  ],

  "/emergency-dental/": [
    [
      "lost crowns and swelling. Your dentist will relieve the pain, then fix the cause.",
      "lost crowns and swelling. Trouble breathing: call 911. Difficulty swallowing, or swelling with a fever: go to the nearest emergency room first. For the rest, your dentist will relieve the pain, then fix the cause.",
    ],
    [
      "Facial swelling can become serious. Call us right away; if you have trouble breathing, go to the ER.",
      "Facial swelling can become serious. If you have trouble breathing, call 911. If the swelling comes with a fever above 100.4°F (38°C) or difficulty swallowing, or spreads to your eye or neck, go to the nearest emergency room first. Otherwise, call us right away; if you can't reach us, go to the emergency room.",
    ],
    [
      "**Swelling with fever, or difficulty breathing or swallowing:** go to the nearest emergency room first, then call us.",
      FIRST,
    ],
    [
      "Call the office and follow the instructions on the message. For swelling that affects breathing or swallowing, severe bleeding or facial trauma, go to the nearest emergency room first.",
      "If you have trouble breathing, call 911. Go to the nearest emergency room first for difficulty swallowing, swelling with a fever above 100.4°F (38°C), swelling that worsens quickly or spreads to your eye or neck, bleeding that is severe or won't stop, or facial trauma. For anything else, call the office and follow the instructions on the message.",
    ],
  ],

  "/contact/": [
    [
      "For emergencies, please phone the office directly.",
      `This form is not for emergencies. ${FIRST_IN_SHORT} For any other dental emergency, please phone the office directly. ${CANT_REACH_US_IN_SHORT}`,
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
