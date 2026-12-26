/** An expected refusal, turned into an HTTP response by the route */
export class AssessmentError extends Error {
  constructor(
    message: string,
    readonly status: number
  ) {
    super(message)
  }
}
