/**
 * Text that ended up on a page by mistake when the previous website was copied: steps of another treatment, raw
 * formatting signs, table cells in the wrong rows, slips of the pen.
 *
 * Sanity may hold its own copy of a page's text and wins over content/, and both copies start out with these lines. So the
 * fixes below run on whatever the page reads (collection() in lib/content/index.ts). They match only the exact old text
 * on that one page, so an editor's new wording in /cms is left alone. No fix adds a fact: each one takes something out,
 * or puts the page's own words in order. Once a line is right in both copies, its fix here can go.
 */
type Fix = {
  /** Part of a text → what stands there instead ("" takes it out). */
  reword?: readonly (readonly [old: string, now: string])[];
  /** List items that go: the item itself, or the text of a titled one. */
  remove?: readonly string[];
  /** Tables whose cells are all there, but in the wrong rows: the same cells in the right ones. */
  tables?: readonly (readonly (readonly string[])[])[];
};

export const FIXES: Readonly<Record<string, Fix>> = {
  "/services/dental-crowns/": {
    reword: [
      ["We make your tooth implant process as smooth", "We make your dental crown process as smooth"],
      ["#### Cracked or Broken Teeth", "Cracked or broken teeth"],
      ["#### Severely Worn-Down Teeth", "Severely worn-down teeth"],
      ["#### Large Fillings", "Large fillings"],
      ["#### Root Canal–Treated Teeth", "Root canal–treated teeth"],
    ],
    remove: [
      // Benefits, listed among the patients "who have" something
      "Improved comfort and chewing function",
      "Stronger, more stable teeth",
      "Natural-looking results that boost your confidence",
      "Better speech and bite alignment",
      "Protection against future dental problems",
      "Restored facial balance and symmetry",
      // The list's own heading, as its first item
      "Before Treatment",
    ],
  },

  "/services/cosmetic-dentistry/teeth-whitening/": {
    remove: [
      // Step 4, from the veneers page
      "Ready to enhance your smile with natural-looking veneers? At Valencia Dentistry, we’re here to guide you every step of the way with personalized care, advanced technology, and results that speak for themselves. Whether you’re just exploring your options or ready to get started, we’re here to help you smile with confidence. Discover the difference that expertly crafted veneers in Santa Clarita can make.",
    ],
    tables: [
      [
        ["Whitening Option", "Best For", "Treatment Time", "Results Timeline", "Includes"],
        ["In-Office Whitening", "Quick, dramatic results", "~1 Hour", "Immediate", "Professional application, high-concentration gel"],
        ["Take-Home Trays", "Flexible, gradual whitening", "30–60 min/day for 1–2 weeks", "7–14 days", "Custom trays, professional gel"],
        ["Combo Whitening Plan", "Long-term results & maintenance", "In-office + at-home use", "Immediate + lasting", "In-office boost + take-home kit"],
      ],
    ],
  },

  "/services/restorative-dentistry/dental-bridges/": {
    reword: [
      // No chart follows: it is further down, under its own title
      [" The chart below highlights the main types of dental bridges and what makes each one distinct.", ""],
      ["For many patients searching for dental bridges near me, this treatment", "For many patients, this treatment"],
    ],
    remove: [
      // The five steps of the Invisalign page
      "We start with a quick, mess-free scan using our iTero scanner to create a high-resolution, interactive map of your smile—no traditional impressions needed.",
      "Your treatment plan is carefully designed to guide your teeth into better alignment using a set of BPA-free plastic aligners made specifically for your mouth.",
      "Wear your aligners 20–22 hours a day, removing them only to eat, brush, and floss. You’ll enjoy the flexibility to maintain your normal diet and hygiene routine—something traditional metal braces can’t offer.",
      "We’ll schedule regular check-ins to ensure your teeth are tracking correctly. As your smile improves, you’ll switch to a new set of aligners every 1–2 weeks.",
      "Most patients complete their clear aligner treatment within 6 to 18 months, depending on the level of correction needed. The result? A straighter, healthier-looking smile with minimal disruption to your lifestyle.",
    ],
    tables: [
      [
        ["Type of Bridge", "Support Method", "Best For", "Advantages"],
        ["Traditional Bridge", "Crowns on both teeth next to the gap", "Replacing one or more teeth between healthy natural teeth", "Strong and durable"],
        ["Cantilever Bridge", "Crown on one adjacent tooth", "Cases where only one tooth is next to the gap", "Less tooth preparation than traditional bridge"],
        ["Maryland Bridge", "Metal or porcelain framework bonded to the back of teeth", "Front teeth replacement with minimal tooth preparation", "Conservative, minimal impact on natural teeth"],
        ["Implant-Supported Bridge", "Anchored to dental implants placed in the jawbone", "Patients missing multiple teeth or needing extra stability", "Most stable and long-lasting option"],
      ],
    ],
  },

  // An FAQ answer is plain text, so a link in it shows its signs
  "/dental-implants-cost/": { reword: [["[Valencia implant cost guide](/dental-implants-valencia-cost-guide/)", "Valencia implant cost guide"]] },
  "/candidate-for-dental-implants/": { reword: [["you see his at every visit", "you see him at every visit"]] },
  "/dental-implants-for-seniors-safety-success/": { reword: [["you see his at every visit", "you see him at every visit"]] },

  "/services/cosmetic-dentistry/veneers/": { reword: [["smile. at Valencia Dentistry, our team", "smile. At Valencia Dentistry, our team"]] },
  "/services/oral-surgery/all-on-4-implants/": { reword: [["jaw. at Valencia Dentistry, our team", "jaw. At Valencia Dentistry, our team"]] },
  "/tmj-treatments/": { reword: [["Have you been searching for TMJ treatment near me? ", ""]] },
  "/services/": { reword: [["Not every service needs its own page. ", ""]] },
  "/terms-and-services/": { reword: [["please refer to our Privacy Policy at: [our Privacy Policy](/privacy-policy/)", "please refer to [our Privacy Policy](/privacy-policy/)."]] },
};

