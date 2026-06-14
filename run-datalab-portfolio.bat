@echo off
setlocal

if "%NAVER_CLIENT_ID%"=="" (
  echo NAVER_CLIENT_ID 환경변수를 먼저 설정해주세요.
  echo 예: set NAVER_CLIENT_ID=your_client_id
  exit /b 1
)

if "%NAVER_CLIENT_SECRET%"=="" (
  echo NAVER_CLIENT_SECRET 환경변수를 먼저 설정해주세요.
  echo 예: set NAVER_CLIENT_SECRET=your_client_secret
  exit /b 1
)

node "%~dp0datalab-proxy.js"
