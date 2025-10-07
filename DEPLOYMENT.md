# UzVoice Deployment Guide

This guide covers secure deployment of the UzVoice survey application.

## Prerequisites

- Node.js 18+ 
- PostgreSQL database
- Domain name (recommended)
- SSL certificate (recommended for production)

## Environment Variables Setup

1. Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```

2. Update the following critical environment variables:

### Database Configuration
```env
DATABASE_URL="postgresql://username:password@localhost:5432/uzvoice_db"
```

### NextAuth Security
```env
NEXTAUTH_URL="https://yourdomain.com"
NEXTAUTH_SECRET="generate-a-strong-random-secret-minimum-32-characters"
```

### Admin Access (CRITICAL - Change these!)
```env
NEXT_PUBLIC_ADMIN_ACCESS_TOKEN="generate-very-secure-token-minimum-64-characters"
ADMIN_SECRET_KEY="another-secure-key-for-api-access"
```

## Security Configuration

### 1. Generate Secure Keys

Use these commands to generate secure keys:

```bash
# For NEXTAUTH_SECRET
openssl rand -base64 32

# For admin tokens
openssl rand -base64 64
```

### 2. Admin Access

Admin access is now secured through URL tokens. To access the admin panel:

1. Use the URL: `https://yourdomain.com/admin?token=YOUR_ADMIN_ACCESS_TOKEN`
2. Replace `YOUR_ADMIN_ACCESS_TOKEN` with your actual token from environment variables
3. The token will be stored in session storage for subsequent admin access

### 3. Database Security

- Use strong database passwords
- Enable SSL for database connections in production
- Restrict database access to application servers only
- Regular database backups

## Deployment Steps

### 1. Build the Application

```bash
npm run build
```

### 2. Database Migration

Make sure your database is set up and migrations are run:

```bash
npx prisma migrate deploy
npx prisma generate
```

### 3. Start the Application

For production:
```bash
NODE_ENV=production npm start
```

For PM2 (recommended):
```bash
npm install -g pm2
pm2 start ecosystem.config.js
```

### 4. Production Logging Configuration

The application is configured to disable sensitive logging in production:

**Automatically Disabled in Production:**
- Prisma query logs (only errors are logged)
- Admin authentication debug logs
- Console.log statements (via Next.js compiler)
- Source maps (prevents code inspection)

**Always Logged (Even in Production):**
- Application errors
- Critical security events
- Database connection errors

**Environment Variable:**
Ensure `NODE_ENV=production` is set in your production environment.

## Security Checklist

- [ ] Changed all default passwords and tokens
- [ ] Database is secured and not publicly accessible
- [ ] SSL/TLS is configured (HTTPS)
- [ ] Firewall is configured to allow only necessary ports
- [ ] Regular backups are scheduled
- [ ] Environment variables are not committed to version control
- [ ] Admin access token is kept secure and not shared
- [ ] Production logging is configured (no sensitive data in logs)
- [ ] Source maps are disabled in production
- [ ] Debug console logs are disabled in production

## Monitoring

1. Set up application monitoring
2. Monitor database performance
3. Set up alerts for errors and downtime
4. Regular security audits

## Backup Strategy

1. **Database Backups**: Daily automated backups of PostgreSQL
2. **Application Backups**: Version control with Git
3. **Environment Backups**: Secure storage of environment variables

## Troubleshooting

### Common Issues

1. **Admin Access Denied**: Verify `NEXT_PUBLIC_ADMIN_ACCESS_TOKEN` is correctly set
2. **Database Connection**: Check DATABASE_URL and network connectivity
3. **NextAuth Issues**: Verify NEXTAUTH_SECRET and NEXTAUTH_URL are set correctly

### Logs

Check application logs for detailed error information:
```bash
pm2 logs uzvoice
```

## Support

For deployment issues, check:
1. Environment variables configuration
2. Database connectivity
3. Network and firewall settings
4. Application logs

## Version Updates

When updating the application:

1. Stop the application
2. Pull latest code
3. Run migrations: `npx prisma migrate deploy`
4. Rebuild: `npm run build`
5. Restart the application

Remember to backup before any updates!