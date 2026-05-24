# AGENTS.md

## Project

This repository is a local-only quiz application for certification study.

The app helps the user:
- register multiple-choice questions
- solve quizzes
- review answer history
- generate original practice questions later via an AI provider
- ask follow-up questions later via an AI tutor/chat provider

## Architecture principles

- Keep the core quiz application independent from Codex App Server.
- Do not call Codex App Server directly from UI components.
- Put all AI integrations behind a provider interface.
- Start with a Dummy provider before implementing Codex integration.
- Generated questions must be saved as draft before activation.
- Validate generated questions before saving:
  - exactly 4 choices
  - exactly 1 correct choice
  - non-empty stem
  - non-empty explanation

## Tech stack

- Backend: FastAPI
- Database: SQLite
- Frontend: Vite + React + TypeScript
- Local development only
- No Docker unless explicitly requested

## Safety / content rules

- Do not create or encourage real exam dumps.
- Do not reproduce actual certification exam questions.
- Generate original practice questions for learning.
- Prefer concept understanding over memorization.

## Working rules

- Before large changes, present a short plan.
- Make small, reviewable changes.
- After changes, explain:
  - changed files
  - how to run
  - how to test
  - known limitations
- Do not add large dependencies without explaining why.
