#!/bin/bash

# Load deployment environment variables
set -a
source ./.deploy.env
set +a

# Exit on error
set -e

echo "🏗️  Building Next.js application..."
npm run build

echo "📦 Deploying to remote server..."
# Deploy the standalone server and node_modules
rsync -avz --delete \
    -e "ssh -i $DEPLOY_SSH_KEY" \
    .next/standalone/ \
    $DEPLOY_USER@$DEPLOY_HOST:$DEPLOY_PATH/

echo "📂 Copying static files..."
# Copy the static folder into .next
rsync -avz \
    -e "ssh -i $DEPLOY_SSH_KEY" \
    .next/static \
    $DEPLOY_USER@$DEPLOY_HOST:$DEPLOY_PATH/.next/

# Copy public folder
rsync -avz \
    -e "ssh -i $DEPLOY_SSH_KEY" \
    public/ \
    $DEPLOY_USER@$DEPLOY_HOST:$DEPLOY_PATH/public/

echo "🔄 Restarting application on server..."
ssh -i $DEPLOY_SSH_KEY $DEPLOY_USER@$DEPLOY_HOST "cd $DEPLOY_PATH && pm2 delete house 2>/dev/null || true && PORT=3000 pm2 start server.js --name house && pm2 save"

echo "✅ Deployment complete!"
