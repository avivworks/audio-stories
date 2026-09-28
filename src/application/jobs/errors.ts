// Thrown by a job handler when the failure is temporary and the job should run again later.
export class RetryableJobError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RetryableJobError";
  }
}