const isTable = (v: unknown[]): v is string[][] => v.length > 0 && v.every((row) => Array.isArray(row) && row.every((cell) => typeof cell === "string"));
const cells = (rows: readonly (readonly string[])[]) => rows.flat().sort().join("\n");

function edit(value: unknown, fix: Fix): unknown {
  if (typeof value === "string") return (fix.reword ?? []).reduce((text, [old, now]) => text.replaceAll(old, now), value);
  if (Array.isArray(value)) {
    if (isTable(value)) return fix.tables?.find((t) => cells(t) === cells(value)) ?? value;
    const goes = (item: unknown) => fix.remove?.includes((typeof item === "string" ? item : (item as { text?: string } | null)?.text) ?? "");
    return value.filter((item) => !goes(item)).map((item) => edit(item, fix));
  }
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, edit(v, fix)]));
}

/** The page, post or service with the fixes for its address applied; any other comes back as it is. */
export function withoutLeftovers<T>(doc: T): T {
  const fix = FIXES[(doc as { path?: string }).path ?? ""];
  return fix ? (edit(doc, fix) as T) : doc;
}

/**
 * The pages whose intro runs on after announcing its list ("Common causes include: At our office, we …"), so that the
 * list stands one paragraph too low. Only pages where the whole list belongs to that colon: on holistic dentistry, for
 * one, it holds principles and treatments together, so its text stays as it is.
 */
export const LIST_AFTER_COLON: readonly string[] = ["/tmj-treatments/", "/services/cosmetic-dentistry/", "/services/cosmetic-dentistry/teeth-whitening/"];

/** The intro of a service in two parts, so that the list can stand right after the colon. On any other page it comes back whole. */
export function splitAtList({ path, understanding: { intro, bullets } }: { path: string; understanding: { intro?: string | null; bullets?: string[] | null } }): [before: string, after: string] {
  const text = intro ?? "";
  const m = LIST_AFTER_COLON.includes(path) && bullets?.length ? /^([^:]*:) (?=[A-Z])/.exec(text) : null;
  return m ? [m[1], text.slice(m[0].length)] : [text, ""];
}
