import { Resend } from "resend";
import { env } from "../config/env";

const resend = new Resend(env.RESEND_API_KEY);
const fromEmail = env.RESEND_FROM_EMAIL;

type EmailMessage = {
  to: string;
  subject: string;
} & (
  | { html: string; text?: string }
  | { text: string; html?: string }
);

export const sendEmail = async (message: EmailMessage): Promise<void> => {
  const { error } = await resend.emails.send({
    ...message,
    from: `PayDesk <${fromEmail}>`,
  });

  if (error) {
    throw new Error(`Resend failed to send email: ${error.message}`);
  }
};
