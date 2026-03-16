import { Request, Response } from "express";
import { EmailService, EmailRecipient } from "../services/email.service";
import { InboxWatcherService } from "../services/inboxWatcher.service";

export const triggerInboxCheck = async (req: Request, res: Response) => {
  try {
    const count = await InboxWatcherService.checkAndRespond();
    res.json({ success: true, message: `Checked inbox. Auto-replied to ${count} new email(s).`, count });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message || error });
  }
};

export const verifyEmailConnection = async (req: Request, res: Response) => {
  try {
    const result = await EmailService.verifyConnection();
    res.json(result);
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || error });
  }
};

export const sendSingleEmail = async (req: Request, res: Response) => {
  try {
    const { to, subject, html, text, fromName } = req.body;
    if (!to || !subject || (!html && !text)) {
      return res.status(400).json({ error: "Missing required fields: to, subject, and body (html or text)" });
    }

    const result = await EmailService.sendEmail({
      to,
      subject,
      html,
      text,
      fromName,
    });

    if (result.success) {
      return res.json({ success: true, message: "Email sent successfully", messageId: result.messageId });
    } else {
      return res.status(500).json({ success: false, error: result.error });
    }
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message || error });
  }
};

export const sendBulkEmails = async (req: Request, res: Response) => {
  try {
    const {
      recipients,
      subjectTemplate,
      bodyTemplate,
      isHtml = true,
      delayMs = 1200,
      fromName,
    } = req.body;

    if (!Array.isArray(recipients) || recipients.length === 0) {
      return res.status(400).json({ error: "Recipients array must contain at least one valid recipient" });
    }

    if (!subjectTemplate || !bodyTemplate) {
      return res.status(400).json({ error: "subjectTemplate and bodyTemplate are required" });
    }

    // Process bulk send
    const summary = await EmailService.sendBulkEmails({
      recipients,
      subjectTemplate,
      bodyTemplate,
      isHtml,
      delayMs: Number(delayMs) || 1200,
      fromName,
    });

    res.json({
      success: true,
      message: `Bulk email campaign completed. ${summary.successCount}/${summary.total} sent successfully.`,
      summary,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message || error });
  }
};

export const autoReplyToEmail = async (req: Request, res: Response) => {
  try {
    const {
      senderEmail,
      senderName,
      subject,
      body,
      companyName,
      customInstructions,
      sendImmediately = true,
    } = req.body;

    if (!senderEmail || !subject || !body) {
      return res.status(400).json({ error: "senderEmail, subject, and body are required to process email" });
    }

    const result = await EmailService.autoRespondToEmail({
      senderEmail,
      senderName,
      subject,
      body,
      companyName,
      customInstructions,
      sendImmediately: Boolean(sendImmediately),
    });

    res.json({
      success: true,
      draft: result.draft,
      sendResult: result.sendResult,
      status: result.sendResult?.success ? "REPLIED" : (sendImmediately ? "FAILED_TO_SEND" : "DRAFT_ONLY"),
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message || error });
  }
};

export const previewAiDraft = async (req: Request, res: Response) => {
  try {
    const { senderEmail, senderName, subject, body, companyName, customInstructions } = req.body;

    if (!subject || !body) {
      return res.status(400).json({ error: "subject and body are required to generate AI preview" });
    }

    const result = await EmailService.autoRespondToEmail({
      senderEmail: senderEmail || "preview@example.com",
      senderName: senderName || "Inquiring Customer",
      subject,
      body,
      companyName,
      customInstructions,
      sendImmediately: false,
    });

    res.json({
      success: true,
      draft: result.draft,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message || error });
  }
};

