export const STATS = [
  { label: "Total Students",      value: "248", note: "+12 this month"        },
  { label: "Total Courses",       value: "12",  note: "9 published"           },
  { label: "Active Enrollments",  value: "186", note: "32 expired this month" },
  { label: "Total Announcements", value: "34",  note: "8 this week"           },
]

export interface DashboardPayment {
  amount: number
  method: string
  paidDate: string
}

export interface DashboardEnrollment {
  id: number
  student: string
  initials: string
  course: string
  enrolledDate: string
  status: "active" | "expired"
  payment: DashboardPayment
}

export const RECENT_ENROLLMENTS: DashboardEnrollment[] = [
  { id: 1, student: "Sanduni Karunaratne",  initials: "SK", course: "Cambridge English", enrolledDate: "2026-06-14", status: "active",  payment: { amount: 15000, method: "bank_transfer", paidDate: "2026-06-14" } },
  { id: 2, student: "Gayani Wickrama",      initials: "GW", course: "Grade 10 English",  enrolledDate: "2026-06-07", status: "active",  payment: { amount:  8000, method: "online",        paidDate: "2026-06-07" } },
  { id: 3, student: "Anushka Bandara",      initials: "AB", course: "Spoken English",    enrolledDate: "2026-06-03", status: "active",  payment: { amount:  8000, method: "online",        paidDate: "2026-06-03" } },
  { id: 4, student: "Ravindu Pathirana",    initials: "RP", course: "Grade 11 English",  enrolledDate: "2026-05-22", status: "active",  payment: { amount:  9000, method: "bank_transfer", paidDate: "2026-05-23" } },
  { id: 5, student: "Nimal Fernando",       initials: "NF", course: "Spoken English",    enrolledDate: "2026-01-20", status: "expired", payment: { amount:  8000, method: "cash",          paidDate: "2026-01-20" } },
  { id: 6, student: "Saman Wickramasinghe", initials: "SW", course: "Spoken English",    enrolledDate: "2026-03-04", status: "expired", payment: { amount:  8000, method: "cash",          paidDate: "2026-03-04" } },
]

export const COURSE_STATS = [
  { name: "Cambridge English", students: 78, modules: 8, lessons: 32, published: true  },
  { name: "Grade 10 English",  students: 64, modules: 6, lessons: 24, published: true  },
  { name: "Spoken English",    students: 52, modules: 5, lessons: 20, published: true  },
  { name: "Grade 11 English",  students: 31, modules: 7, lessons: 28, published: false },
  { name: "Grade 6 English",   students: 23, modules: 4, lessons: 16, published: true  },
  { name: "Grade 7 English",   students:  0, modules: 2, lessons:  6, published: false },
]

export interface DashboardAnnouncement {
  id: number
  title: string
  description: string
  createdAt: string
}

export const ANNOUNCEMENTS: DashboardAnnouncement[] = [
  {
    id: 1,
    title: "Class cancelled on Friday 20th June",
    description: "Due to a public holiday, all Friday sessions are cancelled. Materials will be uploaded by Thursday.",
    createdAt: "2026-06-16T10:00:00Z",
  },
  {
    id: 2,
    title: "New lessons added to Grade 10 English — Module 4",
    description: "Three new video lessons and two worksheets have been added to Module 4.",
    createdAt: "2026-06-14T09:00:00Z",
  },
  {
    id: 3,
    title: "English Speaking Contest — 28th June",
    description: "Students from Cambridge English and Spoken English are invited to participate.",
    createdAt: "2026-06-10T08:00:00Z",
  },
  {
    id: 4,
    title: "Grade 11 course launching next week",
    description: "Enrollment is now open for Grade 11 English. Course starts 24th June.",
    createdAt: "2026-06-08T11:00:00Z",
  },
]
