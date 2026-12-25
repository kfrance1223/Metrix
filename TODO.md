# TODO

Open issues as of 2026-12-25, most urgent first.

## P0: before a public launch

- [ ] **Confirm migration 007 is live in production.** Without it, a signed-in user who knows the right IDs could accept another user's recommendation and change their target. Check with `bunx supabase migration list`.
- [ ] **Confirm Supabase auth settings in production.** Set the site URL and redirect URLs, and use a real email provider. `supabase/config.toml` covers only localhost, and login relies on emailed links.
- [ ] **Add account deletion.** Migration 007 already cascades the data. It still needs a button in Settings and a server action that uses the Supabase service-role key (server only, never `NEXT_PUBLIC_`).
- [ ] **Add a privacy policy.** The app stores health and finance data. Link it from the login page and Settings.
- [ ] **Test day boundaries signed in.** Log an entry in the evening, US time, on a UTC host and check it counts for today. Only automated tests have covered this so far.

## P1: wrong results or failed saves

- [ ] **Allow two backdated entries for one item on the same day.** Both are saved as local noon, so the second breaks the unique index on `(submetric_id, recorded_at)` and fails. See `toRecordedAt()` in `components/metrics/EntryForm.tsx` and migration 003.
- [ ] **Check percentage items with a target of 1.** That was the form's old default and scoring ignored it. They now reach 100% almost immediately.
- [ ] **Decide what to do with older form entries.** Those saved at exactly midnight UTC show one day early for US users.
- [ ] **Handle errors in "accept all" recommendations.** `acceptAllRecommendations()` in `lib/actions.ts` ignores failed updates and can mark a recommendation accepted when its target didn't change.

## P2: quality

- [ ] **Upgrade Next.js and bring back the loading skeletons.** With `loading.tsx` on 16.2.7 or 16.2.12, about 1 save in 6 didn't show until a reload; 16.5.3 had no failures in 43 tries. After upgrading, revert the commit "Remove loading skeletons that block page updates".
- [ ] **Add password reset.** Magic links cover it for now.
- [ ] **Extend the tests.** They cover period, streak, history and scoring logic, but not server actions or the UI.
- [ ] **Remove `@heroui-pro/react` if it isn't needed.** Nothing in `app`, `components` or `lib` imports it.
