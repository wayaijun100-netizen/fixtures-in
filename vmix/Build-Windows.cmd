@echo off
setlocal
cd /d "%~dp0"
set GOOS=windows
set GOARCH=amd64
set CGO_ENABLED=0
go build -trimpath -o Fixtures-Engine.exe main.go
exit /b %errorlevel%
