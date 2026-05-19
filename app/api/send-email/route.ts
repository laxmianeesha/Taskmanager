import { NextResponse } from "next/server"
import nodemailer from "nodemailer"

export const runtime = "nodejs"

export async function POST(req: Request) {
  const { to, subject, text } = await req.json()

  if (!to || !subject || !text) {
    return NextResponse.json({ error: "Missing email payload." }, { status: 400 })
  }

  const host = process.env.SMTP_HOST
  const port = process.env.SMTP_PORT
  const user = process.env.SMTP_USER
  const pass = process.env.SMTP_PASS
  const from = process.env.EMAIL_FROM || user

  if (!host || !port || !user || !pass || !from) {
    return NextResponse.json(
      { error: "SMTP settings are not configured. Set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, and EMAIL_FROM." },
      { status: 500 }
    )
  }

  const transporter = nodemailer.createTransport({
    host,
    port: Number(port),
    secure: process.env.SMTP_SECURE === "true",
    auth: {
      user,
      pass,
    },
  })

  try {
    await transporter.sendMail({
      from,
      to,
      subject,
      text,
          html: `
      <div style="font-family: Arial, sans-serif; color: #111; line-height:1.5; padding:20px;">
        <div style="max-width:600px; margin:0 auto; border:1px solid #e5e7eb; border-radius:16px; box-shadow:0 8px 24px rgba(15,23,42,.08); overflow:hidden;">
          <div style="background:#2563eb; color:#fff; padding:24px; text-align:center;">
            <h1 style="margin:0; font-size:24px;">${subject}</h1>
          </div>
          <div style="padding:24px;">
            <p style="margin:0 0 16px; font-size:16px;">
              ${text.replace(/\n/g, "<br/>")}
            </p>
            <div style="margin-top:24px; padding:16px; background:#f8fafc; border-radius:12px;">
              <p style="margin:0; color:#475569; font-size:14px;">
                Sent from your task manager app.
              </p>
            </div>
          </div>
        </div>
      </div>
      `,
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Email send error:", error)
    return NextResponse.json({ error: "Failed to send email." }, { status: 500 })
  }
}
