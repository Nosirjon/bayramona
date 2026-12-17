@echo off
rem Starts the local copy of bayramona.uz on this computer only. The live site is not touched.
set "ROOT=%~dp0"
set "TOOLS=%~dp0..\bayramona.uz-instrumenty"
set "PATH=%TOOLS%\node;%PATH%"
set NEXT_TELEMETRY_DISABLED=1
cd /d "%ROOT%api\public"
start "Bayramona API" /min "%TOOLS%\php\php.exe" -S 127.0.0.1:8000 ../vendor/laravel/framework/src/Illuminate/Foundation/resources/server.php
cd /d "%ROOT%new"
start "Bayramona site" /min "%TOOLS%\node\node.exe" node_modules\next\dist\bin\next start -H 127.0.0.1 -p 3000
timeout /t 6 /nobreak >nul
start "" http://localhost:3000/ru/vendor/orders
