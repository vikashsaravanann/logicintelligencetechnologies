/** The answers to a job application, with the words of the email. A personal message is added below the text. */
export const APPLICATION_ANSWERS = {
  declined: {
    button: "Decline",
    label: "Not selected",
    text: (role: string) => `Thank you for your application for ${role} and for the time you took. We have read it carefully. This time we have decided for somebody else or for another profile. You are welcome to apply again, also for another role.`,
    hint: "Add a personal message (optional)",
  },
  information: {
    button: "Send Information",
    label: "Information for you",
    text: (role: string) => `Thank you for your application for ${role}. We have some information for you.`,
    hint: "What do you want to tell or ask this person?",
  },
} as const;

export type ApplicationAnswer = keyof typeof APPLICATION_ANSWERS;

/** How the admin area shows the status of an application. */
export function applicationStatus(row: { pipeline_stage: string | null; last_replied_at: string | null }): { label: string; tone: "wait" | "good" | "done" } {
  if (row.pipeline_stage === "accepted") return { label: "Accepted", tone: "good" };
  if (row.pipeline_stage === "declined") return { label: "Declined", tone: "done" };
  return row.last_replied_at ? { label: "Information sent", tone: "done" } : { label: "Waiting for your answer", tone: "wait" };
}
