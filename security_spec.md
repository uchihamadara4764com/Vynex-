# Vynex Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **PII Isolation**: Private user fields (`email`, `authProvider`, `privateAccount`, `dmPermission`, `theme`) live exclusively in `/users/{userId}` and are readable/writable only by `request.auth.uid == userId`. Public creator profiles live in `/channels/{userId}` with no email or private PII.
2. **Video Ownership**: A video/Short/live document's `creatorId` must equal `request.auth.uid` on creation and is immutable forever. Only the creator can edit title, caption, description, visibility, or delete their upload.
3. **Private Video Isolation**: Documents with `visibility == 'private'` cannot be read or listed by non-owners.
4. **Comment Integrity**: Comments must belong to an existing video document (`exists(/videos/{videoId})`), must stamp `authorId == request.auth.uid`, and can only be deleted by the comment author or video owner.
5. **Reaction Integrity**: Like/dislike docs at `/videos/{videoId}/likes/{userId}` can only be created, updated, or deleted by `request.auth.uid == userId`.
6. **Subscription Integrity**: Subscription docs at `/subscriptions/{subId}` must match `subscriberId == request.auth.uid`, and cannot be modified by anyone else.
7. **DM Participant Gate**: Direct messages in `/chats/{chatId}` and `/chats/{chatId}/messages/{messageId}` are strictly restricted to the 2 UIDs listed in `participantIds`. Non-participants cannot read, list, or inject messages.
8. **Temporal Integrity**: All `createdAt` and `updatedAt` timestamps must match `request.time`.
9. **Path & Size Hardening**: Every document ID matches `^[a-zA-Z0-9_\-]+$` (<= 128 chars; chatId <= 260 chars), and every string/list field has strict length bounds.

## 2. The "Dirty Dozen" Attack Payloads (Must All Return PERMISSION_DENIED)
1. **Identity Spoofing on Video Create**: Authenticated user `uid_a` writes `/videos/vid_1` with `creatorId: "uid_b"`.
2. **PII Cross-Read**: Authenticated user `uid_a` reads `/users/uid_b` (containing `email`).
3. **Shadow Field Injection on Channel**: User `uid_a` writes `/channels/uid_a` with ghost field `isAdmin: true` or `verified: true`.
4. **Private Video Scraping**: User `uid_a` queries `/videos` without `visibility == 'public'` expecting `uid_b`'s private video.
5. **Fake Timestamp Injection**: User `uid_a` writes `/videos/vid_2` with `createdAt: "2099-01-01T00:00:00Z"`.
6. **Comment Impersonation**: User `uid_a` creates `/videos/vid_1/comments/cm_1` with `authorId: "uid_b"`.
7. **Orphaned Comment Write**: User `uid_a` creates `/videos/nonexistent_vid/comments/cm_2`.
8. **Unauthorized Counter Manipulation**: User `uid_a` updates `/videos/vid_1` setting `likesCount: 999999` or `views: 500000`.
9. **Cross-User Like Deletion**: User `uid_a` deletes `/videos/vid_1/likes/uid_b`.
10. **Subscription Hijack**: User `uid_a` creates `/subscriptions/uid_b_uid_c` with `subscriberId: "uid_b"`.
11. **DM Eavesdropping**: User `uid_c` reads/lists `/chats/uid_a_uid_b/messages` when `uid_c` is not in `participantIds`.
12. **ID Poisoning & Value Poisoning**: User `uid_a` creates `/videos/bad$id!!` or updates `title` with a 50KB string.
