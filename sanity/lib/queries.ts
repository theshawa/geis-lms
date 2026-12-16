import { groq } from "next-sanity"

export const categoriesQuery = groq`
  *[_type == "courseCategory"] | order(title asc) {
    _id,
    title,
    "slug": slug.current,
  }
`

export const categoriesWithCountQuery = groq`
  *[_type == "courseCategory"] | order(title asc) {
    _id,
    title,
    "slug": slug.current,
    "courseCount": count(*[_type == "course" && isPublished == true && references(^._id)])
  }
`

export const categoryBySlugQuery = groq`
  *[_type == "courseCategory" && slug.current == $slug][0] {
    _id,
    title,
    "slug": slug.current,
  }
`

export const coursesQuery = groq`
  *[_type == "course" && isPublished == true] | order(_createdAt desc) {
    _id,
    title,
    slug,
    poster,
    "courseCategory": courseCategory->{ title, "slug": slug.current },
    isFree,
    enrollmentPeriod,
    "moduleCount": count(modules),
    "lessonCount": count(modules[].lessons[]),
  }
`

export const coursesByCategoryQuery = groq`
  *[_type == "course" && isPublished == true && courseCategory->slug.current == $categorySlug] | order(_createdAt desc) {
    _id,
    title,
    slug,
    poster,
    "courseCategory": courseCategory->{ title, "slug": slug.current },
    isFree,
    enrollmentPeriod,
    "moduleCount": count(modules),
    "lessonCount": count(modules[].lessons[]),
  }
`

export const courseBySlugQuery = groq`
  *[_type == "course" && slug.current == $slug && isPublished == true][0] {
    _id,
    title,
    slug,
    poster,
    description,
    introVideo,
    "courseCategory": courseCategory->{ title, "slug": slug.current },
    isFree,
    enrollmentPeriod,
    "moduleCount": count(modules),
    "lessonCount": count(modules[].lessons[]),
    "modules": modules[]{
      _key,
      title,
      description,
      "lessonCount": count(lessons),
      "lessons": lessons[]{ _key, title, description }
    }
  }
`

// Full course content for enrolled students (includes all materials)
export const courseWatchQuery = groq`
  *[_type == "course" && slug.current == $slug && isPublished == true][0] {
    _id,
    title,
    slug,
    poster,
    "courseCategory": courseCategory->{ title, "slug": slug.current },
    isFree,
    enrollmentPeriod,
    "modules": modules[]{
      _key,
      title,
      isPublished,
      "lessons": lessons[isPublished == true]{
        _key,
        title,
        description,
        "materials": materials[isHidden != true]{
          _type,
          _key,
          title,
          duration,
          isHidden,
          notes,
          "file": file.asset->{ url },
          description
        }
      }
    }
  }
`

export const courseSlugListQuery = groq`
  *[_type == "course" && isPublished == true] {
    "slug": slug.current,
    "category": courseCategory->slug.current,
  }
`

export const categorySlugListQuery = groq`
  *[_type == "courseCategory"] {
    "slug": slug.current
  }
`

export const classScheduleQuery = groq`
  *[_type == "classSchedule" && _id == "classSchedule"][0] {
    title,
    intro,
    footnote,
    "classes": classes[]{ _key, day, startTime, endTime, className, level, notes, joinLink }
  }
`
