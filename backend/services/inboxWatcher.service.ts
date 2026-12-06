import tls from "tls";
import fs from "fs";
import path from "path";
import dotenv from "dotenv";
import { EmailService } from "./email.service";

dotenv.config();

const REPLIED_STORE_PATH = process.env.VERCEL
  ? "/tmp/replied_emails.json"
  : path.resolve(__dirname, "../../data/replied_emails.json");

export class InboxWatcherService {
  private static isRunning = false;
  private static pollTimer: NodeJS.Timeout | null = null;
  private static isChecking = false;
  private static repliedMessageIds = new Set<string>();

  private static loadRepliedCache() {
    try {
      if (fs.existsSync(REPLIED_STORE_PATH)) {
        const raw = fs.readFileSync(REPLIED_STORE_PATH, "utf8");
        const list = JSON.parse(raw);
        if (Array.isArray(list)) {
          list.forEach((id) => this.repliedMessageIds.add(id));
        }
      }
    } catch (e) {
      console.warn("[InboxWatcher] Could not load replied cache:", e);
    }
  }

  private static saveRepliedCache() {
    try {
      const dir = path.dirname(REPLIED_STORE_PATH);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(REPLIED_STORE_PATH, JSON.stringify(Array.from(this.repliedMessageIds), null, 2));
    } catch (e) {
      console.warn("[InboxWatcher] Could not save replied cache:", e);
    }
  }

  /**
   * Starts the background Gmail Inbox polling loop
   */
  static start(intervalMs = 20000) {
    if (this.isRunning) return;
    this.isRunning = true;
    this.loadRepliedCache();
    console.log(`[InboxWatcher] 🚀 Gmail Auto-Responder Watcher started (Polling every ${intervalMs / 1000}s)`);

    // Run first check after 2 seconds
    setTimeout(() => this.checkAndRespond(), 2000);
    this.pollTimer = setInterval(() => this.checkAndRespond(), intervalMs);
  }

  /**
   * Stops the background watcher
   */
  static stop() {
    this.isRunning = false;
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
    console.log("[InboxWatcher] Stopped Gmail Auto-Responder Watcher.");
  }

