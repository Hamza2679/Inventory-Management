# Deployment Security Checklist

## Pre-Deployment

### Environment Variables
- [ ] Create `.env.production` file with production API URL
- [ ] Set `VITE_API_URL=https://inventory-management-backend-h29u.onrender.com/api`
- [ ] Verify `.env` files are in `.gitignore`
- [ ] Configure environment variables in deployment platform (Vercel, Netlify, etc.)

### Build Configuration
- [ ] Run `npm run build` to test production build
- [ ] Verify no console.log statements in production build
- [ ] Verify API URL uses HTTPS in production
- [ ] Test build locally with `npm run preview`

### Security Headers
- [ ] Verify security meta tags in `index.html`
- [ ] Test Content Security Policy doesn't break functionality
- [ ] Verify HTTPS is enforced for API calls

### Code Review
- [ ] No hardcoded credentials or API keys
- [ ] No sensitive data in error messages (production)
- [ ] Dev mode features are hidden in production
- [ ] Error boundaries sanitize error messages

## Deployment Platform Configuration

### Environment Variables (Set in Platform)
```
VITE_API_URL=https://inventory-management-backend-h29u.onrender.com/api
NODE_ENV=production
```

### Build Command
```
npm run build
```

### Output Directory
```
dist
```

### Security Headers (if platform supports)
- X-Content-Type-Options: nosniff
- X-Frame-Options: DENY
- X-XSS-Protection: 1; mode=block
- Referrer-Policy: strict-origin-when-cross-origin
- Content-Security-Policy: (see index.html)

## Post-Deployment

- [ ] Test login functionality
- [ ] Test API connectivity
- [ ] Verify HTTPS is used for all API calls
- [ ] Check browser console for errors (should be empty in production)
- [ ] Test password reset flow
- [ ] Verify role-based access control works
- [ ] Test on mobile devices
- [ ] Verify no sensitive data in error messages

## Security Best Practices

1. **Never commit `.env` files** - Already in `.gitignore`
2. **Use HTTPS only** - Enforced in code
3. **Sanitize errors** - Production errors are generic
4. **Remove debug code** - Console statements disabled in production
5. **Security headers** - Added to index.html
6. **Token security** - Stored in localStorage (consider httpOnly cookies for future)

## Monitoring

- Monitor for 401/403 errors (authentication issues)
- Monitor for 500 errors (server issues)
- Set up error tracking (Sentry, LogRocket, etc.) for production
- Monitor API response times

