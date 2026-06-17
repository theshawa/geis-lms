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

export type StudentStatus = "active" | "inactive"

export interface Student {
  id: number
  name: string
  initials: string
  phone: string
  enrolledCourses: string[]
  joinDate: string
  status: StudentStatus
}

export const STUDENTS: Student[] = [
  { id: 1,  name: "Amara Perera",        initials: "AP", phone: "+94771234001", enrolledCourses: ["Cambridge English", "Spoken English"],  joinDate: "2026-01-05", status: "active"   },
  { id: 2,  name: "Kavitha Weerasinghe", initials: "KW", phone: "+94772234002", enrolledCourses: ["Grade 10 English"],                     joinDate: "2026-01-12", status: "active"   },
  { id: 3,  name: "Nimal Fernando",      initials: "NF", phone: "+94773234003", enrolledCourses: ["Spoken English"],                       joinDate: "2026-01-18", status: "active"   },
  { id: 4,  name: "Dilani Jayawardena",  initials: "DJ", phone: "+94774234004", enrolledCourses: ["Grade 6 English", "Grade 7 English"],   joinDate: "2026-01-22", status: "active"   },
  { id: 5,  name: "Roshan Silva",        initials: "RS", phone: "+94775234005", enrolledCourses: ["Cambridge English"],                    joinDate: "2026-01-30", status: "inactive" },
  { id: 6,  name: "Thilini Rathnayake", initials: "TR", phone: "+94776234006", enrolledCourses: ["Grade 11 English"],                    joinDate: "2026-02-03", status: "active"   },
  { id: 7,  name: "Chamath Bandara",     initials: "CB", phone: "+94777234007", enrolledCourses: ["Grade 9 English", "Spoken English"],    joinDate: "2026-02-08", status: "active"   },
  { id: 8,  name: "Sachini Mendis",      initials: "SM", phone: "+94778234008", enrolledCourses: ["Grade 8 English"],                     joinDate: "2026-02-14", status: "active"   },
  { id: 9,  name: "Lasith Kumara",       initials: "LK", phone: "+94779234009", enrolledCourses: ["Cambridge English", "Grade 11 English"], joinDate: "2026-02-19", status: "active" },
  { id: 10, name: "Nadeesha Gamage",     initials: "NG", phone: "+94710234010", enrolledCourses: ["Grade 7 English"],                     joinDate: "2026-02-25", status: "inactive" },
  { id: 11, name: "Saman Wickramasinghe",initials: "SW", phone: "+94711234011", enrolledCourses: ["Spoken English", "Grade 6 English"],   joinDate: "2026-03-02", status: "active"   },
  { id: 12, name: "Hasini Senanayake",   initials: "HS", phone: "+94712234012", enrolledCourses: ["Grade 10 English"],                    joinDate: "2026-03-07", status: "active"   },
  { id: 13, name: "Dilan Gunawardena",   initials: "DG", phone: "+94713234013", enrolledCourses: ["Cambridge English"],                   joinDate: "2026-03-12", status: "active"   },
  { id: 14, name: "Piumali Jayasekara",  initials: "PJ", phone: "+94714234014", enrolledCourses: ["Grade 8 English", "Grade 9 English"],  joinDate: "2026-03-18", status: "inactive" },
  { id: 15, name: "Ishan de Silva",      initials: "ID", phone: "+94715234015", enrolledCourses: ["Grade 6 English"],                     joinDate: "2026-03-24", status: "active"   },
  { id: 16, name: "Ruwan Abeysekara",    initials: "RA", phone: "+94716234016", enrolledCourses: ["Spoken English"],                      joinDate: "2026-04-01", status: "active"   },
  { id: 17, name: "Malsha Dissanayake",  initials: "MD", phone: "+94717234017", enrolledCourses: ["Grade 11 English", "Cambridge English"],joinDate: "2026-04-06", status: "active"  },
  { id: 18, name: "Tharaka Rajapaksa",   initials: "TR", phone: "+94718234018", enrolledCourses: ["Grade 10 English"],                    joinDate: "2026-04-11", status: "inactive" },
  { id: 19, name: "Chamari Liyanage",    initials: "CL", phone: "+94719234019", enrolledCourses: ["Grade 7 English", "Spoken English"],   joinDate: "2026-04-17", status: "active"   },
  { id: 20, name: "Nuwan Prasad",        initials: "NP", phone: "+94720234020", enrolledCourses: ["Grade 9 English"],                     joinDate: "2026-04-22", status: "active"   },
  { id: 21, name: "Oshani Thilakaratne", initials: "OT", phone: "+94721234021", enrolledCourses: ["Cambridge English"],                   joinDate: "2026-05-02", status: "active"   },
  { id: 22, name: "Kasun Sanjeewa",      initials: "KS", phone: "+94722234022", enrolledCourses: ["Grade 8 English"],                     joinDate: "2026-05-08", status: "active"   },
  { id: 23, name: "Dinusha Madhushani",  initials: "DM", phone: "+94723234023", enrolledCourses: ["Grade 6 English", "Grade 7 English", "Spoken English"], joinDate: "2026-05-14", status: "inactive" },
  { id: 24, name: "Ravindu Pathirana",   initials: "RP", phone: "+94724234024", enrolledCourses: ["Grade 11 English"],                    joinDate: "2026-05-20", status: "active"   },
  { id: 25, name: "Anushka Bandara",     initials: "AB", phone: "+94725234025", enrolledCourses: ["Spoken English", "Cambridge English"], joinDate: "2026-06-01", status: "active"   },
  { id: 26, name: "Gayani Wickrama",     initials: "GW", phone: "+94726234026", enrolledCourses: ["Grade 10 English"],                    joinDate: "2026-06-05", status: "active"   },
  { id: 27, name: "Buddhika Herath",     initials: "BH", phone: "+94727234027", enrolledCourses: ["Grade 9 English"],                     joinDate: "2026-06-09", status: "inactive" },
  { id: 28, name: "Sanduni Karunaratne", initials: "SK", phone: "+94728234028", enrolledCourses: ["Cambridge English", "Grade 10 English"], joinDate: "2026-06-12", status: "active" },
]
