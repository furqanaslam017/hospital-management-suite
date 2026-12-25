# Security Policy

## Reporting Vulnerabilities

If you discover a security vulnerability in this project, please **DO NOT** open a public issue.

Instead, please send an email to: security@example.com (replace with actual contact)

Include:
- Description of the vulnerability
- Steps to reproduce
- Potential impact
- Proposed fix (if known)

We will respond within 48 hours and work with you to address the issue.

## Security Best Practices for Deployers

### Database Security
- Enable MongoDB authentication
- Use strong database passwords
- Enable MongoDB encryption at rest
- Restrict network access to MongoDB
- Implement regular backups

### Environment Variables
- Never commit `.env` files
- Use strong, randomly generated secrets
- Rotate secrets regularly
- Use different secrets for dev/staging/production

### Network Security
- Use HTTPS in production
- Configure proper CORS whitelist
- Enable firewall rules
- Use VPN for remote access
- Restrict API access to trusted IPs

### Application Security
- Keep dependencies updated
- Run `npm audit` regularly
- Review and address security advisories
- Enable audit logging
- Monitor for suspicious activity

### Patient Data Protection
- Encrypt sensitive data at rest
- Encrypt data in transit (TLS)
- Implement access controls
- Regular security audits
- Compliance with HIPAA/GDPR/local regulations

## Known Security Issues

### Dependency Vulnerabilities (as of latest audit)

**Server Dependencies** (4 vulnerabilities remaining):
- **CRITICAL**: MongoDB driver (v6.3.0) - requires breaking update to v7.10.1
  - SRV validation can redirect database traffic
  - Timeout can expose other users' database replies
  - OIDC environment confusion
  - **Status**: Not fixed (breaking change to mongoose)
  
- **MODERATE**: UUID (v9.0.1) - requires breaking update to v14.0.3
  - Missing buffer bounds check
  - **Status**: Not fixed (breaking change)

- **HIGH**: xlsx (v0.18.5) - NO FIX AVAILABLE
  - Prototype Pollution
  - Regular Expression Denial of Service
  - **Status**: Cannot fix - consider replacing with alternative

**Root Dependencies** (need audit):
- Not audited due to disk space constraints
- Run `npm audit` in root directory for current status

**Mitigation**:
- Use npm audit fix for safe updates
- Review breaking changes before force updates
- Consider replacing xlsx with alternative library
- Monitor for security advisories

### Missing Security Features
- No password reset mechanism
- No two-factor authentication
- No refresh token rotation
- Limited rate limiting (basic implementation)
- No comprehensive input validation on all endpoints

## Security Checklist

Before deploying to production:

- [ ] Set strong JWT_SECRET (32+ chars, random)
- [ ] Configure CORS_WHITELIST to actual domain
- [ ] Set NODE_ENV=production
- [ ] Enable HTTPS/TLS
- [ ] Configure MongoDB authentication
- [ ] Enable MongoDB encryption at rest
- [ ] Remove/disable development bypasses
- [ ] Review all API routes for proper auth
- [ ] Enable audit logging
- [ ] Configure firewall rules
- [ ] Set up regular backups
- [ ] Test disaster recovery
- [ ] Review HIPAA/GDPR compliance
- [ ] Obtain legal review for patient data handling
- [ ] Configure monitoring and alerting
- [ ] Implement incident response plan

## Version History

- v0.1.0 - Initial release with basic security hardening
