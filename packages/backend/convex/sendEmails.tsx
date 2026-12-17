"use node";
import { components } from "./_generated/api";
import { Resend } from "@convex-dev/resend";
import { internalAction } from "./_generated/server";
import { monitored } from "./sentry";
import { v } from "convex/values";
import { render } from "@react-email/render";
import {
  Html,
  Head,
  Body,
  Container,
  Text,
  Button,
  Section,
} from "@react-email/components";

export const resend: Resend = new Resend(components.resend, {
  testMode: false,
});

function ResetPasswordEmail({ url }: { url: string }) {
  return (
    <Html>
      <Head />
      <Body style={{ backgroundColor: "#f6f9fc", fontFamily: "sans-serif" }}>
        <Container
          style={{
            backgroundColor: "#ffffff",
            padding: "40px",
            borderRadius: "8px",
            margin: "40px auto",
            maxWidth: "480px",
          }}
        >
          <Text
            style={{
              fontSize: "20px",
              fontWeight: "bold",
              marginBottom: "16px",
            }}
          >
            Reset your password
          </Text>
          <Text
            style={{ fontSize: "14px", color: "#555", marginBottom: "24px" }}
          >
            Click the button below to reset your password. This link will expire
            shortly.
          </Text>
          <Section style={{ textAlign: "center" as const }}>
            <Button
              href={url}
              style={{
                backgroundColor: "#000",
                color: "#fff",
                padding: "12px 24px",
                borderRadius: "6px",
                fontSize: "14px",
                textDecoration: "none",
              }}
            >
              Reset password
            </Button>
          </Section>
          <Text style={{ fontSize: "12px", color: "#999", marginTop: "24px" }}>
            If you didn't request a password reset, you can safely ignore this
            email.
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

export const sendResetPasswordEmail = internalAction({
  args: {
    from: v.string(),
    to: v.string(),
    url: v.string(),
  },
  handler: (ctx, { from, to, url }) => monitored(ctx, "sendEmails:sendResetPasswordEmail", async () => {
    const html = await render(<ResetPasswordEmail url={url} />);

    await resend.sendEmail(ctx, {
      from,
      to,
      subject: "Reset your password",
      html,
    });
  }),
});

function VerificationEmail({ url, newEmail }: { url: string; newEmail?: string }) {
  return (
    <Html>
      <Head />
      <Body style={{ backgroundColor: "#f6f9fc", fontFamily: "sans-serif" }}>
        <Container
          style={{
            backgroundColor: "#ffffff",
            padding: "40px",
            borderRadius: "8px",
            margin: "40px auto",
            maxWidth: "480px",
          }}
        >
          <Text
            style={{
              fontSize: "20px",
              fontWeight: "bold",
              marginBottom: "16px",
            }}
          >
            {newEmail ? "Confirm your email change" : "Verify your email"}
          </Text>
          <Text
            style={{ fontSize: "14px", color: "#555", marginBottom: "24px" }}
          >
            {newEmail
              ? `Approve the change to ${newEmail}. We will then send a verification link to that address.`
              : "Click the button below to verify your email address. This link will expire shortly."}
          </Text>
          <Section style={{ textAlign: "center" as const }}>
            <Button
              href={url}
              style={{
                backgroundColor: "#000",
                color: "#fff",
                padding: "12px 24px",
                borderRadius: "6px",
                fontSize: "14px",
                textDecoration: "none",
              }}
            >
              {newEmail ? "Approve email change" : "Verify email"}
            </Button>
          </Section>
          <Text style={{ fontSize: "12px", color: "#999", marginTop: "24px" }}>
            If you did not request this, do not click the button.
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

export const sendVerificationEmail = internalAction({
  args: {
    from: v.string(),
    to: v.string(),
    url: v.string(),
    newEmail: v.optional(v.string()),
  },
  handler: (ctx, { from, to, url, newEmail }) => monitored(ctx, "sendEmails:sendVerificationEmail", async () => {
    const html = await render(<VerificationEmail url={url} newEmail={newEmail} />);

    await resend.sendEmail(ctx, {
      from,
      to,
      subject: newEmail ? "Confirm your email change" : "Verify your email",
      html,
    });
  }),
});
