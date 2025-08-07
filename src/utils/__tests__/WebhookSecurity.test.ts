import crypto from 'crypto';
import { WebhookSecurity } from '../WebhookSecurity';

describe('WebhookSecurity', () => {
  describe('verifySignature', () => {
    it('should verify valid signature', () => {
      const payload = '{"test": "data"}';
      const secret = 'test-secret';
      const signature = crypto
        .createHmac('sha256', secret)
        .update(payload, 'utf8')
        .digest('hex');

      const result = WebhookSecurity.verifySignature(payload, `sha256=${signature}`, secret);

      expect(result).toBe(true);
    });

    it('should verify valid signature without sha256 prefix', () => {
      const payload = '{"test": "data"}';
      const secret = 'test-secret';
      const signature = crypto
        .createHmac('sha256', secret)
        .update(payload, 'utf8')
        .digest('hex');

      const result = WebhookSecurity.verifySignature(payload, signature, secret);

      expect(result).toBe(true);
    });

    it('should reject invalid signature', () => {
      const payload = '{"test": "data"}';
      const secret = 'test-secret';
      const invalidSignature = 'invalid-signature';

      const result = WebhookSecurity.verifySignature(payload, invalidSignature, secret);

      expect(result).toBe(false);
    });

    it('should reject when signature is missing', () => {
      const payload = '{"test": "data"}';
      const secret = 'test-secret';

      const result = WebhookSecurity.verifySignature(payload, '', secret);

      expect(result).toBe(false);
    });

    it('should reject when secret is missing', () => {
      const payload = '{"test": "data"}';
      const signature = 'some-signature';

      const result = WebhookSecurity.verifySignature(payload, signature, '');

      expect(result).toBe(false);
    });

    it('should handle signature verification errors gracefully', () => {
      const payload = '{"test": "data"}';
      const secret = 'test-secret';
      const invalidHexSignature = 'sha256=invalid-hex';

      const result = WebhookSecurity.verifySignature(payload, invalidHexSignature, secret);

      expect(result).toBe(false);
    });
  });

  describe('verifyChallenge', () => {
    it('should return challenge for valid verification', () => {
      const mode = 'subscribe';
      const token = 'test-token';
      const challenge = 'test-challenge';
      const expectedToken = 'test-token';

      const result = WebhookSecurity.verifyChallenge(mode, token, challenge, expectedToken);

      expect(result).toBe(challenge);
    });

    it('should return null for invalid mode', () => {
      const mode = 'invalid';
      const token = 'test-token';
      const challenge = 'test-challenge';
      const expectedToken = 'test-token';

      const result = WebhookSecurity.verifyChallenge(mode, token, challenge, expectedToken);

      expect(result).toBeNull();
    });

    it('should return null for invalid token', () => {
      const mode = 'subscribe';
      const token = 'wrong-token';
      const challenge = 'test-challenge';
      const expectedToken = 'test-token';

      const result = WebhookSecurity.verifyChallenge(mode, token, challenge, expectedToken);

      expect(result).toBeNull();
    });
  });

  describe('generateWebhookSecret', () => {
    it('should generate a 64-character hex string', () => {
      const secret = WebhookSecurity.generateWebhookSecret();

      expect(secret).toHaveLength(64);
      expect(/^[a-f0-9]+$/.test(secret)).toBe(true);
    });

    it('should generate different secrets each time', () => {
      const secret1 = WebhookSecurity.generateWebhookSecret();
      const secret2 = WebhookSecurity.generateWebhookSecret();

      expect(secret1).not.toBe(secret2);
    });
  });

  describe('validateEnvironment', () => {
    const originalEnv = process.env;

    beforeEach(() => {
      jest.resetModules();
      process.env = { ...originalEnv };
    });

    afterAll(() => {
      process.env = originalEnv;
    });

    it('should return valid when all required vars are set', () => {
      process.env['WHATSAPP_ACCESS_TOKEN'] = 'test-token';
      process.env['WHATSAPP_PHONE_NUMBER_ID'] = 'test-phone-id';
      process.env['WHATSAPP_WEBHOOK_VERIFY_TOKEN'] = 'test-verify-token';

      const result = WebhookSecurity.validateEnvironment();

      expect(result.isValid).toBe(true);
      expect(result.missingVars).toEqual([]);
    });

    it('should return invalid when vars are missing', () => {
      delete process.env['WHATSAPP_ACCESS_TOKEN'];
      delete process.env['WHATSAPP_PHONE_NUMBER_ID'];

      const result = WebhookSecurity.validateEnvironment();

      expect(result.isValid).toBe(false);
      expect(result.missingVars).toContain('WHATSAPP_ACCESS_TOKEN');
      expect(result.missingVars).toContain('WHATSAPP_PHONE_NUMBER_ID');
    });
  });

  describe('sanitizePhoneNumber', () => {
    it('should remove non-digit characters', () => {
      const result = WebhookSecurity.sanitizePhoneNumber('+1 (234) 567-8900');

      expect(result).toBe('12345678900');
    });

    it('should add country code for 10-digit numbers', () => {
      const result = WebhookSecurity.sanitizePhoneNumber('2345678900');

      expect(result).toBe('12345678900');
    });

    it('should handle 11-digit numbers starting with 1', () => {
      const result = WebhookSecurity.sanitizePhoneNumber('12345678900');

      expect(result).toBe('12345678900');
    });

    it('should return digits as-is for other formats', () => {
      const result = WebhookSecurity.sanitizePhoneNumber('442345678900');

      expect(result).toBe('442345678900');
    });
  });

  describe('checkRateLimit', () => {
    beforeEach(() => {
      // Clear rate limit map before each test
      (WebhookSecurity as any).rateLimitMap.clear();
    });

    it('should allow first request', () => {
      const result = WebhookSecurity.checkRateLimit('test-user', 5, 60000);

      expect(result.allowed).toBe(true);
      expect(result.remaining).toBe(4);
    });

    it('should track multiple requests', () => {
      WebhookSecurity.checkRateLimit('test-user', 5, 60000);
      WebhookSecurity.checkRateLimit('test-user', 5, 60000);
      const result = WebhookSecurity.checkRateLimit('test-user', 5, 60000);

      expect(result.allowed).toBe(true);
      expect(result.remaining).toBe(2);
    });

    it('should reject when limit exceeded', () => {
      // Make 5 requests (limit)
      for (let i = 0; i < 5; i++) {
        WebhookSecurity.checkRateLimit('test-user', 5, 60000);
      }

      // 6th request should be rejected
      const result = WebhookSecurity.checkRateLimit('test-user', 5, 60000);

      expect(result.allowed).toBe(false);
      expect(result.remaining).toBe(0);
    });

    it('should handle different users separately', () => {
      WebhookSecurity.checkRateLimit('user1', 2, 60000);
      WebhookSecurity.checkRateLimit('user1', 2, 60000);
      
      const result1 = WebhookSecurity.checkRateLimit('user1', 2, 60000);
      const result2 = WebhookSecurity.checkRateLimit('user2', 2, 60000);

      expect(result1.allowed).toBe(false);
      expect(result2.allowed).toBe(true);
    });
  });

  describe('isValidWhatsAppNumber', () => {
    it('should validate correct phone numbers', () => {
      expect(WebhookSecurity.isValidWhatsAppNumber('1234567890')).toBe(true);
      expect(WebhookSecurity.isValidWhatsAppNumber('+1 234 567 8900')).toBe(true);
      expect(WebhookSecurity.isValidWhatsAppNumber('44 20 1234 5678')).toBe(true);
    });

    it('should reject invalid phone numbers', () => {
      expect(WebhookSecurity.isValidWhatsAppNumber('123')).toBe(false); // too short
      expect(WebhookSecurity.isValidWhatsAppNumber('1234567890123456')).toBe(false); // too long
      expect(WebhookSecurity.isValidWhatsAppNumber('')).toBe(false); // empty
    });
  });

  describe('createWebhookUrl', () => {
    it('should create webhook URL with default path', () => {
      const result = WebhookSecurity.createWebhookUrl('https://example.com');

      expect(result).toBe('https://example.com/webhook');
    });

    it('should create webhook URL with custom path', () => {
      const result = WebhookSecurity.createWebhookUrl('https://example.com', '/custom-webhook');

      expect(result).toBe('https://example.com/custom-webhook');
    });

    it('should handle base URL with trailing slash', () => {
      const result = WebhookSecurity.createWebhookUrl('https://example.com/', '/webhook');

      expect(result).toBe('https://example.com/webhook');
    });
  });
});