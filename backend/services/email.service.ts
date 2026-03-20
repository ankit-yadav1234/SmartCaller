import nodemailer, { Transporter } from "nodemailer";
import dotenv from "dotenv";
import { AIService } from "./ai.service";

dotenv.config();

export interface EmailRecipient {
  email: string;
  name?: string;
  customData?: Record<string, any>;
}

export interface BulkEmailOptions {
  recipients: EmailRecipient[];
  subjectTemplate: string;
  bodyTemplate: string; // Plain text or HTML template with {{name}}, {{email}}, etc.
  isHtml?: boolean;
  delayMs?: number; // Delay between sends (default: 1200ms to stay within Gmail limits)
  fromName?: string;
}

export interface AutoReplyOptions {
  senderEmail: string;
  senderName?: string;
  subject: string;
  body: string;
  companyName?: string;
  customInstructions?: string;
  sendImmediately?: boolean;
}

export class EmailService {
  private static transporter: Transporter | null = null;

  /**
   * Initializes or returns the cached nodemailer transporter
   */
  private static getTransporter(): Transporter {
    if (this.transporter) return this.transporter;

    const user = process.env.GMAIL_USER || process.env.SMTP_USER;
    const pass = process.env.GMAIL_APP_PASSWORD || process.env.SMTP_PASS;

    if (!user || !pass) {
      console.warn(
        "[EmailService] Warning: GMAIL_USER or GMAIL_APP_PASSWORD is not configured in .env"
      );
    }

    // Support both direct Gmail service and custom SMTP servers
    if (process.env.SMTP_HOST) {
      this.transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT) || 587,
        secure: process.env.SMTP_SECURE === "true",
        auth: { user, pass },
      });
    } else {
      // Default to Google Gmail SMTP
      this.transporter = nodemailer.createTransport({
        service: "gmail",
        auth: { user, pass },
      });
    }

    return this.transporter;
  }

  /**
   * Tests the SMTP / Gmail authentication credentials
   */
  static async verifyConnection(): Promise<{ success: boolean; message: string }> {
    try {
      const user = process.env.GMAIL_USER || process.env.SMTP_USER;
      const pass = process.env.GMAIL_APP_PASSWORD || process.env.SMTP_PASS;

      if (!user || !pass) {
        return {
          success: false,
          message: "GMAIL_USER or GMAIL_APP_PASSWORD missing in backend .env",
        };
      }

      const transporter = this.getTransporter();
      await transporter.verify();
      return {
        success: true,
        message: `Successfully authenticated with Gmail SMTP for account: ${user}`,
      };
    } catch (error: any) {
      return {
        success: false,
        message: `SMTP Authentication failed: ${error.message || error}`,
      };
    }
  }

  /**
   * Sends a single email
   */
  static async sendEmail(params: {
    to: string;
    subject: string;
    text?: string;
    html?: string;
    fromName?: string;
    inReplyTo?: string;
    references?: string;
  }): Promise<{ success: boolean; messageId?: string; error?: string }> {
    try {
      const transporter = this.getTransporter();
      const user = process.env.GMAIL_USER || process.env.SMTP_USER;
      const fromName = params.fromName || process.env.EMAIL_FROM_NAME || "SmartCaller AI";
      const fromAddress = user ? `"${fromName}" <${user}>` : fromName;

      const info = await transporter.sendMail({
        from: fromAddress,
        to: params.to,
        subject: params.subject,
        text: params.text,
        html: params.html,
        inReplyTo: params.inReplyTo,
        references: params.references,
      });

      console.log(`[EmailService] Email sent successfully to ${params.to} (ID: ${info.messageId})`);
      return { success: true, messageId: info.messageId };
    } catch (error: any) {
      console.error(`[EmailService] Error sending email to ${params.to}:`, error.message || error);
      return { success: false, error: error.message || String(error) };
    }
  }

  /**
   * Sends bulk emails with variable replacement and rate limiting
   */
  static async sendBulkEmails(
    options: BulkEmailOptions,
    onProgress?: (progress: { current: number; total: number; successCount: number; failCount: number }) => void
  ): Promise<{
    total: number;
    successCount: number;
    failCount: number;
    results: Array<{ email: string; success: boolean; messageId?: string; error?: string }>;
  }> {
    const {
      recipients,
      subjectTemplate,
      bodyTemplate,
      isHtml = true,
      delayMs = 1200,
      fromName,
    } = options;

    const results: Array<{ email: string; success: boolean; messageId?: string; error?: string }> = [];
    let successCount = 0;
    let failCount = 0;

    console.log(`[EmailService] Starting bulk email job for ${recipients.length} recipients...`);

    for (let i = 0; i < recipients.length; i++) {
      const recipient = recipients[i];
      if (!recipient.email || !recipient.email.includes("@")) {
        failCount++;
        results.push({ email: recipient.email || "unknown", success: false, error: "Invalid email address" });
        continue;
      }

      // Merge variables into subject and body
      const mergedSubject = this.interpolate(subjectTemplate, recipient);
      const mergedBody = this.interpolate(bodyTemplate, recipient);

      const sendResult = await this.sendEmail({
        to: recipient.email,
        subject: mergedSubject,
        ...(isHtml ? { html: mergedBody, text: this.stripHtml(mergedBody) } : { text: mergedBody }),
        fromName,
      });

      if (sendResult.success) {
        successCount++;
        results.push({ email: recipient.email, success: true, messageId: sendResult.messageId });
      } else {
        failCount++;
        results.push({ email: recipient.email, success: false, error: sendResult.error });
      }

      if (onProgress) {
        onProgress({ current: i + 1, total: recipients.length, successCount, failCount });
      }

      // Throttle delay to maintain domain reputation and prevent Gmail SMTP rate-limit bans
      if (i < recipients.length - 1 && delayMs > 0) {
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    }

    console.log(
      `[EmailService] Bulk email completed. Sent: ${successCount}, Failed: ${failCount}, Total: ${recipients.length}`
    );

    return {
      total: recipients.length,
      successCount,
      failCount,
      results,
    };
  }

  /**
   * Reads an incoming client email, analyzes it with Gemini AI, and crafts/sends an intelligent auto-reply
   */
  static async autoRespondToEmail(options: AutoReplyOptions): Promise<{
    draft: {
      subject: string;
      replyText: string;
      replyHtml: string;
      sentiment: string;
      keyIntent: string;
      shouldAutoReply: boolean;
    };
    sendResult?: { success: boolean; messageId?: string; error?: string };
  }> {
    const {
      senderEmail,
      senderName,
      subject,
      body,
      companyName,
      customInstructions,
      sendImmediately = true,
    } = options;

    console.log(`[EmailService] Analyzing incoming email from ${senderEmail} with Gemini AI...`);

    // 1. Generate smart reply with Gemini
    const draft = await AIService.generateEmailResponse({
      senderName,
      senderEmail,
      subject,
      body,
      companyName,
      customInstructions,
    });

    console.log(`[EmailService] Gemini draft generated: intent="${draft.keyIntent}", sentiment="${draft.sentiment}"`);

    let sendResult;
    // 2. Automatically dispatch reply if requested
    if (sendImmediately && draft.shouldAutoReply) {
      sendResult = await this.sendEmail({
        to: senderEmail,
        subject: draft.subject,
        text: draft.replyText,
        html: draft.replyHtml,
      });
    }

    return {
      draft,
      sendResult,
    };
  }

  /**
   * Helper: Interpolates {{name}}, {{email}}, and customData variables into a template string
   */
  private static interpolate(template: string, recipient: EmailRecipient): string {
    let result = template;
    const data: Record<string, any> = {
      email: recipient.email,
      name: recipient.name || recipient.email.split("@")[0],
      ...(recipient.customData || {}),
    };

    for (const [key, val] of Object.entries(data)) {
      const regex = new RegExp(`\\{\\{\\s*${key}\\s*\\}\\}`, "gi");
      result = result.replace(regex, String(val ?? ""));
    }

    return result;
  }

  /**
   * Helper: Strips HTML tags for plain text fallback
   */
  private static stripHtml(html: string): string {
    return html.replace(/<[^>]*>?/gm, "").trim();
  }
}
