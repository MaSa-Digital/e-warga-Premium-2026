
import { Resident } from '../types';

export interface WASendOptions {
  apiKey: string;
  provider: string;
  delayMs?: number;
  onProgress?: (current: number, total: number) => void;
  onComplete?: (results: { success: number; failed: number }) => void;
  onLog?: (message: string) => void;
}

class WAService {
  private isSending = false;

  /**
   * Normalizes phone number to international format (628...)
   */
  normalizePhoneNumber(phone: string): string {
    if (!phone) return '';
    
    // Remove non-digit characters
    let cleaned = phone.replace(/\D/g, '');
    
    // Handle 08... -> 628...
    if (cleaned.startsWith('0')) {
      cleaned = '62' + cleaned.substring(1);
    }
    
    // Handle +62... or 62... (already handled by \D removal if it was +62)
    // If it starts with 62, assume it's already correct
    if (!cleaned.startsWith('62') && cleaned.length > 0) {
      cleaned = '62' + cleaned;
    }
    
    return cleaned;
  }

  /**
   * Delay function
   */
  private delay(ms: number) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Send a single message (Mock API call)
   */
  async sendMessage(apiKey: string, to: string, message: string): Promise<boolean> {
    try {
      // In a real scenario, you would call Fonnte/Wablas API here
      // Example Fonnte:
      /*
      const response = await fetch('https://api.fonnte.com/send', {
        method: 'POST',
        headers: {
          'Authorization': apiKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          target: to,
          message: message
        })
      });
      return response.ok;
      */
      
      console.log(`Sending WA to ${to}: ${message.substring(0, 20)}...`);
      // Simulate network delay
      await this.delay(500);
      return true;
    } catch (error) {
      console.error('WA Send Error:', error);
      return false;
    }
  }

  /**
   * Send broadcast to multiple residents
   */
  async sendBroadcast(
    residents: Resident[],
    messageTemplate: string,
    options: WASendOptions
  ): Promise<void> {
    // 1. Race condition prevention
    if (this.isSending) {
      options.onLog?.('Broadcast is already in progress. Please wait.');
      return;
    }

    this.isSending = true;
    let successCount = 0;
    let failedCount = 0;
    const total = residents.length;
    const delayMs = options.delayMs || 10000; // Default 10s

    options.onLog?.(`Starting broadcast to ${total} residents...`);

    for (let i = 0; i < residents.length; i++) {
      const resident = residents[i];
      const phone = this.normalizePhoneNumber(resident.noWhatsapp);
      
      if (!phone) {
        options.onLog?.(`Skipping ${resident.kepalaKeluarga}: No WhatsApp number.`);
        failedCount++;
        continue;
      }

      // Replace variables in template
      const personalizedMessage = messageTemplate
        .replace(/\[NAMA\]/g, resident.kepalaKeluarga)
        .replace(/\[BLOK\]/g, resident.blok)
        .replace(/\[NOMOR\]/g, resident.noRumah);

      options.onLog?.(`[${i + 1}/${total}] Sending to ${resident.kepalaKeluarga} (${phone})...`);
      
      const success = await this.sendMessage(options.apiKey, phone, personalizedMessage);
      
      if (success) {
        successCount++;
      } else {
        failedCount++;
      }

      options.onProgress?.(i + 1, total);

      // 4. Delay logic (except for the last one)
      if (i < residents.length - 1) {
        options.onLog?.(`Waiting ${delayMs / 1000} seconds before next message...`);
        await this.delay(delayMs);
      }
    }

    this.isSending = false;
    options.onLog?.(`Broadcast complete. Success: ${successCount}, Failed: ${failedCount}`);
    options.onComplete?.({ success: successCount, failed: failedCount });
  }

  /**
   * Check if sending is in progress
   */
  getIsSending(): boolean {
    return this.isSending;
  }
}

export const waService = new WAService();
