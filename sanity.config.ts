'use client'

/**
 * This configuration is used to for the Sanity Studio that’s mounted on the `\app\admin\[[...tool]]\page.tsx` route
 */

import {visionTool} from '@sanity/vision'
import {defineConfig} from 'sanity'
import {structureTool} from 'sanity/structure'

// Go to https://www.sanity.io/docs/api-versioning to learn how API versioning works
import {apiVersion, dataset, projectId} from './sanity/env'
import {assessmentsPlugin} from './sanity/plugins/assessments'
import {CourseDeleteAction, CoursePublishAction} from './sanity/plugins/course-actions'
import {dashboardPlugin} from './sanity/plugins/dashboard'
import {enrollmentsPlugin} from './sanity/plugins/enrollments'
import {studentsPlugin} from './sanity/plugins/students'
import {schema} from './sanity/schemaTypes'
import {structure} from './sanity/structure'

export default defineConfig({
  basePath: '/admin',
  projectId,
  dataset,
  schema,
  document: {
    // Class Schedule is a singleton: hide it from the global "new document" menu
    newDocumentOptions: (prev, {creationContext}) =>
      creationContext.type === 'global' ? prev.filter((t) => t.templateId !== 'classSchedule') : prev,
    actions: (prev, context) => {
      if (context.schemaType !== 'course') return prev
      return prev.map((action) => {
        const a = action as { action?: string }
        if (a.action === 'delete') return CourseDeleteAction
        if (a.action === 'publish') return CoursePublishAction
        return action
      })
    },
  },
  plugins: [
    dashboardPlugin(),
    studentsPlugin(),
    enrollmentsPlugin(),
    assessmentsPlugin(),
    structureTool({structure, title: 'Course Details', name: 'content'}),
    // Vision is for querying with GROQ from inside the Studio
    // https://www.sanity.io/docs/the-vision-plugin
    visionTool({defaultApiVersion: apiVersion}),
  ],
})
