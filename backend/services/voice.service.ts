import axios from 'axios';
import { createClient } from '@deepgram/sdk';

const getDeepgramClient = () => {
  const key = process.env.DEEPGRAM_API_KEY;
  if (!key || key.startsWith('REPLACE_')) {
    throw new Error('DEEPGRAM_API_KEY is not configured');
  }
  return createClient(key);
};

export class VoiceService {
  /**
   * Converts Text to Speech using ElevenLabs
   */
  static async textToSpeech(text: string, voiceId: string = '21m00Tcm4llvDq8ikWAM'): Promise<string> {
    try {
      const response = await axios({
        method: 'post',
        url: `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}/stream`,
        data: {
          text: text,
          model_id: 'eleven_monolingual_v1',
          voice_settings: { stability: 0.5, similarity_boost: 0.5 },
        },
        headers: {
          'xi-api-key': process.env.ELEVENLABS_API_KEY,
          'Content-Type': 'application/json',
          'accept': 'audio/mpeg'
        },
        responseType: 'arraybuffer',
      });

      return Buffer.from(response.data).toString('base64');
    } catch (error) {
      console.error('ElevenLabs Error:', error);
      throw new Error('TTS conversion failed');
    }
  }

  /**
   * Initializes a Deepgram live transcriber
   */
  static getTranscriber(onTranscript: (text: string) => void) {
    const deepgram = getDeepgramClient();
    const connection = deepgram.listen.live({
      model: 'nova-2',
      language: 'en-US',
      smart_format: true,
      encoding: 'linear16',
      sample_rate: 8000,
    });

    connection.on('Results', (data) => {
      const transcript = data.channel.alternatives[0].transcript;
      if (transcript && data.is_final) {
        onTranscript(transcript);
      }
    });

    return connection;
  }
}
