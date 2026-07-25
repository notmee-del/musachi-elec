/**
 * Security & OWASP Utility Module for Musachi Electricity
 */

// 1. HTML XSS Input Sanitization
export function sanitizeInput(input: string): string {
  if (!input) return "";
  
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;")
    .replace(/\//g, "&#x2F;")
    .replace(/javascript:/gi, "")
    .replace(/data:/gi, "")
    .replace(/vbscript:/gi, "")
    .replace(/on\w+=/gi, "");
}

// 2. Email Validation
export function validateEmail(email: string): boolean {
  if (!email || email.length > 254) return false;
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  return emailRegex.test(email.trim());
}

// 3. Phone Number Validation
export function validatePhone(phone: string): boolean {
  if (!phone) return false;
  // Allows international formatting: e.g. +254 712 345 678, 0712345678, +1-555-0199
  const phoneRegex = /^\+?[0-9\s\-\(\)]{7,20}$/;
  return phoneRegex.test(phone.trim());
}

// 4. In-Memory Token-Bucket Rate Limiter for API Endpoints
interface RateLimitRecord {
  count: number;
  resetTime: number;
}

const rateLimitMap = new Map<string, RateLimitRecord>();

export function checkRateLimit(
  identifier: string,
  limit: number = 10,
  windowMs: number = 60000 // 1 minute window
): { success: boolean; remaining: number; resetMs: number } {
  const now = Date.now();
  const record = rateLimitMap.get(identifier);

  // Clear expired record
  if (!record || now > record.resetTime) {
    rateLimitMap.set(identifier, {
      count: 1,
      resetTime: now + windowMs
    });
    return { success: true, remaining: limit - 1, resetMs: windowMs };
  }

  // Increment hit count
  if (record.count >= limit) {
    return {
      success: false,
      remaining: 0,
      resetMs: Math.max(0, record.resetTime - now)
    };
  }

  record.count += 1;
  rateLimitMap.set(identifier, record);

  return {
    success: true,
    remaining: limit - record.count,
    resetMs: Math.max(0, record.resetTime - now)
  };
}

// 5. Sanitize Form Payload Object recursively
export function sanitizePayload<T extends Record<string, any>>(payload: T): T {
  const sanitized = { ...payload };

  for (const key in sanitized) {
    if (typeof sanitized[key] === "string") {
      (sanitized as any)[key] = sanitizeInput(sanitized[key]);
    } else if (typeof sanitized[key] === "object" && sanitized[key] !== null) {
      (sanitized as any)[key] = sanitizePayload(sanitized[key]);
    }
  }

  return sanitized;
}
