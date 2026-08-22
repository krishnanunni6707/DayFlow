import { Resend } from "resend";

const resendApiKey = process.env.RESEND_API_KEY;
const resend = resendApiKey ? new Resend(resendApiKey) : null;

export async function sendLeaveDecisionEmail(
  to: string,
  status: "approved" | "rejected",
  comment?: string
) {
  if (!to) {
    console.warn("[sendLeaveDecisionEmail] No recipient email provided.");
    return;
  }

  if (!resend) {
    console.log(
      `[Resend Notice] RESEND_API_KEY is not set. Simulating email to ${to}: Leave request ${status}. Comment: ${comment ?? "N/A"}`
    );
    return;
  }

  try {
    await resend.emails.send({
      from: "onboarding@resend.dev",
      to,
      subject: `Leave request ${status}`,
      html: `<p>Your leave request was <strong>${status}</strong>.</p>${
        comment ? `<p>Comment: ${comment}</p>` : ""
      }`,
    });
    console.log(`[sendLeaveDecisionEmail] Email sent to ${to} for status: ${status}`);
  } catch (err) {
    console.error("[sendLeaveDecisionEmail] Failed to send email:", err);
  }
}
