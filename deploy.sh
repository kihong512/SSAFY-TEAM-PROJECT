#!/bin/bash

# 1. Identify current active service
# We check which container is up and running. If both are down, default to green.
# If blue is up, we deploy green. If green is up, we deploy blue.

# Check active service
# Copy secret file from synced directory to root (where docker-compose expects it)
echo "🔑 Copying application-secret.yml to root..."
cp /home/ubuntu/app/backend/src/main/resources/application-secret.yml /home/ubuntu/app/application-secret.yml

IS_BLUE=$(docker compose ps | grep backend-blue | grep "Up")

if [ -z "$IS_BLUE" ]; then
  echo "🔵 Current: Green (or None) -> Deploying BLUE"
  TARGET="backend-blue"
  TARGET_PORT=8081
  STOP_TARGET="backend-green"
else
  echo "🟢 Current: Blue -> Deploying GREEN"
  TARGET="backend-green"
  TARGET_PORT=8082
  STOP_TARGET="backend-blue"
fi

# 2. Start the new container
echo "🚀 Starting $TARGET..."
# We use --build because we are building on the server from source (rsync)
docker compose up -d --build $TARGET

# 3. Health Check
echo "🏥 Health Checking $TARGET (Port: $TARGET_PORT)..."
for i in {1..120}; do
  # Check if container is still running
  CONTAINER_STATE=$(docker compose ps --services --filter "status=running" | grep $TARGET)
  if [ -z "$CONTAINER_STATE" ]; then
      echo "❌ Service $TARGET is NOT running (Crashed). Aborting."
      echo "🔍 Showing last 50 lines of logs:"
      docker compose logs --tail=50 $TARGET
      docker compose stop $TARGET
      exit 1
  fi

  response=$(curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:$TARGET_PORT/actuator/health)
  if [ "$response" = "200" ]; then
    echo "✅ Health Check Passed!"
    break
  fi
  echo "⏳ Waiting for service... ($i/120) - Response Code: $response"
  sleep 3
  if [ $i -eq 120 ]; then
    echo "❌ Health Check Failed. Aborting deployment."
    echo "🔍 Check docker logs for $TARGET to see why it failed to start or why health check returned $response"
    echo "🔍 Showing last 50 lines of logs:"
    docker compose logs --tail=50 $TARGET
    docker compose stop $TARGET
    exit 1
  fi
done

# 4. Switch Nginx Traffic
echo "twisted_rightwards_arrows Switching Nginx traffic to $TARGET..."
# We write the dynamic configuration to a file included by Nginx
echo "set \$service_url http://$TARGET:8080;" > nginx/service-url.inc

# Reload Nginx to apply changes instantly
docker compose exec -T nginx nginx -s reload

echo "✅ Deployment Successful! Traffic switched to $TARGET."

# 5. Stop old container
echo "🛑 Stopping old service ($STOP_TARGET)..."
docker compose stop $STOP_TARGET

# 6. Update Frontend
echo "🎨 Updating Frontend..."
docker compose up -d --build frontend
