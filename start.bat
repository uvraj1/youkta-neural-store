@echo off
title Neural Store - Dev Server
color 0B
echo ==================================================
echo       Starting Neural Store Project...
echo ==================================================
echo.

if not exist node_modules (
    echo [INFO] node_modules folder not found. Installing dependencies first...
    call npm install
)

echo [INFO] Starting development server...
call npm run dev
pause