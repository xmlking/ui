import type * as React from "react";
import {
  Body,
  Button,
  Column,
  Container,
  Head,
  Html,
  Img,
  Link,
  Preview,
  Row,
  Section,
  Text,
} from "react-email";

// Inline styles and tables only: email clients ignore stylesheets, flexbox and gradients.

/** Who the email is from. Pass your own to every template, or change the default here. */
export type EmailBrand = {
  name: string;
  /** Your site, linked from the header and footer. */
  url: string;
  /** Buttons, the stripe under the header and the details panel. */
  accent: string;
  /** A square image, at least 64px; without one, the header draws the four-square mark. */
  logoUrl?: string;
};

export const defaultBrand: EmailBrand = {
  name: "xmlking/ui",
  url: "https://xmlking.github.io/ui",
  accent: "#7c3aed",
};

/** Where a request came from, shown so the reader can tell whether it was them. */
export type EmailRequest = {
  /** Like "Chrome on macOS". */
  device?: string;
  location?: string;
  ip?: string;
  time?: Date;
};

const font = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
const mono = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
const ink = "#09090b";
const body = "#3f3f46";
const muted = "#71717a";
const line = "#e4e4e7";
const wash = "#fafafa";
const amber = "#f59e0b";

function Mark({ brand }: { brand: EmailBrand }) {
  if (brand.logoUrl) {
    return <Img alt="" height="32" src={brand.logoUrl} style={{ borderRadius: 8 }} width="32" />;
  }
  const square = (color: string) => (
    <td style={{ width: 12, height: 12, backgroundColor: color, borderRadius: 3 }} />
  );
  return (
    <table
      cellPadding={0}
      cellSpacing={3}
      role="presentation"
      style={{ borderCollapse: "separate" }}
    >
      <tbody>
        <tr>
          {square(brand.accent)}
          {square("#fafafa")}
        </tr>
        <tr>
          {square("#fafafa")}
          {square("#52525b")}
        </tr>
      </tbody>
    </table>
  );
}

/**
 * The frame of every email: a dark header with the brand and what the email is (`label`), an
 * accent stripe, a card with the title and content, and a footer that says who sent it.
 */
