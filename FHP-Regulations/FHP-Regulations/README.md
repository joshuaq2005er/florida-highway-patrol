# FHP Regulations Portal — Florida State Roleplay

Unofficial FSRP roleplay vehicle and division regulations portal. All content is protected by Discord sign-in and the FSRP guild membership check. No database, Supabase, account requests, or owner role.

## 1. New GitHub repository

Create a **private** repository, e.g. `fhp-regulations`. Upload the contents of this folder (not the enclosing folder) to its main branch. The repository root must contain `package.json`, `server.mjs`, `model.mjs`, `seed.json`, and `public/`.

After the upload, create a new branch named **data** from **main** using the GitHub branch selector. Do not merge data into main. Render deploys main; the website saves its edits, vehicle images and audit history to data. The original FSRP Enhanced repository is not used.

## 2. GitHub token

In GitHub Settings → Developer settings → Personal access tokens → Fine-grained tokens, generate a token. Under repository access, choose only the new private repository. Set repository Contents permission to **Read and write** (Metadata is automatic). Copy the token into Render's GITHUB_TOKEN environment variable. Keep it secret; do not commit or share it. Renew the token when it expires. The data branch must allow the token to write commits without a pull request.

## 3. Discord

Reuse the same Discord application and bot as FSRP Enhanced. In Discord settings, enable Developer Mode and copy the FSRP server ID and the exact OOTC, ADU editor and CIU editor role IDs. Regular FSRP members do not need a particular role. In the existing app's OAuth2 settings add the new redirect URL, e.g. `https://fhp-regulations.onrender.com/callback`. Leave the original FSRP Enhanced redirect in place. The bot must already be in the configured FSRP server and able to look up guild members. No additional bot process is created.

## 4. Render

Create a **new Web Service**, connect the new private repo and give it a name. Use these settings:

- Branch: main
- Root Directory: blank if the files are at the repository root
- Runtime: Node
- Build Command: npm install
- Start Command: npm start
- Instance: choose your preferred plan (Free is supported)
- Health Check Path: /health

Add environment variables using the .env.example names. Set BASE_URL to the exact assigned https origin (no final slash); DISCORD_CLIENT_ID, DISCORD_CLIENT_SECRET, DISCORD_BOT_TOKEN and DISCORD_GUILD_ID can be reused from your old service. Generate a new SESSION_SECRET (at least 32 random characters). Set OOTC_ROLE_IDS, ADU_ROLE_IDS and CIU_ROLE_IDS to exact Discord role IDs, with comma-separated IDs supported. OOTC_ROLE_IDS is mandatory; ADU/CIU can be empty until set. Set GITHUB_DATA_REPO to your GitHub username/new repo name, GITHUB_DATA_BRANCH to data, and GITHUB_TOKEN to the token you generated.

Never put secrets in GitHub or browser code. Deploy when the environment variables are in place.

## 5. Testing

1. Open the Render URL, verify with Discord, make sure you are a member of the configured server.
2. Main Regulations has 37 imported entries, including trailers. Search and open a vehicle. The default is dark / glassy; change via Settings.
3. Sign in as an ordinary member: no edit controls or audit log. An ADU role permits only ADU, CIU role permits only CIU. OOTC can edit everything and add new divisions with their own role IDs. Roles are rechecked on every write and briefly cached for reads.
4. As OOTC, add a test regulation or attach a vehicle image, then reload. Confirm it remains. Check Audit Logs; review before/after. Restore is a full catalogue snapshot, not a selective revert; it makes a new audit commit, preserving history. Delete the test entry.
5. Never make the repository public: seed regulations, attached images and audit history are stored there. GitHub repository administrators can independently alter history; website audit records are not tamper-proof against GitHub administrators.

## Optional: domain

Add your purchased custom domain in Render, configure DNS using the records it provides, and verify it. Once HTTPS works, add the new /callback to Discord OAuth2 and change BASE_URL in Render, then deploy. Keep your old site's redirect URL.

## Content and scope

Loaded from the supplied Google Doc FHP | Official Vehicle Regulations:
https://docs.google.com/document/d/1OWgDPXP3rt_8cYJNqKbs8LcFM3i1_z2qEam9EPzu_Wc

Rank thresholds and the original vehicle list are retained. ALPRs are optional on supported motor vehicles. Spelling and minor lighting labels are normalized. Conflicts in the source (notably LED Spotlight and cage appearing in required and prohibited fields) are flagged, not silently rewritten. ADU and CIU start with empty uniform and vehicle sections. Upload vehicle images in the editor; they are compressed proportionally to JPEG and displayed without stretching. No original vehicle screenshots are included.

The source is copied at import time, not synced to Google Docs after deployment; edits are managed through this website. Git-backed storage has API quotas and repository size limits. Keep images reasonably sized and rotate the GitHub token at expiration.

Local checks: npm test. Node 22+ is required. Live Discord and GitHub integration needs your actual credentials; the included tests do not access your real account.
