# NeuroLearn — React + MySQL

## Windows / VS Code setup
1. Install Node.js 22.12+ and MySQL Server (Workbench alone is not the server).
2. In MySQL Workbench, open and execute `database/neurolearn.sql` **once on a fresh database**. If the Java project database already contains the 300 questions, skip this import to avoid duplicates. The backend creates additional tables automatically.
3. Open this folder in VS Code. Copy `.env.example` to `.env` and set DB_PASSWORD to your MySQL password. Never commit `.env`.
4. Run `npm install` in the terminal (internet required).
5. Run `npm run server` in the first terminal. In a second terminal run `npm run dev`. Open the URL Vite prints.
6. Check `http://localhost:3001/api/health` for `{ "connected": true }`.

Existing Java accounts and quiz/revision/exam/reminder records are compatible with the same database. React tasks, goals, schedule and subject customization are stored in a per-user MySQL JSON record (`web_state`); these are separate from the Java task and goal tables. Browser local storage is only used for appearance preference. Existing browser-only accounts/data are not automatically migrated. Sign in again after refresh/server restart. Reminders check every 15 seconds while the signed-in page is open; browser throttling can delay background tabs. No closed-browser push notifications. Revision feedback is displayed after submission. Password hashing follows the original Java SHA-256 format for compatibility; use a modern password KDF and HTTPS before public deployment. This is a local student project.

Validation: backend syntax checked. Full build and live MySQL integration were not verified in the preparation environment because dependencies and a running MySQL server were unavailable. Run npm install on your machine.
