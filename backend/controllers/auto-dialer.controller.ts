import { Request, Response } from 'express';
import { AutoDialerService } from '../services/auto-dialer.service';

export const uploadCSV = async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const agentId = req.body.agentId; // Optionally supplied to tie calls to an agent script

    // Ensure it's active
    const buffer = req.file.buffer;
    const recordsLoaded = await AutoDialerService.loadQueueFromFile(buffer, agentId);

    res.json({ message: 'File loaded successfully', count: recordsLoaded });
  } catch (error) {
    console.error('[Upload Error]', error);
    res.status(500).json({ error: 'Error processing CSV file' });
  }
};
console.log("AutoDialerController")

export const dialerWebhook = async (req: Request, res: Response) => {
  try {
    console.log("AutoDialerWebhook")
    const callStatus = req.body.CallStatus;
    const callSid = req.body.CallSid;
    const toPhone = req.body.To;

    if (callSid && callStatus && toPhone) {
      await AutoDialerService.handleWebhookStatus(callSid, callStatus, toPhone);
    }

    // TwiML shouldn't be required here unless answering, but Twilio expects some 200 OP
    res.setHeader('Content-Type', 'text/xml');
    res.status(200).send('<Response></Response>');
  } catch (error) {
    console.error('[Webhook Error]', error);
    res.status(500).send('Internal Server Error');
  }
};
console.log("AutoDialerWebhook")  
export const getStatus = (req: Request, res: Response) => {
  res.json(AutoDialerService.getQueueStatus());
};
