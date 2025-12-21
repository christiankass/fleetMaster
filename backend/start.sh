#!/bin/bash
set -e

echo "🚀 Starting FacturApp Backend..."

# Check if required environment variables are set
if [ -z "$MONGO_URL" ]; then
    echo "⚠️  WARNING: MONGO_URL not set, using default"
    export MONGO_URL="mongodb://localhost:27017"
fi

if [ -z "$DB_NAME" ]; then
    echo "⚠️  WARNING: DB_NAME not set, using default"
    export DB_NAME="billing_app"
fi

if [ -z "$SECRET_KEY" ]; then
    echo "⚠️  WARNING: SECRET_KEY not set, generating random key"
    export SECRET_KEY=$(python3 -c "import secrets; print(secrets.token_urlsafe(32))")
fi

echo "✅ Environment variables configured"
echo "📊 Database: $DB_NAME"
echo "🔒 Security: Configured"

# Start the FastAPI application with production settings
echo "🌐 Starting uvicorn server on 0.0.0.0:8001..."
exec uvicorn server:app \
    --host 0.0.0.0 \
    --port 8001 \
    --workers 2 \
    --loop asyncio \
    --log-level info \
    --access-log \
    --use-colors