  /**
   * Checks Gmail IMAP for recent customer messages and auto-responds with Gemini AI
   */
  static async checkAndRespond(): Promise<number> {
    if (this.isChecking) return 0;
    this.isChecking = true;

    const user = process.env.GMAIL_USER;
    const rawPass = process.env.GMAIL_APP_PASSWORD;

    if (!user || !rawPass) {
      this.isChecking = false;
      return 0;
    }

    const pass = rawPass.replace(/\s+/g, "");

    return new Promise((resolve) => {
      let respondedCount = 0;
      let buffer = "";
      let step = 0;
      let totalExists = 0;

      const finish = () => {
        this.isChecking = false;
        resolve(respondedCount);
      };

      const socket = tls.connect(
        993,
        "imap.gmail.com",
        {
          servername: "imap.gmail.com",
          rejectUnauthorized: false,
        },
        () => {
          socket.on("data", async (chunk) => {
            const str = chunk.toString("utf8");
            buffer += str;

            if (step === 0 && buffer.includes("* OK")) {
              buffer = "";
              step = 1;
              socket.write(`a001 LOGIN ${user} "${pass}"\r\n`);
            } else if (step === 1 && buffer.includes("a001 OK")) {
              buffer = "";
              step = 2;
              socket.write(`a002 SELECT INBOX\r\n`);
            } else if (step === 2 && buffer.includes("a002 OK")) {
              const countMatch = buffer.match(/\* (\d+) EXISTS/);
              totalExists = countMatch ? parseInt(countMatch[1]) : 0;
              buffer = "";

              if (totalExists === 0) {
                socket.write(`a005 LOGOUT\r\n`);
                step = 99;
                return;
              }

              // Check latest 4 messages so even if user reads it on phone (marked read), we catch it!
              const start = Math.max(1, totalExists - 3);
              step = 3;
              socket.write(
                `a003 FETCH ${start}:${totalExists} (BODY[HEADER.FIELDS (FROM SUBJECT MESSAGE-ID)] BODY[TEXT]<0.800>)\r\n`
              );
            } else if (step === 3 && buffer.includes("a003 OK")) {
              const fullResponse = buffer;
              buffer = "";

              // Cleanly disconnect socket before processing AI and replies
              socket.write(`a005 LOGOUT\r\n`);
              step = 99;

              // Parse each message chunk separated by `* <num> FETCH`
              const chunks = fullResponse.split(/\* \d+ FETCH/);

              for (let i = 1; i < chunks.length; i++) {
                const chunk = chunks[i];

                const fromMatch = chunk.match(/From:\s*([^\r\n]+)/i);
                const subjectMatch = chunk.match(/Subject:\s*([^\r\n]+)/i);
                const msgIdMatch = chunk.match(/Message-ID:\s*([^\r\n]+)/i);

                const fromRaw = fromMatch ? fromMatch[1].trim() : "";
                const subject = subjectMatch ? subjectMatch[1].trim() : "Inquiry";
                const messageId = msgIdMatch ? msgIdMatch[1].trim() : "";

                if (!fromRaw || !messageId) continue;

                // Extract pure email and sender name
                let senderEmail = "";
                let senderName = "Valued Customer";

                const emailInBrackets = fromRaw.match(/<([^>]+)>/);
                if (emailInBrackets) {
                  senderEmail = emailInBrackets[1].trim();
                  senderName = fromRaw.replace(/<[^>]+>/, "").trim().replace(/"/g, "") || senderName;
                } else {
                  senderEmail = fromRaw.trim();
                }

                // Skip self, empty email, bots, notifications, bank alerts
                const isSelf = senderEmail.toLowerCase() === user.toLowerCase();
                const isBot = /noreply|no-reply|donotreply|mailer-daemon|notification|statement|alerts?|bank|promo|security alert/i.test(
                  senderEmail + " " + fromRaw + " " + subject
                );

                if (isSelf || isBot) continue;

                // Check if already replied
                if (this.repliedMessageIds.has(messageId)) continue;

                // Mark as replied immediately to avoid duplicates
                this.repliedMessageIds.add(messageId);
                this.saveRepliedCache();

                // Clean body text
                let bodyText = chunk
                  .replace(/BODY\[TEXT\][^\r\n]*/gi, "")
                  .replace(/BODY\[HEADER[^\r\n]*/gi, "")
                  .replace(/Content-Type:[^\r\n]*/gi, "")
                  .replace(/Content-Transfer-Encoding:[^\r\n]*/gi, "")
                  .replace(/--[a-zA-Z0-9_-]+/g, "")
                  .replace(/<[^>]+>/g, " ")
                  .replace(/\s+/g, " ")
                  .trim()
                  .slice(0, 800);

                if (!bodyText || bodyText.length < 5) {
                  bodyText = `Inquiry regarding ${subject}`;
                }

                console.log(
                  `[InboxWatcher] 📩 New message detected from: ${senderName} <${senderEmail}> | Subject: "${subject}"`
                );

                respondedCount++;

                // Trigger Gemini 3 Flash Auto-Response
                try {
                  const replyResult = await EmailService.autoRespondToEmail({
                    senderEmail,
                    senderName,
                    subject,
                    body: bodyText,
                    companyName: "SmartCaller AI",
                    sendImmediately: true,
                  });

                  if (replyResult.sendResult?.success) {
                    console.log(
                      `[InboxWatcher] ✅ AI Auto-reply sent to ${senderEmail}! MessageId: ${replyResult.sendResult.messageId}`
                    );
                  } else {
                    console.error(
                      `[InboxWatcher] ⚠️ Failed to deliver reply to ${senderEmail}:`,
                      replyResult.sendResult?.error
                    );
                  }
                } catch (aiErr: any) {
                  console.error(`[InboxWatcher] AI generation error for ${senderEmail}:`, aiErr.message || aiErr);
                }
              }
            } else if (step === 99) {
              socket.destroy();
              finish();
            }
          });

          socket.on("error", (err) => {
            console.warn("[InboxWatcher] Socket error:", err.message);
            socket.destroy();
            finish();
          });

          socket.on("close", () => {
            finish();
          });
        }
      );
    });
  }
}
