/**
 * Sanity seed script — creates realistic sample course data for the LMS.
 *
 * Prerequisites:
 *   1. Create a Sanity API token with Editor (write) permissions at
 *      https://sanity.io/manage → API → Tokens
 *   2. Add it to .env.local:  SANITY_API_TOKEN=skXXXXXX...
 *
 * Usage:
 *   npm run seed
 *
 * Idempotent — running it twice will not create duplicates (stable seed-* IDs).
 * Modules, lessons, and materials are inline objects within each course document.
 */

import "dotenv/config"
import { createClient } from "@sanity/client"

// ── Client ─────────────────────────────────────────────────────────────────

const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID
const dataset   = process.env.NEXT_PUBLIC_SANITY_DATASET ?? "production"
const token     = process.env.SANITY_API_TOKEN

if (!projectId) throw new Error("Missing NEXT_PUBLIC_SANITY_PROJECT_ID in .env.local")
if (!token)     throw new Error("Missing SANITY_API_TOKEN — create one at sanity.io/manage → API → Tokens")

const client = createClient({
  projectId,
  dataset,
  apiVersion: "2026-06-15",
  token,
  useCdn: false,
})

// ── Portable Text helper ───────────────────────────────────────────────────

let _keyN = 0
function k(prefix = "s") { return `${prefix}-${++_keyN}` }

function block(text: string) {
  return {
    _type: "block" as const,
    _key:  k("blk"),
    style: "normal",
    markDefs: [],
    children: [{ _type: "span" as const, _key: k("spn"), text, marks: [] }],
  }
}

function pt(...lines: string[]) { return lines.map(block) }

// ── Material helpers ───────────────────────────────────────────────────────

function video(id: string, opts: { title: string; url: string; duration?: number; notes?: string }) {
  return {
    _type:    "video" as const,
    _key:     id,
    title:    opts.title,
    url:      opts.url,
    duration: opts.duration,
    isHidden: false,
    ...(opts.notes ? { notes: pt(opts.notes) } : {}),
  }
}

function lesson(id: string, opts: {
  title: string
  description: string
  materials?: ReturnType<typeof video>[]
}) {
  return {
    _type:       "lesson" as const,
    _key:        id,
    title:       opts.title,
    isPublished: true,
    description: pt(opts.description),
    materials:   opts.materials ?? [],
  }
}

function module_(id: string, opts: {
  title: string
  description: string
  lessons: ReturnType<typeof lesson>[]
}) {
  return {
    _type:       "module" as const,
    _key:        id,
    title:       opts.title,
    isPublished: true,
    description: pt(opts.description),
    lessons:     opts.lessons,
  }
}

// ── Categories ─────────────────────────────────────────────────────────────

const CATEGORIES = [
  {
    _id:   "seed-cat-cambridge",
    _type: "courseCategory",
    title: "Cambridge International",
    slug:  { _type: "slug", current: "cambridge-international" },
    description: pt(
      "Courses aligned with Cambridge International Examinations (CIE) syllabuses, " +
      "covering O/L and A/L English Language and Literature.",
    ),
  },
  {
    _id:   "seed-cat-local",
    _type: "courseCategory",
    title: "Local Syllabus",
    slug:  { _type: "slug", current: "local-syllabus" },
    description: pt(
      "Courses following the Sri Lanka National Syllabus for Grades 6–11, " +
      "designed to help students excel in their G.C.E. (O/L) examinations.",
    ),
  },
  {
    _id:   "seed-cat-spoken",
    _type: "courseCategory",
    title: "Spoken English",
    slug:  { _type: "slug", current: "spoken-english" },
    description: pt(
      "Practical English communication courses focusing on fluency, pronunciation, " +
      "and everyday conversational skills for all age groups.",
    ),
  },
]

// ── Courses ────────────────────────────────────────────────────────────────

