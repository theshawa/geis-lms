export const STATS = [
  { label: "Total Students", value: "248", note: "+12 this month" },
  { label: "Total Courses", value: "12", note: "9 published" },
  { label: "Pending Enrollments", value: "17", note: "Awaiting approval" },
  { label: "Total Announcements", value: "34", note: "8 this week" },
]

export const RECENT_ENROLLMENTS = [
  { id: 1, student: "Amara Perera", initials: "AP", course: "Cambridge English", date: "2026-06-16", status: "pending" },
  { id: 2, student: "Kavitha Weerasinghe", initials: "KW", course: "Grade 10 English", date: "2026-06-15", status: "approved" },
  { id: 3, student: "Nimal Fernando", initials: "NF", course: "Spoken English", date: "2026-06-14", status: "approved" },
  { id: 4, student: "Dilani Jayawardena", initials: "DJ", course: "Grade 6 English", date: "2026-06-13", status: "pending" },
  { id: 5, student: "Roshan Silva", initials: "RS", course: "Cambridge English", date: "2026-06-12", status: "rejected" },
  { id: 6, student: "Thilini Rathnayake", initials: "TR", course: "Grade 11 English", date: "2026-06-11", status: "approved" },
] as const

export const COURSE_STATS = [
  { name: "Cambridge English", students: 78, modules: 8, lessons: 32, published: true },
  { name: "Grade 10 English", students: 64, modules: 6, lessons: 24, published: true },
  { name: "Spoken English", students: 52, modules: 5, lessons: 20, published: true },
  { name: "Grade 11 English", students: 31, modules: 7, lessons: 28, published: false },
  { name: "Grade 6 English", students: 23, modules: 4, lessons: 16, published: true },
  { name: "Grade 7 English", students: 0, modules: 2, lessons: 6, published: false },
]

export const ANNOUNCEMENTS = [
  {
    id: 1,
    title: "Class cancelled on Friday 20th June",
    body: "Due to a public holiday, all Friday sessions are cancelled. Materials will be uploaded by Thursday.",
    date: "2026-06-16",
    type: "cancellation",
  },
  {
    id: 2,
    title: "New lessons added to Grade 10 English — Module 4",
    body: "Three new video lessons and two worksheets have been added to Module 4.",
    date: "2026-06-14",
    type: "new-content",
  },
  {
    id: 3,
    title: "English Speaking Contest — 28th June",
    body: "Students from Cambridge English and Spoken English are invited to participate.",
    date: "2026-06-10",
    type: "event",
  },
  {
    id: 4,
    title: "Grade 11 course launching next week",
    body: "Enrollment is now open for Grade 11 English. Course starts 24th June.",
    date: "2026-06-08",
    type: "new-content",
  },
]
