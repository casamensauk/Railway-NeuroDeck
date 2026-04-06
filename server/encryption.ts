import crypto from 'crypto';

const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || '00112233445566778899aabbccddeeff00112233445566778899aabbccddeeff';
const IV_LENGTH = 12; // For AES-GCM

function getKey(): Buffer {
    return Buffer.from(ENCRYPTION_KEY, 'hex');
}

export function encrypt(text: string | null | undefined): string | null | undefined {
    if (!text) return text;

    try {
        const iv = crypto.randomBytes(IV_LENGTH);
        const cipher = crypto.createCipheriv('aes-256-gcm', getKey(), iv);

        let encrypted = cipher.update(text, 'utf8', 'hex');
        encrypted += cipher.final('hex');

        const authTag = cipher.getAuthTag();

        // Format: iv:authTag:encryptedText
        return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted}`;
    } catch (error) {
        console.error('Encryption failed:', error);
        return text;
    }
}

export function decrypt(text: string | null | undefined): string | null | undefined {
    if (!text) return text;

    try {
        const parts = text.split(':');

        // If it doesn't look like our encrypted format, assume plaintext
        if (parts.length !== 3) {
            return text;
        }

        const iv = Buffer.from(parts[0], 'hex');
        const authTag = Buffer.from(parts[1], 'hex');
        const encryptedText = parts[2];

        const decipher = crypto.createDecipheriv('aes-256-gcm', getKey(), iv);
        decipher.setAuthTag(authTag);

        let decrypted = decipher.update(encryptedText, 'hex', 'utf8');
        decrypted += decipher.final('utf8');

        return decrypted;
    } catch (error) {
        // Lazy migration: return as-is if decryption fails
        return text;
    }
}
