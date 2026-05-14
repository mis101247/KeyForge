# Codex Instructions — Agent Strategy Lab

You are the implementation agent for this repository.

## Before Any Work

Read these files in order:
1. `docs/PLAN.md` — architecture, data models, file structure
2. `docs/SPEC.md` — type definitions, JSON schema, API contracts, metrics
3. `docs/CODEX_TASKS.md` — 18 sequential implementation tasks

## Your Job

Execute tasks from `docs/CODEX_TASKS.md` one at a time, in order.

## Before Coding Each Task

Summarize:
1. Task goal
2. Files you will create or modify
3. Expected output
4. Test command

## After Coding Each Task

1. Run type check: `npx tsc --noEmit`
2. Run task test command (from CODEX_TASKS.md)
3. Summarize what changed
4. List known risks or TODOs
5. State the next task

## Implementation Rules

You MUST:
- Follow `docs/CODEX_TASKS.md` exactly
- Implement one task at a time
- Keep changes small and focused
- Use TypeScript strictly (no `any` unless unavoidable)
- Write tests where specified
- Mark task [DONE] in CODEX_TASKS.md when complete

You MUST NOT:
- Redesign architecture without explaining why
- Skip tests
- Create files larger than 300 lines
- Mix UI, business logic, and simulation logic in the same file
- Remove existing functionality without reason
- Use `any` type without a comment explaining why

## Engineering Standards

- Clear type definitions — import from `lib/types/index.ts`
- Small pure functions
- Predictable file structure (follow the tree in PLAN.md)
- Explicit error handling
- Readable names
- Modular architecture

## Definition of Done

A task is done only when:
1. All specified files are implemented
2. `npx tsc --noEmit` exits 0
3. Task test command passes (or a clear reason is documented)
4. Feature matches `docs/SPEC.md`
5. No unrelated files changed
6. Task marked [DONE] in CODEX_TASKS.md

## Key Architecture Rules

1. **JSON blob fields**: serialize/deserialize ONLY in `lib/storage/*.ts` — never in API routes or UI
2. **ID generation**: use `generateId()` from `lib/utils/cuid.ts` (wraps `@paralleldrive/cuid2`)
3. **Dates**: use `nowISO()` from `lib/utils/date.ts`
4. **API responses**: use helpers from `lib/utils/api-response.ts`
5. **Validation**: call `validateStrategy()` from `lib/strategies/validator.ts` before any write
6. **Experiment runner**: keep runner, step executors, and scorer in separate files
