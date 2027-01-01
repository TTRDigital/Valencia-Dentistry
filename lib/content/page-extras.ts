import type { SiteImage } from "../types.ts";
import { CLIENT } from "../clientPhotos.ts";

/*
 * What the TTR OS page template (components/ContentPageView.tsx, TTR-3659) shows besides the page's own text:
 * the practice's own photos, Dr. Lavi as the site already presents him (content/people.json), and real Google
 * reviews of Dr. Lavi's practice, word for word (synced by TTR OS, Nov to Dec 2026; all 5 stars). Reviews that
 * name the former dentist are left out. No new claims.
 */

export const DOCTOR = {
  name: "Dr. Nuriel Lavi, DDS",
  role: "Dentist and practice owner",
  href: "/about/",
  photo: CLIENT.drHeadshot,
  portrait: CLIENT.drLoupes,
  /** content/people.json, first two lines. */
  bio: [
    "Dr. Lavi's dentistry is renowned for its excellence in both clinical care and patient management. With a wealth of experience, Beverly Hills training and a passion for precision, Dr. Lavi delivers exceptional dental treatments tailored to each patient's unique needs.",
    "Beyond technical expertise, Dr. Lavi's warm demeanor and attentive approach to patient care foster a sense of trust and comfort.",
  ],
  /** content/people.json highlights. */
  highlights: ["Beverly Hills trained", "Modern technology in a clean, comfortable office", "3D CBCT imaging and guided implant planning", "Now seeing new patients on Wednesdays"],
};

/** The office, in the order the sections use them (no before and after photos: those stay on cosmetic pages). */
export const SECTION_PHOTOS: SiteImage[] = [CLIENT.treatmentRoom, CLIENT.reception, CLIENT.operatoryRoomA, CLIENT.hallwayFrontDesk, CLIENT.treatmentRoomDoors, CLIENT.hallwayXray];

export type Review = { name: string; text: string; topics: string[] };

/** Real Google reviews, word for word. `topics` match words in a page's title or address. */
export const REVIEWS: Review[] = [
  { name: "Shantel Yaghoobian", topics: ["veneer", "cosmetic"], text: "I had such a great experience with Dr. Lavi and his staff! I came in for a veneers consultation and he took his time explaining everything and going over my options. Everyone was so friendly and made me feel super comfortable. So happy I found this office! Highly recommend!!! Thank you!!" },
  { name: "Karina Tovar", topics: ["veneer", "cosmetic"], text: "Dr. Lavi and the staff are amazing anyone looking for a new dentist in Valencia highly recommend. Very happy with my new veneers." },
  { name: "Michael Davidson", topics: ["extraction", "implant", "surgery", "abutment", "arch"], text: "I had a great experience with Dr. Lavi at Valencia Dentistry! I was a little nervous about getting a tooth extracted, but Dr. Lavi made the entire procedure completely painless. His professionalism, gentle approach, and attention to patient comfort truly stood out. The entire staff was friendly and welcoming, making the experience even better. I highly recommend Dr. Lavi to anyone looking for a skilled, caring, and trustworthy dentist!" },
  { name: "Brandon Moghimi", topics: ["implant", "restorative", "abutment", "arch", "crown"], text: "Dr. Lavi saved my teeth, and I can’t thank him enough. It’s hard to put into words how much of a relief that was and how grateful I am for the care he gave me. I’d recommend him to anyone looking for a dentist they can trust. God bless you, Dr. Lavi!" },
  { name: "Alexis Hickman", topics: ["invisalign", "aligner", "orthodont"], text: "Such a great dental office in Valencia! I came in for an Invisalign consultation and was really impressed with Dr. Lavi and the entire team. Everyone was professional, welcoming, and helpful. The office is beautiful and the experience was excellent! Highly recommend!" },
  { name: "Alex Daneshgar", topics: ["anxiety", "sedation", "nervous"], text: "I had a great experience with Dr. Lavi and his team! I've always had dental anxiety, so going to the dentist has never been easy for me. Dr. Lavi was incredibly patient and understanding, took the time to explain everything, and made sure I felt comfortable throughout the entire visit. The staff was also very friendly and welcoming, which made the whole experience that much better. I'm really glad I found Dr. Lavi and would definitely recommend him to anyone looking for a great dentist!" },
  { name: "Cynthia Seryani", topics: [], text: "I’ve been a patient of Dr. Lavi for over 4 years, and I couldn’t recommend him and his office more! Dr. Lavi is an excellent dentist who is extremely knowledgeable, trustworthy, and genuinely cares about his patients. His work is consistently outstanding, and the entire staff is always welcoming, professional, and accommodating. It’s hard to find a dental office where you feel this comfortable and confident in the care you receive. Truly a wonderful dentist and team!" },
  { name: "Joel Yadidian", topics: [], text: "I had a great experience with Dr. Lavi! He was professional, knowledgeable, and genuinely caring. He took the time to explain everything clearly, made sure I was comfortable throughout the visit, and made the entire experience easy and stress-free. The staff was also friendly and welcoming. I highly recommend Dr. Lavi to anyone looking for a great dentist!" },
];

/** n reviews for a page: those on its subject first, then the general ones, in list order. */
export function reviewsFor(page: { title: string; slug: string }, n = 3): Review[] {
  const text = `${page.title} ${page.slug}`.toLowerCase();
  const on = REVIEWS.filter((r) => r.topics.some((t) => text.includes(t)));
  const rest = REVIEWS.filter((r) => !on.includes(r) && !r.topics.length);
  const more = REVIEWS.filter((r) => !on.includes(r) && !rest.includes(r));
  return [...on, ...rest, ...more].slice(0, n);
}

/** Headings as anchors for the guide menu. */
export const anchorOf = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "section";

/**
 * The short lines right after a paragraph ending in ":" ("Here are some you might want to ask:") read as a list,
 * when there are two or more of them. A last line that sums up a list of three or more stays a paragraph: a long one,
 * or a sentence that closes a list of questions.
 * Words are not changed; only how the lines are shown.
 */
export function listify<B extends { t: string; children?: unknown[] }>(blocks: B[], text: (b: B) => string): (B | { t: "list"; ordered: false; items: unknown[][] })[] {
  const out: (B | { t: "list"; ordered: false; items: unknown[][] })[] = [];
  const isItem = (b: B) => b.t === "paragraph" && text(b).trim().length <= 220 && !text(b).trim().endsWith(":");
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    out.push(b);
    if (b.t !== "paragraph" || !text(b).trim().endsWith(":")) continue;
    let j = i + 1;
    while (j < blocks.length && isItem(blocks[j])) j++;
    let items = blocks.slice(i + 1, j);
    const closing = text(items[items.length - 1] ?? b).trim();
    const afterQuestions = !closing.endsWith("?") && items.slice(0, -1).every((x) => text(x).trim().endsWith("?"));
    if (j === blocks.length && items.length >= 3 && (closing.length > 90 || afterQuestions)) items = items.slice(0, -1);
    if (items.length >= 2) {
      out.push({ t: "list", ordered: false, items: items.map((x) => x.children ?? []) });
      i += items.length;
    }
  }
  return out;
}
