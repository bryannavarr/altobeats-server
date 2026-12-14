# Deploying altobeats-backend

Every push to `master` runs `.github/workflows/deploy.yml`:

1. **check**: installs dependencies and loads every route, so broken code never reaches the server.
2. **deploy**: SSHes into the AltoBeats Server (EC2 `i-0d764b1402f5615bf`) and runs `scripts/deploy.sh`. That pulls `origin/master`, runs `npm ci`, restarts the app in its `screen` session and checks it answers.
3. **public check**: confirms `https://server.altobeats.com` responds.

You can also deploy by hand: GitHub → Actions → *Deploy to EC2* → **Run workflow**.

## One-time setup

### 1. On the server: make sure the app folder is a git clone

The deploy does `git reset --hard origin/master`, so the server must hold the code as a git clone. **Anything changed directly on the server and not committed is overwritten on the first deploy.** Run `git status` and `git diff` there first, and commit anything you want to keep.

The app lives in `/home/ubuntu/altobeats-server` and runs as `node alto.server.js` in a `screen` session named `altobeats-server` on port 5000. The deploy restarts it the same way, and appends output to `~/altobeats-server.log`.

```bash
cd ~/altobeats-server && git remote -v && git status
```

### 2. Create a deploy key (don't reuse alto.pem)

On your Mac:

```bash
ssh-keygen -t ed25519 -f ~/.ssh/altobeats_deploy -N "" -C "github-actions-deploy"
# -f is required: with alto.pem available, ssh-copy-id's "already installed?" check
# logs in with alto.pem and wrongly skips the new key.
ssh-copy-id -f -i ~/.ssh/altobeats_deploy.pub -o "IdentityFile=~/Documents/code/pem/alto.pem" ubuntu@54.215.194.166
# confirm the new key works on its own:
ssh -i ~/.ssh/altobeats_deploy -o IdentitiesOnly=yes ubuntu@54.215.194.166 'echo ok'
ssh-keyscan -t ed25519,rsa 54.215.194.166
```

If the server pulls from a **private** GitHub repo, it also needs read access. Add a deploy key on the server and paste its public key into GitHub → Settings → Deploy keys (read-only).

### 3. Add secrets and variables in GitHub

Go to the repo → Settings → Environments → **New environment `production`**, and add:

| Kind | Name | Value |
|---|---|---|
| Secret | `DEPLOY_SSH_KEY` | contents of `~/.ssh/altobeats_deploy` (the private key) |
| Secret | `DEPLOY_KNOWN_HOSTS` | the full output of the `ssh-keyscan` command above |
| Variable | `DEPLOY_HOST` | `54.215.194.166` |
| Variable | `DEPLOY_USER` | `ubuntu` |
| Variable | `DEPLOY_PATH` | the app folder on the server, `/home/ubuntu/altobeats-server` |

Optional: under the `production` environment, add yourself as a **required reviewer**. Each deploy then waits for one click.

### 4. Push to master

Watch the run under the Actions tab. If it fails at "Deploy", the log shows the last 40 lines of `~/altobeats-server.log`.

## CORS

Browsers may call the API only from the sites in `allowedOrigins` (`alto.server.js`): the website, plus local dev ports. To change the list without editing code, set `CORS_ORIGINS` in the server's `.env`.
