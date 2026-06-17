export const COURSES = [
  "Cambridge English",
  "Spoken English",
  "Grade 6 English",
  "Grade 7 English",
  "Grade 8 English",
  "Grade 9 English",
  "Grade 10 English",
  "Grade 11 English",
]

export const COURSE_FEE: Record<string, number> = {
  "Cambridge English": 15000,
  "Spoken English":     8000,
  "Grade 6 English":    5000,
  "Grade 7 English":    5500,
  "Grade 8 English":    6000,
  "Grade 9 English":    7000,
  "Grade 10 English":   8000,
  "Grade 11 English":   9000,
}

export type StudentStatus    = "active" | "inactive"
export type EnrollmentStatus = "active" | "expired"
export type PaymentMethod    = "cash" | "bank_transfer" | "online"

// Enrollment only exists once payment is completed (non-free courses only).
// Status reflects whether the enrollment period is still ongoing.
export interface Payment {
  amount: number
  method: PaymentMethod
  paidDate: string
}

export interface Enrollment {
  course: string
  enrolledDate: string
  status: EnrollmentStatus
  payment: Payment
}

export interface Student {
  id: number
  name: string
  initials: string
  phone: string
  enrollments: Enrollment[]
  joinDate: string
  status: StudentStatus
}

export const STUDENTS: Student[] = [
  {
    id: 1, name: "Amara Perera", initials: "AP", phone: "+94771234001", joinDate: "2026-01-05", status: "active",
    enrollments: [
      { course: "Cambridge English", enrolledDate: "2026-01-08", status: "active",  payment: { amount: 15000, method: "online",        paidDate: "2026-01-08" } },
    ],
  },
  {
    id: 2, name: "Kavitha Weerasinghe", initials: "KW", phone: "+94772234002", joinDate: "2026-01-12", status: "active",
    enrollments: [
      { course: "Grade 10 English", enrolledDate: "2026-01-15", status: "active",   payment: { amount: 8000,  method: "bank_transfer", paidDate: "2026-01-16" } },
    ],
  },
  {
    id: 3, name: "Nimal Fernando", initials: "NF", phone: "+94773234003", joinDate: "2026-01-18", status: "active",
    enrollments: [
      { course: "Spoken English",    enrolledDate: "2026-01-20", status: "expired", payment: { amount: 8000,  method: "cash",          paidDate: "2026-01-20" } },
    ],
  },
  {
    id: 4, name: "Dilani Jayawardena", initials: "DJ", phone: "+94774234004", joinDate: "2026-01-22", status: "active",
    enrollments: [
      { course: "Grade 6 English",   enrolledDate: "2026-01-25", status: "active",  payment: { amount: 5000,  method: "cash",          paidDate: "2026-01-25" } },
    ],
  },
  {
    id: 5, name: "Roshan Silva", initials: "RS", phone: "+94775234005", joinDate: "2026-01-30", status: "inactive",
    enrollments: [],
  },
  {
    id: 6, name: "Thilini Rathnayake", initials: "TR", phone: "+94776234006", joinDate: "2026-02-03", status: "active",
    enrollments: [
      { course: "Grade 11 English",  enrolledDate: "2026-02-05", status: "active",  payment: { amount: 9000,  method: "online",        paidDate: "2026-02-05" } },
    ],
  },
  {
    id: 7, name: "Chamath Bandara", initials: "CB", phone: "+94777234007", joinDate: "2026-02-08", status: "active",
    enrollments: [
      { course: "Grade 9 English",   enrolledDate: "2026-02-10", status: "active",  payment: { amount: 7000,  method: "bank_transfer", paidDate: "2026-02-11" } },
    ],
  },
  {
    id: 8, name: "Sachini Mendis", initials: "SM", phone: "+94778234008", joinDate: "2026-02-14", status: "active",
    enrollments: [
      { course: "Grade 8 English",   enrolledDate: "2026-02-16", status: "active",  payment: { amount: 6000,  method: "cash",          paidDate: "2026-02-16" } },
    ],
  },
  {
    id: 9, name: "Lasith Kumara", initials: "LK", phone: "+94779234009", joinDate: "2026-02-19", status: "active",
    enrollments: [
      { course: "Cambridge English", enrolledDate: "2026-02-21", status: "active",  payment: { amount: 15000, method: "online",        paidDate: "2026-02-21" } },
    ],
  },
  {
    id: 10, name: "Nadeesha Gamage", initials: "NG", phone: "+94710234010", joinDate: "2026-02-25", status: "inactive",
    enrollments: [],
  },
  {
    id: 11, name: "Saman Wickramasinghe", initials: "SW", phone: "+94711234011", joinDate: "2026-03-02", status: "active",
    enrollments: [
      { course: "Spoken English",    enrolledDate: "2026-03-04", status: "expired", payment: { amount: 8000,  method: "cash",          paidDate: "2026-03-04" } },
      { course: "Grade 6 English",   enrolledDate: "2026-04-01", status: "active",  payment: { amount: 5000,  method: "bank_transfer", paidDate: "2026-04-02" } },
    ],
  },
  {
    id: 12, name: "Hasini Senanayake", initials: "HS", phone: "+94712234012", joinDate: "2026-03-07", status: "active",
    enrollments: [],
  },
  {
    id: 13, name: "Dilan Gunawardena", initials: "DG", phone: "+94713234013", joinDate: "2026-03-12", status: "active",
    enrollments: [
      { course: "Cambridge English", enrolledDate: "2026-03-14", status: "active",  payment: { amount: 15000, method: "online",        paidDate: "2026-03-14" } },
    ],
  },
  {
    id: 14, name: "Piumali Jayasekara", initials: "PJ", phone: "+94714234014", joinDate: "2026-03-18", status: "inactive",
    enrollments: [],
  },
  {
    id: 15, name: "Ishan de Silva", initials: "ID", phone: "+94715234015", joinDate: "2026-03-24", status: "active",
    enrollments: [
      { course: "Grade 6 English",   enrolledDate: "2026-03-26", status: "active",  payment: { amount: 5000,  method: "cash",          paidDate: "2026-03-26" } },
    ],
  },
  {
    id: 16, name: "Ruwan Abeysekara", initials: "RA", phone: "+94716234016", joinDate: "2026-04-01", status: "active",
    enrollments: [
      { course: "Spoken English",    enrolledDate: "2026-04-03", status: "active",  payment: { amount: 8000,  method: "bank_transfer", paidDate: "2026-04-04" } },
    ],
  },
  {
    id: 17, name: "Malsha Dissanayake", initials: "MD", phone: "+94717234017", joinDate: "2026-04-06", status: "active",
    enrollments: [
      { course: "Grade 11 English",  enrolledDate: "2026-04-08", status: "active",  payment: { amount: 9000,  method: "online",        paidDate: "2026-04-08" } },
    ],
  },
  {
    id: 18, name: "Tharaka Rajapaksa", initials: "TR", phone: "+94718234018", joinDate: "2026-04-11", status: "inactive",
    enrollments: [],
  },
  {
    id: 19, name: "Chamari Liyanage", initials: "CL", phone: "+94719234019", joinDate: "2026-04-17", status: "active",
    enrollments: [
      { course: "Grade 7 English",   enrolledDate: "2026-04-19", status: "active",  payment: { amount: 5500,  method: "cash",          paidDate: "2026-04-19" } },
    ],
  },
  {
    id: 20, name: "Nuwan Prasad", initials: "NP", phone: "+94720234020", joinDate: "2026-04-22", status: "active",
    enrollments: [
      { course: "Grade 9 English",   enrolledDate: "2026-04-24", status: "active",  payment: { amount: 7000,  method: "cash",          paidDate: "2026-04-24" } },
    ],
  },
  {
    id: 21, name: "Oshani Thilakaratne", initials: "OT", phone: "+94721234021", joinDate: "2026-05-02", status: "active",
    enrollments: [
      { course: "Cambridge English", enrolledDate: "2026-05-05", status: "active",  payment: { amount: 15000, method: "online",        paidDate: "2026-05-05" } },
    ],
  },
  {
    id: 22, name: "Kasun Sanjeewa", initials: "KS", phone: "+94722234022", joinDate: "2026-05-08", status: "active",
    enrollments: [],
  },
  {
    id: 23, name: "Dinusha Madhushani", initials: "DM", phone: "+94723234023", joinDate: "2026-05-14", status: "inactive",
    enrollments: [],
  },
  {
    id: 24, name: "Ravindu Pathirana", initials: "RP", phone: "+94724234024", joinDate: "2026-05-20", status: "active",
    enrollments: [
      { course: "Grade 11 English",  enrolledDate: "2026-05-22", status: "active",  payment: { amount: 9000,  method: "bank_transfer", paidDate: "2026-05-23" } },
    ],
  },
  {
    id: 25, name: "Anushka Bandara", initials: "AB", phone: "+94725234025", joinDate: "2026-06-01", status: "active",
    enrollments: [
      { course: "Spoken English",    enrolledDate: "2026-06-03", status: "active",  payment: { amount: 8000,  method: "online",        paidDate: "2026-06-03" } },
      { course: "Cambridge English", enrolledDate: "2026-06-03", status: "active",  payment: { amount: 15000, method: "online",        paidDate: "2026-06-03" } },
    ],
  },
  {
    id: 26, name: "Gayani Wickrama", initials: "GW", phone: "+94726234026", joinDate: "2026-06-05", status: "active",
    enrollments: [],
  },
  {
    id: 27, name: "Buddhika Herath", initials: "BH", phone: "+94727234027", joinDate: "2026-06-09", status: "inactive",
    enrollments: [],
  },
  {
    id: 28, name: "Sanduni Karunaratne", initials: "SK", phone: "+94728234028", joinDate: "2026-06-12", status: "active",
    enrollments: [],
  },
]