const COURSES = [

  // ── 1. Cambridge O/L English Language ──────────────────────────────────
  {
    _id:   "seed-course-col",
    _type: "course",
    title: "Cambridge O/L English Language",
    slug:  { _type: "slug", current: "cambridge-ol-english-language" },
    isPublished:      true,
    isFree:           false,
    enrollmentPeriod: 3,
    courseCategory:   { _type: "reference", _ref: "seed-cat-cambridge" },
    description: pt(
      "A comprehensive course covering the full Cambridge O/L English Language syllabus. " +
      "Weekly sessions, past-paper practice, and personalised feedback on written work.",
      "Students gain mastery of grammar, reading comprehension, writing formats, and " +
      "listening skills — everything required to achieve an A or A* in the Cambridge examination.",
    ),
    introVideo: "https://www.youtube.com/watch?v=G2NX_8OOFWQ",
    modules: [
      module_("col-m1", {
        title:       "Grammar Fundamentals",
        description: "Core grammar topics that underpin the Cambridge O/L English Language paper.",
        lessons: [
          lesson("col-m1-l1", {
            title:       "Parts of Speech",
            description: "An in-depth review of all eight parts of speech — nouns, pronouns, verbs, adjectives, adverbs, prepositions, conjunctions, and interjections — with examples drawn from Cambridge past papers.",
            materials: [
              video("col-m1-l1-v1", {
                title:    "Parts of Speech — Full Lesson",
                url:      "https://www.youtube.com/watch?v=rvMLdjYMNRo",
                duration: 18,
                notes:    "Focus on identifying adverbs and prepositions in the sentence-completion questions of Cambridge O/L Paper 1.",
              }),
            ],
          }),
          lesson("col-m1-l2", {
            title:       "Tenses & Aspect",
            description: "Master all 12 English tenses including perfect and continuous aspects. Practice exercises focus on common errors in the Cambridge O/L paper.",
            materials: [
              video("col-m1-l2-v1", {
                title:    "12 English Tenses Explained",
                url:      "https://www.youtube.com/watch?v=GCxGGPdm9-c",
                duration: 22,
                notes:    "Pay close attention to the present perfect vs. simple past section — this is the most tested contrast in Cambridge O/L.",
              }),
            ],
          }),
          lesson("col-m1-l3", {
            title:       "Subject-Verb Agreement",
            description: "Rules and exceptions for subject-verb agreement with a focus on collective nouns, indefinite pronouns, and compound subjects.",
            materials: [
              video("col-m1-l3-v1", {
                title:    "Subject-Verb Agreement Rules",
                url:      "https://www.youtube.com/watch?v=cjroHYWXBsM",
                duration: 14,
              }),
            ],
          }),
        ],
      }),
      module_("col-m2", {
        title:       "Reading Comprehension",
        description: "Strategies and practice for tackling Cambridge O/L comprehension passages confidently and accurately.",
        lessons: [
          lesson("col-m2-l1", {
            title:       "Skimming & Scanning",
            description: "Learn how to quickly locate information in a passage using skimming (overall gist) and scanning (specific details) — essential for timed Cambridge comprehension tasks.",
            materials: [
              video("col-m2-l1-v1", {
                title:    "Skimming & Scanning Reading Strategies",
                url:      "https://www.youtube.com/watch?v=7eThGmIH0Bo",
                duration: 12,
              }),
            ],
          }),
          lesson("col-m2-l2", {
            title:       "Inference & Writer's Purpose",
            description: "Understand how to read between the lines: identifying implied meaning, tone, and the author's purpose with worked examples from Cambridge past-paper texts.",
            materials: [
              video("col-m2-l2-v1", {
                title:    "Making Inferences in Reading",
                url:      "https://www.youtube.com/watch?v=PZaJehyP7j0",
                duration: 15,
              }),
            ],
          }),
        ],
      }),
      module_("col-m3", {
        title:       "Writing Skills",
        description: "Formal writing formats and essay techniques required for top marks in Cambridge O/L Paper 2.",
        lessons: [
          lesson("col-m3-l1", {
            title:       "Formal Letter Writing",
            description: "Structure, tone, and conventions of formal letters including letters of complaint, application, and request — all examined in Cambridge O/L.",
            materials: [
              video("col-m3-l1-v1", {
                title:    "How to Write a Formal Letter",
                url:      "https://www.youtube.com/watch?v=f3V1nzQVGq0",
                duration: 17,
                notes:    "Use the SALUTATION → INTRODUCTION → BODY → CONCLUSION → CLOSING formula for all Cambridge formal letters.",
              }),
            ],
          }),
          lesson("col-m3-l2", {
            title:       "Essay & Composition",
            description: "Planning, drafting, and proofreading narrative, descriptive, and argumentative essays with a focus on paragraphing, coherence, and vocabulary range.",
            materials: [
              video("col-m3-l2-v1", {
                title:    "Essay Writing Techniques",
                url:      "https://www.youtube.com/watch?v=wDXQ4L0-wfY",
                duration: 20,
              }),
            ],
          }),
        ],
      }),
    ],
  },

  // ── 2. Cambridge A/L General English ────────────────────────────────────
  {
    _id:   "seed-course-cal",
    _type: "course",
    title: "Cambridge A/L General English",
    slug:  { _type: "slug", current: "cambridge-al-general-english" },
    isPublished:      true,
    isFree:           false,
    enrollmentPeriod: 6,
    courseCategory:   { _type: "reference", _ref: "seed-cat-cambridge" },
    description: pt(
      "Targeted preparation for Cambridge A/L General English, focusing on analytical " +
      "reading, essay writing, and summary skills tested in the A/L examination.",
      "Small batch sizes ensure every student receives individual attention and detailed " +
      "written feedback on their essays throughout the course.",
    ),
    modules: [
      module_("cal-m1", {
        title:       "Advanced Grammar & Vocabulary",
        description: "Higher-level grammar structures and vocabulary development for Cambridge A/L General English.",
        lessons: [
          lesson("cal-m1-l1", {
            title:       "Clauses & Phrases",
            description: "Deep-dive into noun clauses, adverbial clauses, relative clauses, and participial phrases — structures tested heavily in the A/L General English paper.",
            materials: [
              video("cal-m1-l1-v1", {
                title:    "Dependent Clauses Explained",
                url:      "https://www.youtube.com/watch?v=mTxnTzjEXcY",
                duration: 19,
              }),
            ],
          }),
          lesson("cal-m1-l2", {
            title:       "Vocabulary in Context",
            description: "Strategies for deducing word meaning from context, understanding collocations, and building an academic vocabulary list relevant to A/L texts and essays.",
            materials: [
              video("cal-m1-l2-v1", {
                title:    "Academic Vocabulary Strategies",
                url:      "https://www.youtube.com/watch?v=WTb9e0tBVOs",
                duration: 16,
              }),
            ],
          }),
        ],
      }),
      module_("cal-m2", {
        title:       "Essay Writing & Summary",
        description: "Academic writing skills for the A/L examination: analytical essays and concise summaries within word limits.",
        lessons: [
          lesson("cal-m2-l1", {
            title:       "Analytical Essay Structure",
            description: "How to craft a well-argued analytical essay — structuring a thesis, developing body paragraphs with evidence, and writing a strong conclusion.",
            materials: [
              video("cal-m2-l1-v1", {
                title:    "How to Write an Analytical Essay",
                url:      "https://www.youtube.com/watch?v=3bDFnZ3jEtA",
                duration: 21,
                notes:    "Your thesis must take a specific, arguable stance — not a simple fact. Draft it first before writing any body paragraphs.",
              }),
            ],
          }),
          lesson("cal-m2-l2", {
            title:       "Summary Writing",
            description: "Techniques for writing concise summaries within a word limit — identifying key points, paraphrasing without distortion, and maintaining the author's intent.",
            materials: [
              video("cal-m2-l2-v1", {
                title:    "Summary Writing Skills",
                url:      "https://www.youtube.com/watch?v=bVbOZJnAKds",
                duration: 14,
              }),
            ],
          }),
        ],
      }),
    ],
  },

  // ── 3. Grade 10 English (Local Syllabus) ────────────────────────────────
  {
    _id:   "seed-course-g10",
    _type: "course",
    title: "Grade 10 English (Local Syllabus)",
    slug:  { _type: "slug", current: "grade-10-english-local" },
    isPublished:      true,
    isFree:           false,
    enrollmentPeriod: 3,
    courseCategory:   { _type: "reference", _ref: "seed-cat-local" },
    description: pt(
      "Full-year Grade 10 English course aligned with the Sri Lanka National Syllabus, " +
      "preparing students for the G.C.E. (O/L) examination.",
      "Covers Paper 1 (Language) and Paper 2 (Literature & Creative Writing) with regular " +
      "mock tests and past-paper analysis sessions.",
    ),
    modules: [
      module_("g10-m1", {
        title:       "Grammar & Language",
        description: "Core grammar topics from the Grade 10 local-syllabus curriculum, modelled on G.C.E. (O/L) Paper 1.",
        lessons: [
          lesson("g10-m1-l1", {
            title:       "Articles & Determiners",
            description: "Correct usage of a, an, the, and zero article — one of the most common error areas for Sri Lankan students in the G.C.E. (O/L) examination.",
            materials: [
              video("g10-m1-l1-v1", {
                title:    "Articles in English — Full Guide",
                url:      "https://www.youtube.com/watch?v=Kpc7W6s5Kc4",
                duration: 16,
                notes:    "Memorise the three rules for using 'the' — they cover 90% of article errors in O/L Paper 1.",
              }),
            ],
          }),
          lesson("g10-m1-l2", {
            title:       "Prepositions of Time & Place",
            description: "Clear rules and practice on at, on, in, by, for, since, and more — with exercises modelled on the G.C.E. (O/L) Paper 1 format.",
            materials: [
              video("g10-m1-l2-v1", {
                title:    "English Prepositions — at, on, in",
                url:      "https://www.youtube.com/watch?v=XQnCNAWbdV4",
                duration: 13,
              }),
            ],
          }),
        ],
      }),
      module_("g10-m2", {
        title:       "Literature & Creative Writing",
        description: "Literary appreciation and structured writing skills for the Grade 10 English paper.",
        lessons: [
          lesson("g10-m2-l1", {
            title:       "Poem Appreciation",
            description: "How to read and annotate poems from the local-syllabus anthology, identifying imagery, theme, and tone — skills needed for both short-answer and essay questions.",
            materials: [
              video("g10-m2-l1-v1", {
                title:    "How to Analyze a Poem",
                url:      "https://www.youtube.com/watch?v=ysODCy22Tvo",
                duration: 17,
              }),
            ],
          }),
          lesson("g10-m2-l2", {
            title:       "Creative Writing: Short Story",
            description: "Planning and writing a short story for Paper 2: character, setting, conflict, and resolution — with model answers and examiner feedback.",
            materials: [
              video("g10-m2-l2-v1", {
                title:    "Short Story Writing Tips",
                url:      "https://www.youtube.com/watch?v=dzuRxG4N3q4",
                duration: 15,
              }),
            ],
          }),
        ],
      }),
    ],
  },

  // ── 4. Spoken English Mastery ────────────────────────────────────────────
  {
    _id:   "seed-course-spoken",
    _type: "course",
    title: "Spoken English Mastery",
    slug:  { _type: "slug", current: "spoken-english-mastery" },
    isPublished:      true,
    isFree:           true,
    enrollmentPeriod: 2,
    courseCategory:   { _type: "reference", _ref: "seed-cat-spoken" },
    description: pt(
      "Build the confidence to speak English fluently in any situation — from casual " +
      "conversations to job interviews and professional meetings.",
      "This practical course uses role-play, shadowing exercises, and peer discussion to " +
      "rapidly improve your pronunciation, fluency, and conversational vocabulary.",
    ),
    introVideo: "https://www.youtube.com/watch?v=oBxBmFj9KgE",
    modules: [
      module_("se-m1", {
        title:       "Pronunciation & Fluency",
        description: "Build a solid English accent and speak with confidence using proven pronunciation techniques.",
        lessons: [
          lesson("se-m1-l1", {
            title:       "Vowels, Consonants & Phonics",
            description: "The 44 phonemes of English and common pronunciation challenges for Sinhala speakers — including /v/ vs /w/, /ɪ/ vs /iː/, and consonant clusters.",
            materials: [
              video("se-m1-l1-v1", {
                title:    "English Phonetics — All 44 Sounds",
                url:      "https://www.youtube.com/watch?v=u5hDFPXF3bc",
                duration: 20,
                notes:    "Practice each sound aloud as you watch. The /v/ vs /w/ distinction is the most common error for Sinhala speakers.",
              }),
            ],
          }),
          lesson("se-m1-l2", {
            title:       "Stress & Intonation",
            description: "Word stress rules and sentence intonation patterns that make your English sound natural and confident — includes shadowing exercises.",
            materials: [
              video("se-m1-l2-v1", {
                title:    "English Stress & Intonation",
                url:      "https://www.youtube.com/watch?v=HvKdU50BKMY",
                duration: 18,
              }),
            ],
          }),
        ],
      }),
      module_("se-m2", {
        title:       "Conversation Practice",
        description: "Real-world English conversation skills for everyday situations and professional settings.",
        lessons: [
          lesson("se-m2-l1", {
            title:       "Everyday Conversations",
            description: "Role-play scripts and vocabulary for common situations: introductions, shopping, asking for directions, job interviews, and phone calls.",
            materials: [
              video("se-m2-l1-v1", {
                title:    "English Conversations — Everyday Situations",
                url:      "https://www.youtube.com/watch?v=3DfUkVDx5mw",
                duration: 22,
              }),
            ],
          }),
          lesson("se-m2-l2", {
            title:       "Expressing Opinions & Agreeing/Disagreeing",
            description: "Phrases and strategies for polite discussion: agreeing, disagreeing, asking for clarification, and giving your opinion confidently in group conversations.",
            materials: [
              video("se-m2-l2-v1", {
                title:    "Agreeing & Disagreeing in English",
                url:      "https://www.youtube.com/watch?v=kETbmcm1Rag",
                duration: 13,
              }),
            ],
          }),
        ],
      }),
    ],
  },

  // ── 5. Grade 6 & 7 Foundations (Draft) ──────────────────────────────────
  {
    _id:   "seed-course-g67",
    _type: "course",
    title: "Grade 6 & 7 English Foundations",
    slug:  { _type: "slug", current: "grade-6-7-english-foundations" },
    isPublished:      false,
    isFree:           false,
    enrollmentPeriod: 1,
    courseCategory:   { _type: "reference", _ref: "seed-cat-local" },
    description: pt(
      "A gentle introduction to English Language for Grade 6 and 7 students, " +
      "covering phonics, basic grammar, reading, and simple writing.",
      "Coming soon — this course is currently being developed.",
    ),
    modules: [
      module_("g67-m1", {
        title:       "Basic Grammar",
        description: "Foundational English grammar for Grade 6 and 7 students starting their language journey.",
        lessons: [
          lesson("g67-m1-l1", {
            title:       "The Alphabet, Sounds & Phonics",
            description: "Fun introductory lesson covering the English alphabet, letter sounds, and basic phonics rules — the foundation of reading and spelling.",
            materials: [
              video("g67-m1-l1-v1", {
                title:    "English Phonics for Beginners",
                url:      "https://www.youtube.com/watch?v=M_V7ouLFuq0",
                duration: 10,
              }),
            ],
          }),
          lesson("g67-m1-l2", {
            title:       "Nouns & Simple Sentences",
            description: "Identifying common and proper nouns and building simple Subject-Verb-Object sentences — first steps in written English for Grade 6 students.",
            materials: [
              video("g67-m1-l2-v1", {
                title:    "Nouns for Beginners",
                url:      "https://www.youtube.com/watch?v=OkGkWHLrAYM",
                duration: 11,
              }),
            ],
          }),
        ],
      }),
    ],
  },
]

