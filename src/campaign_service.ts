import { z } from "zod";
import { infrai, requestKey } from "./infrai_email.ts";

export const matterIntake = z.object({
  matterId: z.string().min(1),
  clientName: z.string().min(1),
  clientEmail: z.string().email(),
  deadline: z.string().date()
});
export type MatterIntake = z.infer<typeof matterIntake>;

export type CampaignResult = {
  matterId: string;
  messageId: string;
  state: "sent";
  nextAction: "follow_up_after_open" | "follow_up_after_bounce" | "follow_up_pending";
};

export async function deliverMatter(intake: MatterIntake): Promise<CampaignResult> {
  const matter = matterIntake.parse(intake);
  const reply = await infrai.email.send({
    to: matter.clientEmail,
    subject: `Signature request for matter ${matter.matterId}`,
    html: `<p>Hello ${matter.clientName},</p><p>Please review and sign the matter documents before ${matter.deadline}.</p>`
  }, requestKey());
  const events = await infrai.email.event.list(reply.message_id) as Array<{ type?: string }>;
  const opened = events.some((event) => event.type === "open");
  const bounced = events.some((event) => event.type === "bounce");
  return { matterId: matter.matterId, messageId: reply.message_id, state: "sent", nextAction: bounced ? "follow_up_after_bounce" : opened ? "follow_up_after_open" : "follow_up_pending" };
}

if (import.meta.main) {
  const email = process.env.DEMO_EMAIL_TO;
  if (!email) throw new Error("DEMO_EMAIL_TO is required");
  console.log(await deliverMatter({ matterId: "matter-demo", clientName: "Jordan Lee", clientEmail: email, deadline: "2026-12-15" }));
}
