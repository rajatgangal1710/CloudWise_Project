import { NextResponse } from "next/server";
import { execSync } from "child_process";

function resolveCommitHash() {
  if (process.env.VERCEL_GIT_COMMIT_SHA) {
    return process.env.VERCEL_GIT_COMMIT_SHA.slice(0, 7);
  }
  if (process.env.GIT_COMMIT_SHA) {
    return process.env.GIT_COMMIT_SHA.slice(0, 7);
  }
  try {
    return execSync("git rev-parse --short HEAD", {
      stdio: ["ignore", "pipe", "ignore"],
    })
      .toString()
      .trim();
  } catch {
    return "dev-local";
  }
}

/**
 * Mandatory Hackathon health endpoint: GET /health
 * Returns roll_no, problem (2), and commit hash from environment/git.
 */
export async function GET() {
  const rollNo =
    process.env.ROLL_NO ||
    process.env.STUDENT_ROLL_NO ||
    "CONFIGURE_ROLL_NO_ENV";
  const commit = resolveCommitHash();

  return NextResponse.json(
    {
      roll_no: rollNo,
      problem: 2,
      commit,
    },
    { status: 200 }
  );
}
