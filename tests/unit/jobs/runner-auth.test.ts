import { describe, expect, it } from "vitest";
import { isAuthorizedRunnerCall } from "@/infrastructure/jobs/runner-auth";
import { POST } from "@/app/api/jobs/run/route";

describe("job runner route authorization", () => {
  it("accepts only the exact bearer secret", () => {
    expect(isAuthorizedRunnerCall("Bearer s3cret", "s3cret")).toBe(true);
    expect(isAuthorizedRunnerCall("Bearer s3cret2", "s3cret")).toBe(false);
    expect(isAuthorizedRunnerCall("s3cret", "s3cret")).toBe(false);
    expect(isAuthorizedRunnerCall(null, "s3cret")).toBe(false);
  });

  it("refuses every call when no secret is configured", () => {
    expect(isAuthorizedRunnerCall("Bearer ", undefined)).toBe(false);
    expect(isAuthorizedRunnerCall("Bearer ", "")).toBe(false);
  });

  it("rejects a runner call without the secret before touching any service", async () => {
    process.env.JOB_RUNNER_SECRET = "s3cret";
    const response = await POST(new Request("http://localhost/api/jobs/run", { method: "POST" }));
    expect(response.status).toBe(401);
  });
});
