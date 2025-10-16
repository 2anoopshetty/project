export const config = {
  jwtSecret: process.env.JWT_SECRET || 'dev_secret_change_me',
  clientOrigin: (process.env.CLIENT_ORIGIN || '*').split(','),
  google: {
    clientId: process.env.GOOGLE_CLIENT_ID || '',
  },
  email: {
    smtpHost: process.env.SMTP_HOST || '',
    smtpPort: parseInt(process.env.SMTP_PORT || '587', 10),
    smtpUser: process.env.SMTP_USER || '',
    smtpPass: process.env.SMTP_PASS || '',
    from: process.env.EMAIL_FROM || 'no-reply@example.com',
  },
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
  },
};