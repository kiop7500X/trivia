# Security Specification — Online Duel Rooms (`/duel_rooms/{roomCode}`)

## Data Invariants
1. **Authentication & Verification**: All reads and writes require `request.auth != null && request.auth.token.email_verified == true`.
2. **No Enumeration (`list` Denied)**: `allow list: if false;` — rooms can only be fetched by exact 6-character uppercase room code (`^[A-Z0-9]{6}$`).
3. **Zero PII**: Only short nicknames (`<= 40` chars) and opaque UIDs are stored; emails, phone numbers, and addresses are never stored.
4. **Immutable Ownership & Timestamps**: `roomCode`, `hostUid`, `createdAt`, `gameType`, `gameId`, and `questionIds` cannot be altered after creation. `guestUid` can only be set once (from `null` to `request.auth.uid`) during the `waiting` -> `playing`/`waiting` Join action, and is immutable thereafter.
5. **Action-Based Updates**: Every update matches a specific named action (`join`, `host_progress`, `guest_progress`, `rematch`) wrapped in `isValidDuelRoom(incoming())`, enforcing `affectedKeys().hasOnly([...])` and `updatedAt == request.time`.
6. **Score & Array Bounds**: `questionIds.size() <= 10`, scores `0..1000`, progress `0..10`, CPS `0..50`.

## Dirty Dozen Adversarial Payloads (Must Return `PERMISSION_DENIED`)
1. Unauthenticated `get` / `create` on `/duel_rooms/ABC123`.
2. Unverified email (`email_verified: false`) attempting `create` or `update`.
3. `list` query on `/duel_rooms` to scrape active room codes.
4. Invalid room code ID poisoning (e.g., `/duel_rooms/bad_id_with_150_chars...`).
5. Identity spoofing on `create`: `hostUid != request.auth.uid`.
6. Shadow / ghost field injection on `create` or `update` (e.g., `isAdmin: true`).
7. Non-participant updating an active room (`request.auth.uid != hostUid && request.auth.uid != guestUid`).
8. Host tampering with `guestScore` or `guestDone` during `host_progress`.
9. Guest tampering with `hostUid`, `hostScore`, or `questionIds`.
10. Value poisoning: setting `hostScore: 999999` or `hostName: "a".repeat(200)`.
11. Client-forged timestamp (`createdAt != request.time` or `updatedAt != request.time`).
12. `questionIds` array overflow (`size() > 10`) or wrong element type (`["hacked"]`).
