import crypto from 'crypto';

export class WebhookSecurity {
  /**
   * Verify WhatsApp webhook signature
   * @param payload - Raw request body as string
   * @param signature - X-Hub-Signature-256 header value
   * @param secret - Webhook secret from environment
   */
  static verifySignature(payload: string, signature: string, secret: string): boolean {
    try {
      if (!signature || !secret || !payload) {
        return false;
      }

      // Remove 'sha256=' prefix if present
      const cleanSignature = signature.startsWith('sha256=') 
        ? signature.slice(7) 
        : signature;

      // Create expected signature
      const expectedSignature = crypto
        .createHmac('sha256', secret)
        .update(payload, 'utf8')
        .digest('hex');

      // Use timing-safe comparison to prevent timing attacks
      // Ensure both buffers have the same length
      if (cleanSignature.length !== expectedSignature.length) {
        return false;
      }
      
      return crypto.timingSafeEqual(
        Buffer.from(cleanSignature, 'hex'),
        Buffer.from(expectedSignature, 'hex')
      );
    } catch (error) {
      console.error('Error verifying webhook signature:', error);
      return false;
    }
  }

  /**
   * Verify webhook challenge for initial setup
   * @param mode - hub.mode parameter
   * @param token - hub.verify_token parameter
   * @param challenge - hub.challenge parameter
   * @param expectedToken - Expected verify token from environment
   */
  static verifyChallenge(
    mode: string,
    token: string,
    challenge: string,
    expectedToken: string
  ): string | null {
    if (mode === 'subscribe' && token === expectedToken) {
      return challenge;
    }
    return null;
  }

  /**
   * Generate a secure webhook secret
   */
  static generateWebhookSecret(): string {
    return crypto.randomBytes(32).toString('hex');
  }

  /**
   * Validate that required environment variables are set
   */
  static validateEnvironment(): { isValid: boolean; missingVars: string[] } {
    const requiredVars = [
      'WHATSAPP_ACCESS_TOKEN',
      'WHATSAPP_PHONE_NUMBER_ID',
      'WHATSAPP_WEBHOOK_VERIFY_TOKEN',
    ];

    const missingVars = requiredVars.filter(varName => !process.env[varName]);

    return {
      isValid: missingVars.length === 0,
      missingVars,
    };
  }

  /**
   * Sanitize phone number to WhatsApp format
   */
  static sanitizePhoneNumber(phoneNumber: string): string {
    // Remove all non-digit characters
    const digits = phoneNumber.replace(/\D/g, '');
    
    // Add country code if missing (assuming US +1 for demo)
    if (digits.length === 10) {
      return `1${digits}`;
    }
    
    // Remove leading + if present
    if (digits.startsWith('1') && digits.length === 11) {
      return digits;
    }
    
    return digits;
  }

  /**
   * Rate limiting helper - simple in-memory implementation
   */
  private static rateLimitMap = new Map<string, { count: number; resetTime: number }>();

  static checkRateLimit(
    identifier: string, 
    maxRequests: number = 10, 
    windowMs: number = 60000
  ): { allowed: boolean; remaining: number; resetTime: number } {
    const now = Date.now();
    // Clean up old entries

    // Clean up old entries
    for (const [key, value] of this.rateLimitMap.entries()) {
      if (value.resetTime < now) {
        this.rateLimitMap.delete(key);
      }
    }

    const current = this.rateLimitMap.get(identifier);
    
    if (!current || current.resetTime < now) {
      // First request in window or window expired
      this.rateLimitMap.set(identifier, {
        count: 1,
        resetTime: now + windowMs,
      });
      
      return {
        allowed: true,
        remaining: maxRequests - 1,
        resetTime: now + windowMs,
      };
    }

    if (current.count >= maxRequests) {
      return {
        allowed: false,
        remaining: 0,
        resetTime: current.resetTime,
      };
    }

    // Increment count
    current.count++;
    this.rateLimitMap.set(identifier, current);

    return {
      allowed: true,
      remaining: maxRequests - current.count,
      resetTime: current.resetTime,
    };
  }

  /**
   * Validate WhatsApp phone number format
   */
  static isValidWhatsAppNumber(phoneNumber: string): boolean {
    // WhatsApp phone numbers should be 10-15 digits
    const sanitized = this.sanitizePhoneNumber(phoneNumber);
    return /^\d{10,15}$/.test(sanitized);
  }

  /**
   * Create webhook URL for registration
   */
  static createWebhookUrl(baseUrl: string, path: string = '/webhook'): string {
    const url = new URL(path, baseUrl);
    return url.toString();
  }
}