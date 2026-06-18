import { groq } from "next-sanity"

export const coursesQuery = groq`
  *[_type == "course" && isPublished == true] | order(_createdAt desc) {
    _id,
    title,
    slug,
    poster,
    "courseCategory": courseCategory->{ title },
    "instructor": instructor->{ name },
    price,
    enrollmentOpen,
    enrollmentPeriod,
    "moduleCount": count(modules),
    "lessonCount": count(modules[]->lessons[]),
  }
`

export const courseBySlugQuery = groq`
  *[_type == "course" && slug.current == $slug && isPublished == true][0] {
    _id,
    title,
    slug,
    poster,
    description,
    "courseCategory": courseCategory->{ title },
    "instructor": instructor->{ _id, name, description, photo },
    price,
    enrollmentOpen,
    enrollmentPeriod,
    syllabus,
    "moduleCount": count(modules),
    "lessonCount": count(modules[]->lessons[]),
    "modules": modules[]->{
      _id,
      title,
      "lessonCount": count(lessons[])
    }
  }
`

export const courseSlugListQuery = groq`
  *[_type == "course" && isPublished == true] {
    "slug": slug.current
  }
`