export function EmailLayout({
  brand = defaultBrand,
  preview,
  label,
  title,
  children,
  footer,
  tone = "default",
}: {
  brand?: EmailBrand;
  /** `security` marks an alert, like a new sign-in, in amber instead of the brand's accent. */
  tone?: "default" | "security";
  /** The inbox preview line, after the subject. */
  preview: string;
  /** Like "Sign-in link", on the right of the header. */
  label: string;
  title: string;
  children: React.ReactNode;
  /** Why the reader got this, under the card. */
  footer: string;
}) {
  const stripe = tone === "security" ? amber : brand.accent;
  return (
    <Html lang="en">
      <Head>
        <meta content="light" name="color-scheme" />
        <meta content="light" name="supported-color-schemes" />
      </Head>
      <Preview>{preview}</Preview>
      <Body
        style={{ margin: 0, padding: "32px 12px", backgroundColor: "#f4f4f5", fontFamily: font }}
      >
        <Container style={{ maxWidth: 560, margin: "0 auto" }}>
          <Section
            style={{ backgroundColor: ink, borderRadius: "16px 16px 0 0", padding: "24px 32px" }}
          >
            <Row>
              <Column style={{ width: 40, verticalAlign: "middle" }}>
                <Link href={brand.url}>
                  <Mark brand={brand} />
                </Link>
              </Column>
              <Column style={{ verticalAlign: "middle" }}>
                <Link
                  href={brand.url}
                  style={{
                    color: "#fafafa",
                    fontSize: 18,
                    fontWeight: 700,
                    textDecoration: "none",
                  }}
                >
                  {brand.name}
                </Link>
              </Column>
              <Column align="right" style={{ verticalAlign: "middle" }}>
                <span
                  style={{
                    display: "inline-block",
                    padding: "4px 12px",
                    border: `1px solid ${tone === "security" ? amber : "#3f3f46"}`,
                    borderRadius: 999,
                    color: tone === "security" ? amber : "#d4d4d8",
                    fontSize: 12,
                    fontWeight: 600,
                    letterSpacing: "0.04em",
                    textTransform: "uppercase",
                  }}
                >
                  {label}
                </span>
              </Column>
            </Row>
          </Section>
          <Section style={{ height: 4, lineHeight: "4px", fontSize: 0, backgroundColor: stripe }}>
            &nbsp;
          </Section>
          <Section
            style={{
              backgroundColor: "#ffffff",
              border: `1px solid ${line}`,
              borderTop: "none",
              borderRadius: "0 0 16px 16px",
              padding: "36px 32px 32px",
            }}
          >
            <Text
              style={{
                margin: "0 0 12px",
                color: ink,
                fontSize: 28,
                fontWeight: 800,
                letterSpacing: "-0.02em",
                lineHeight: "34px",
              }}
            >
              {title}
            </Text>
            {children}
          </Section>
          <Text
            style={{
              margin: "24px 16px 4px",
              color: muted,
              fontSize: 12,
              lineHeight: "18px",
              textAlign: "center",
            }}
          >
            {footer}
          </Text>
          <Text
            style={{
              margin: "0 16px",
              color: muted,
              fontSize: 12,
              lineHeight: "18px",
              textAlign: "center",
            }}
          >
            <Link href={brand.url} style={{ color: muted, textDecoration: "underline" }}>
              {brand.name}
            </Link>
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

export function EmailText({ children }: { children: React.ReactNode }) {
  return (
    <Text style={{ margin: "0 0 16px", color: body, fontSize: 16, lineHeight: "26px" }}>
      {children}
    </Text>
  );
}

/** The one thing to do, with the link written out under it for when the button doesn't work. */
export function EmailAction({
  brand = defaultBrand,
  href,
  children,
  fallback,
}: {
  brand?: EmailBrand;
  href: string;
  children: React.ReactNode;
  /** Like "Button not working? Paste this link into your browser:". */
  fallback: string;
}) {
  return (
    <Section style={{ margin: "8px 0 24px" }}>
      <Button
        href={href}
        style={{
          display: "inline-block",
          padding: "14px 28px",
          borderRadius: 10,
          backgroundColor: brand.accent,
          color: "#ffffff",
          fontSize: 16,
          fontWeight: 700,
          textDecoration: "none",
        }}
      >
        {children}
      </Button>
      <Text style={{ margin: "20px 0 6px", color: muted, fontSize: 13, lineHeight: "20px" }}>
        {fallback}
      </Text>
      <Text
        style={{
          margin: 0,
          padding: "10px 12px",
          borderRadius: 8,
          backgroundColor: wash,
          border: `1px solid ${line}`,
          fontFamily: mono,
          fontSize: 12,
          lineHeight: "18px",
          wordBreak: "break-all",
        }}
      >
        <Link href={href} style={{ color: body, textDecoration: "none" }}>
          {href}
        </Link>
      </Text>
    </Section>
  );
}

/** A one-time code, a box per character, large enough to read across a room. */
export function EmailCode({ code, label }: { code: string; label: string }) {
  return (
    <Section style={{ margin: "8px 0 20px" }}>
      <table
        aria-label={label}
        cellPadding={0}
        cellSpacing={6}
        role="presentation"
        style={{ borderCollapse: "separate", margin: "0 -6px" }}
      >
        <tbody>
          <tr>
            {code.split("").map((character, index) => (
              <td
                // A code's characters repeat, so their position is their identity.
                key={index}
                style={{
                  width: 48,
                  height: 60,
                  textAlign: "center",
                  verticalAlign: "middle",
                  border: `1px solid ${line}`,
                  borderRadius: 12,
                  backgroundColor: wash,
                  color: ink,
                  fontFamily: mono,
                  fontSize: 30,
                  fontWeight: 700,
                }}
              >
                {character}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </Section>
  );
}

/** "Expires in 1 hour", as a small pill. */
export function EmailExpiry({ children }: { children: React.ReactNode }) {
  return (
    <Text style={{ margin: "0 0 24px" }}>
      <span
        style={{
          display: "inline-block",
          padding: "4px 12px",
          borderRadius: 999,
          backgroundColor: "#f4f4f5",
          color: body,
          fontSize: 13,
          fontWeight: 600,
        }}
      >
        {children}
      </span>
    </Text>
  );
}

const dateTime = new Intl.DateTimeFormat("en", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "UTC",
});

/** Where the request came from, so a reader who didn't make it can tell. */
export function EmailDetails({
  brand = defaultBrand,
  title,
  request,
  labels,
  tone = "default",
}: {
  brand?: EmailBrand;
  /** `security` matches an alert's amber header. */
  tone?: "default" | "security";
  title: string;
  request?: EmailRequest;
  labels: { device: string; location: string; ip: string; time: string };
}) {
  const rows = [
    [labels.device, request?.device],
    [labels.location, request?.location],
    [labels.ip, request?.ip],
    [labels.time, request?.time && `${dateTime.format(request.time)} UTC`],
  ].filter((row): row is [string, string] => Boolean(row[1]));
  if (rows.length === 0) return null;
  return (
    <Section
      style={{
        margin: "0 0 24px",
        padding: "14px 18px",
        borderLeft: `3px solid ${tone === "security" ? amber : brand.accent}`,
        borderRadius: 8,
        backgroundColor: wash,
      }}
    >
      <Text style={{ margin: "0 0 8px", color: ink, fontSize: 13, fontWeight: 700 }}>{title}</Text>
      {rows.map(([label, value]) => (
        <Row key={label}>
          <Column
            style={{
              width: 96,
              color: muted,
              fontSize: 13,
              lineHeight: "22px",
              verticalAlign: "top",
            }}
          >
            {label}
          </Column>
          <Column style={{ color: body, fontSize: 13, lineHeight: "22px" }}>{value}</Column>
        </Row>
      ))}
    </Section>
  );
}

/** An email address change: the old one struck through, then the new one. */
export function EmailFromTo({
  from,
  to,
  labels,
}: {
  from: string;
  to: string;
  labels: { from: string; to: string };
}) {
  const cell = { padding: "10px 14px", fontSize: 14, lineHeight: "20px" };
  return (
    <table
      cellPadding={0}
      cellSpacing={0}
      role="presentation"
      style={{
        width: "100%",
        margin: "0 0 20px",
        border: `1px solid ${line}`,
        borderRadius: 10,
        borderCollapse: "separate",
      }}
    >
      <tbody>
        <tr>
          <td style={{ ...cell, width: 64, color: muted }}>{labels.from}</td>
          <td style={{ ...cell, color: muted, textDecoration: "line-through" }}>{from}</td>
        </tr>
        <tr>
          <td style={{ ...cell, width: 64, color: muted, borderTop: `1px solid ${line}` }}>
            {labels.to}
          </td>
          <td style={{ ...cell, color: ink, fontWeight: 700, borderTop: `1px solid ${line}` }}>
            {to}
          </td>
        </tr>
      </tbody>
    </table>
  );
}

/** The closing line: what to do if the reader didn't ask for this. */
export function EmailNote({ children }: { children: React.ReactNode }) {
  return (
    <Text
      style={{
        margin: 0,
        paddingTop: 20,
        borderTop: `1px solid ${line}`,
        color: muted,
        fontSize: 13,
        lineHeight: "20px",
      }}
    >
      {children}
    </Text>
  );
}

/** The request detail labels every template shares. */
export const requestLabels = {
  requestedFrom: "Requested from",
  device: "Device",
  location: "Location",
  ip: "IP address",
  time: "Time",
};

/** "5 minutes", "1 hour", "2 hours": how long a link or code lasts, in words. */
export function duration(minutes: number) {
  if (minutes % 60 === 0) {
    const hours = minutes / 60;
    return `${hours} ${hours === 1 ? "hour" : "hours"}`;
  }
  return `${minutes} ${minutes === 1 ? "minute" : "minutes"}`;
}

/** Fills `{name}` placeholders, like the auth suite's text. */
export function fill(text: string, values: Record<string, string | number | undefined>) {
  return text.replace(/\{(\w+)\}/g, (placeholder, name: string) =>
    values[name] === undefined ? placeholder : String(values[name]),
  );
}
