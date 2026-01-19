#!/bin/bash
# 인프라 모니터링 접속용 SSH 터널링 스크립트

KEY_PATH="C:\PJT\AWS\I14B203T.pem" # 본인의 키 경로로 수정
SERVER_IP="43.201.148.94"

echo "Starting SSH Tunnel for Grafana(3001) and Prometheus(9090)..."

ssh -i "$KEY_PATH" \
    -L 3001:127.0.0.1:3001 \
    -L 9090:127.0.0.1:9090 \
    -L 3306:127.0.0.1:3306 \
    ubuntu@$SERVER_IP