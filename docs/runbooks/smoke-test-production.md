# Smoke Test Production

**Use when:** the production has been depoyed and the action has been completed. To test production
**Last drilled:** never | (updated by the PR that ran the drill)

## Before you start

- Live url: https://campus-hub.blackstone-9d7b6e52.centralus.azurecontainerapps.io/
- Blast radius: Database connection to a sql client like DBeaver

## Steps

1. Health check.

```bash
curl -i https://campus-hub.blackstone-9d7b6e52.centralus.azurecontainerapps.io/api/health
```

**Result**: `{"status":"ok","db":"ok"}`
Success ✅

2. HTTPS. Open https://campus-hub.blackstone-9d7b6e52.centralus.azurecontainerapps.io/, without the s. You should end up on https:// with the padlock, or be refused outright. Either is a pass. A page served over plain http:// is a fail.

**Result**: Browser redirects to the https:// version and a padlock is shown
Success ✅

3. Sign in, for real. Sign in with username and email(Github Auth wasn't used). In DevTools → Application → Cookies, the session cookie is called `session`, with HttpOnly and Secure checked.

**Result**: I was able to sign in with my email and username. The session cookie is indeed `session`. We didn't use github Auth so no `__Secure-authjs.session-token` was there.
Success ✅

4. Two people, zero bleed, in production. A teammate signs in on their phone. Each of you creates something, and neither of you can see the other's. Their item's URL from your session is a 404. This was done in 2 different browers to simulate 2 people.

**Result**: At this point in the app there aren't any private resouces that could be accessed by the URL only. However, it's verified that /posts only shows post that the current session user has created and not the posts from the other user. Will be updated in the future. The PRs have been made already.

Success ✅

5. The core flow on a phone. Do your product's main job start to finish on an actual phone, on cellular, not wifi.
   **Result**: Apps works normally on mobile. Created and signed into an account on mobile, updated profile and created a few posts.

   Success ✅

6. Cold start. Leave the app alone until it scales to zero (give it at least ten minutes), then load it and time the first response. Write the number down. That's what your first user of the day waits.

**Result:** Time ~70 seconds for a cold start.

Success ✅

7. No secrets in the page. View source and search the JavaScript in DevTools → Sources for your AUTH_GITHUB_SECRET value. Nothing. Then from the repo root, `git ls-files | grep -i env` lists .env.example and nothing else.

**Result:** Github Auth wasn't used. Nonetheless, no other secrets were exposed in client code. The command returns only `.env.example`

Success ✅

8. Logs. `az containerapp logs show -n campus-hub -g campus_hub --follow`, then load a page. Your request shows up. Now you know where to look at 11pm.

**Result:** Logs shows the requests and information.

Example logs

```json
{"TimeStamp": "2026-12-01T17:14:27.8992453+00:00", "Log": "F"}
{"TimeStamp": "2026-12-01T17:14:27.8992471+00:00", "Log": "F To prepare for this change:"}
{"TimeStamp": "2026-12-01T17:14:27.8992483+00:00", "Log": "F - If you want the current behavior, explicitly use 'sslmode=verify-full'"}
{"TimeStamp": "2026-12-01T17:14:27.8992496+00:00", "Log": "F - If you want libpq compatibility now, use 'uselibpqcompat=true&sslmode=require'"}
{"TimeStamp": "2026-12-01T17:14:27.8992506+00:00", "Log": "F"}
{"TimeStamp": "2026-12-01T17:14:27.8992516+00:00", "Log": "F See https://www.postgresql.org/docs/current/libpq-ssl.html for libpq SSL mode definitions."}
{"TimeStamp": "2026-12-01T17:14:27.8992568+00:00", "Log": "F (Use `node --trace-warnings ...` to show where the warning was created)"}
{"TimeStamp": "2026-12-01T17:15:28.82567", "Log": "No logs since last 60 seconds"}
```

Success ✅

9. Rollback, before you need it. `az containerapp revision list -n campus-hub -g campus_hub -o table`. Write down the name of the revision serving right now, because that's your last good one.

**Result**: Name: `campus-hub--0000002`
Success ✅

## Related

- Spec of the system being operated on: `docs/specs/deploy.md
