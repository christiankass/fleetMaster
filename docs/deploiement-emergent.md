# FacturApp - Deployment Configuration

## 📦 Production Deployment Ready

This application is configured for production deployment on Emergent's Kubernetes platform.

## 🔧 Required Environment Variables

### Backend (FastAPI)
```bash
MONGO_URL=<MongoDB Atlas Connection String>
DB_NAME=billing_app
SECRET_KEY=<Your Secret Key>
ENVIRONMENT=production
```

### Frontend (React)
```bash
REACT_APP_BACKEND_URL=<Your Production Backend URL>
```

## 📁 Key Files for Deployment

### `/app/nginx.conf`
- ✅ Created for production deployment
- Serves React static files
- Proxies `/api` requests to backend on port 8001
- Handles React Router (SPA routing)
- Includes health check endpoint at `/health`

### `/app/backend/start.sh`
- ✅ Production startup script
- Validates environment variables
- Starts uvicorn with production settings
- 2 workers for better performance

### `/app/backend/server.py`
- ✅ MongoDB Atlas compatible configuration
- Connection timeouts configured
- Retry writes enabled
- Health check endpoints:
  - `GET /` - Basic health check
  - `GET /api/health` - Service health  
  - `GET /api/readiness` - Kubernetes readiness probe

## 🗄️ MongoDB Atlas Migration

The application uses environment variables for MongoDB connection:
- **Development:** `mongodb://localhost:27017`
- **Production:** MongoDB Atlas connection string

No code changes needed - just set the `MONGO_URL` environment variable in your deployment.

## 🚀 Deployment Checklist

- [x] nginx.conf created for static file serving
- [x] Backend configured for MongoDB Atlas
- [x] Environment variables externalized
- [x] Health check endpoints implemented
- [x] CORS configured for production
- [x] No hardcoded URLs or credentials
- [x] API routes use `/api` prefix
- [x] Production startup script created
- [x] Docker ignore configured

## 🔒 Security Features

- JWT authentication
- Password hashing (bcrypt)
- CORS middleware
- Request size limiting (10MB max)
- Security headers in nginx
- Environment-based configuration

## 📊 Application Architecture

```
┌─────────────────┐
│   Kubernetes    │
│    Ingress      │
└────────┬────────┘
         │
         ├──────────────────┐
         │                  │
    ┌────▼─────┐     ┌─────▼──────┐
    │  Nginx   │     │  FastAPI   │
    │  :80     │────►│  :8001     │
    └──────────┘     └──────┬─────┘
                            │
                     ┌──────▼─────────┐
                     │  MongoDB Atlas │
                     └────────────────┘
```

## 🧪 Health Checks

### Frontend
```bash
curl http://your-domain/health
# Expected: 200 "healthy"
```

### Backend API
```bash
curl http://your-domain/api/health
# Expected: 200 {"status":"healthy",...}
```

### Readiness Probe
```bash
curl http://your-domain/api/readiness
# Expected: 200 {"status":"ready","database":"connected",...}
```

## 🐛 Troubleshooting

### Build Fails with "nginx.conf not found"
- ✅ Fixed: `/app/nginx.conf` is now created

### MongoDB Connection Issues
- Check `MONGO_URL` environment variable
- Verify MongoDB Atlas whitelist includes deployment IPs
- Check database user permissions

### Frontend Not Loading
- Verify `REACT_APP_BACKEND_URL` is set correctly
- Check nginx configuration
- Verify build process completed

### API 502 Errors
- Check backend health: `/api/health`
- Verify backend is running on port 8001
- Check backend logs for errors

## 📝 Notes

- The application uses `/api` prefix for all backend routes
- Frontend build is served as static files by nginx
- Backend runs on port 8001 (proxied by nginx)
- Health checks are Kubernetes-ready
- MongoDB connection is Atlas-compatible

---

**Last Updated:** 2025-12-21  
**Version:** 1.0.0  
**Status:** ✅ Production Ready
