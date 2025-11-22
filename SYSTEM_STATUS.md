# Smart School Management System - Current Status

## 🟢 System Status

### Backend API
- **Status**: ✅ Running
- **URL**: `http://localhost:4000`
- **Health Check**: `http://localhost:4000/api/health`
- **API Docs**: `http://localhost:4000/docs`

### Frontend Web
- **Status**: ✅ Running (with increased memory)
- **URL**: `http://localhost:3000`
- **Memory Limit**: 4GB (NODE_OPTIONS='--max-old-space-size=4096')

## 🔗 Quick Access Links

### Super Admin
- **Login**: `http://localhost:3000/super-admin/login`
- **Credentials**: `admin@superadmin.com` / `SuperAdmin@123`

### School Portal (SCH001)
- **Login**: `http://localhost:3000/login/SCH001`
- **Admin**: `admin@sch001.com` / `Admin@123`
- **Teacher**: `teacher@sch001.com` / `Teacher@123`
- **Parent**: `parent@sch001.com` / `Parent@123`

## ⚠️ Known Issues & Solutions

### 1. Memory Limit Error
**Error**: "Worker terminated due to reaching memory limit: JS heap out of memory"

**Solution**:
```bash
# Option 1: Use the startup script
cd frontend-web
./start.sh

# Option 2: Set memory manually
export NODE_OPTIONS="--max-old-space-size=4096"
npm run dev

# Option 3: Clean start
./start.sh clean
```

### 2. Port Already in Use
**Error**: "Unable to find an available port (tried 3000)"

**Solution**:
```bash
# Kill existing processes
ps aux | grep -E "node|nuxt" | grep -v grep | awk '{print $2}' | xargs kill -9

# Or use a different port
npm run dev -- --port 3001
```

### 3. Vite Cache Error
**Error**: "Failed to resolve entry for package"

**Solution**:
```bash
# Clear all caches
rm -rf .nuxt node_modules/.cache
npm run dev
```

## 🚀 Quick Start Commands

### Start Everything
```bash
# Terminal 1 - Backend
cd backend
npm run dev

# Terminal 2 - Frontend
cd frontend-web
./start.sh
```

### Reset Everything
```bash
# Stop all processes
ps aux | grep -E "node|nuxt|ts-node" | grep -v grep | awk '{print $2}' | xargs kill -9

# Clear caches
cd frontend-web
rm -rf .nuxt node_modules/.cache

# Restart
npm run dev
```

## 📊 System Requirements

### Minimum Requirements
- **RAM**: 8GB (4GB for frontend, 2GB for backend, 2GB for system)
- **Node.js**: v18+ (v22 currently in use)
- **Disk Space**: 2GB free

### Recommended
- **RAM**: 16GB
- **CPU**: 4 cores
- **SSD**: For better performance

## 🔍 Troubleshooting Steps

1. **Check Backend Health**
   ```bash
   curl http://localhost:4000/api/health
   ```

2. **Check Frontend Status**
   ```bash
   curl -I http://localhost:3000/
   ```

3. **View Logs**
   - Backend logs: Check terminal running `npm run dev` in backend folder
   - Frontend logs: Check terminal running frontend

4. **Memory Usage**
   ```bash
   # Check Node.js memory usage
   ps aux | grep node | awk '{print $6/1024 " MB\t" $11}'
   ```

## 📝 Development Tips

1. **Use separate terminals** for backend and frontend
2. **Monitor memory usage** with Activity Monitor or `htop`
3. **Clear cache regularly** during development
4. **Restart services** if experiencing slowness

## 🔄 Service Management

### Using PM2 (Production)
```bash
# Install PM2
npm install -g pm2

# Start services
pm2 start backend/src/index.ts --name smart-school-api
pm2 start frontend-web/ecosystem.config.js --name smart-school-web

# Monitor
pm2 monit
```

### Using Docker (Alternative)
```bash
# Build and run with Docker Compose
docker-compose up -d
```

## 📞 Support

If issues persist:
1. Check the `LOGIN_CREDENTIALS.md` for correct login details
2. Review `API_DOCUMENTATION.md` for API endpoints
3. Ensure all dependencies are installed: `npm install`
4. Check Node.js version: `node --version` (should be 18+)

---

**Last Updated**: September 12, 2025
**Version**: 1.0