// ── Main ───────────────────────────────────────────────────────────────────

async function seed() {
  console.log(`\n🌱  Seeding Sanity project "${projectId}" (dataset: "${dataset}")\n`)

  const allDocs = [...CATEGORIES, ...COURSES]

  console.log(`   Creating / replacing ${allDocs.length} documents…\n`)

  const tx = client.transaction()
  for (const doc of allDocs) {
    tx.createOrReplace(doc as Parameters<typeof tx.createOrReplace>[0])
  }

  await tx.commit({ autoGenerateArrayKeys: true })

  const published = COURSES.filter((c) => c.isPublished).length
  const free      = COURSES.filter((c) => c.isFree).length

  console.log("✅  Done!\n")
  console.log("   Summary:")
  console.log(`     • ${CATEGORIES.length} course categories`)
  console.log(`     • ${COURSES.length} courses`)
  console.log(`         ${published} published   ${COURSES.length - published} draft`)
  console.log(`         ${free} free   ${COURSES.length - free} requires approval`)
  console.log("")
  console.log("   Note: course poster images must be uploaded manually in Sanity Studio.")
  console.log("   Open: http://localhost:3333 (or wherever your Studio is running)\n")
}

seed().catch((err: unknown) => {
  console.error("\n❌  Seed failed:", err instanceof Error ? err.message : err)
  process.exit(1)
})
