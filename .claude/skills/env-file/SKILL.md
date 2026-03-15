---
name: env-file
description: Create a .env file for users to store API keys and access tokens securely so they aren't entering secrets directly into the chat. Use when the user wants to set up environment variables, store credentials, configure API keys, or manage access tokens for their project.
---

# Env File Skill

Help the user create or update a `.env` file to store secrets (API keys, access tokens, credentials) securely — without typing them into the chat.

## Key Principles

- **Never ask the user to paste secrets into the chat.** Always use a shell-based input method.
- **Never log or echo secret values** in command output.
- Always add `.env` to `.gitignore` so secrets aren't committed.
- Create a `.env.example` with placeholder values to document required variables.

## Workflow

Make a todo list for all tasks and work through them one at a time.

### 1. Discover What's Needed

Scan the project to identify what environment variables are already expected:

```bash
# Find references to process.env, os.environ, getenv, etc.
grep -r "process\.env\." . --include="*.js" --include="*.ts" --include="*.mjs" -h | \
  grep -oP 'process\.env\.\K[A-Z_]+' | sort -u

grep -r "os\.environ\|os\.getenv\|dotenv" . --include="*.py" -h | \
  grep -oP '(?:environ\[.?|getenv\(.?)\K[A-Z_a-z]+' | sort -u

grep -r "ENV\[" . --include="*.rb" -h | \
  grep -oP "ENV\[.?\K[A-Z_a-z]+" | sort -u

# Also check any existing .env.example or .env.sample
cat .env.example 2>/dev/null || cat .env.sample 2>/dev/null || true
```

Also read the README and any docs for context on what keys the project needs.

### 2. Check for Existing .env

```bash
[ -f .env ] && echo "EXISTS" || echo "NOT_FOUND"
```

If `.env` already exists, show the user the current variable **names only** (not values):

```bash
grep -v '^\s*#' .env | grep '=' | cut -d= -f1
```

Ask the user whether to:
- Add new variables to the existing file
- Replace specific variables
- Start fresh

### 3. Determine Variables to Set

Present the user with the list of discovered variable names and ask which ones they want to set now. For any variables not found automatically, ask if there are additional ones to add.

Format your message like:
```
I found these environment variables referenced in the project:
- API_KEY
- DATABASE_URL
- SECRET_TOKEN

Which would you like to set? (You can also add others not listed.)
```

### 4. Collect Secrets Securely

**IMPORTANT: Never ask the user to type secrets into the chat.**

Instead, instruct the user to enter each secret value via a terminal prompt using one of these methods:

#### Method A — Interactive shell prompt (preferred)
Tell the user to run this in their terminal (one per variable):
```bash
read -rs VAR_NAME && echo "VAR_NAME=$VAR_NAME" >> .env && echo "Saved."
```

Provide the exact commands with the real variable names substituted, e.g.:
```bash
read -rs API_KEY && echo "API_KEY=$API_KEY" >> .env && echo "Saved."
read -rs DATABASE_URL && echo "DATABASE_URL=$DATABASE_URL" >> .env && echo "Saved."
```

Explain: "Run each command, paste your secret when prompted (it won't be displayed), then press Enter."

#### Method B — Write placeholder then edit
If the user prefers to use a text editor:
```bash
cat >> .env << 'EOF'
API_KEY=YOUR_VALUE_HERE
DATABASE_URL=YOUR_VALUE_HERE
EOF
```
Then instruct: "Open `.env` and replace each `YOUR_VALUE_HERE` with your actual secret."

Use Method A by default. Offer Method B if the user asks.

### 5. Protect .env in .gitignore

Ensure `.env` is excluded from version control:

```bash
if ! grep -qxF '.env' .gitignore 2>/dev/null; then
  echo '.env' >> .gitignore
  echo "Added .env to .gitignore"
fi
```

If `.gitignore` doesn't exist, create it:
```bash
[ -f .gitignore ] || touch .gitignore
```

Also add common variants:
```bash
for pattern in '.env' '.env.local' '.env.*.local'; do
  grep -qxF "$pattern" .gitignore || echo "$pattern" >> .gitignore
done
```

### 6. Create or Update .env.example

Create a `.env.example` file with the variable names and placeholder values (no real secrets). This documents what variables are required without exposing values:

```bash
cat > .env.example << 'EOF'
# Copy this file to .env and fill in your values
# Never commit .env to version control

API_KEY=your_api_key_here
DATABASE_URL=your_database_url_here
SECRET_TOKEN=your_secret_token_here
EOF
```

Add comments explaining where to obtain each key when known (e.g., "# Get this from https://platform.openai.com/api-keys").

Ensure `.env.example` IS committed (it has no real values):
```bash
grep -qxF '.env.example' .gitignore && \
  sed -i '/^\.env\.example$/d' .gitignore && \
  echo "Removed .env.example from .gitignore (it's safe to commit)"
```

### 7. Verify Setup

Confirm the file structure is correct without revealing secrets:

```bash
# Show variable names only
echo "=== Variables set in .env ==="
grep -v '^\s*#' .env | grep '=' | cut -d= -f1 | sed 's/^/  /'

# Confirm .env is gitignored
echo ""
echo "=== .gitignore status ==="
git check-ignore -v .env 2>/dev/null && echo ".env is properly gitignored" || echo "WARNING: .env may not be gitignored"
```

### 8. Show Usage Instructions

Provide a brief snippet for how to load the `.env` file in the user's stack:

**Node.js:**
```js
// npm install dotenv
require('dotenv').config();
// or in ESM: import 'dotenv/config';
const key = process.env.API_KEY;
```

**Python:**
```python
# pip install python-dotenv
from dotenv import load_dotenv
import os
load_dotenv()
key = os.getenv("API_KEY")
```

**Shell:**
```bash
export $(grep -v '^#' .env | xargs)
```

**Docker Compose:**
```yaml
env_file:
  - .env
```

Only show the snippet relevant to the user's detected stack.

### 9. Commit Safe Files

Stage and commit only the safe files (never `.env`):

```bash
git add .gitignore .env.example
git commit -m "Add .env.example and gitignore env files"
```

If the user hasn't set up git or doesn't want a commit, skip this step.

## Wrap Up

In your final message, provide:

- List of variable **names** that were set (not values)
- Confirmation that `.env` is gitignored
- Location of `.env.example` for teammates
- The relevant usage snippet for their stack
- Reminder: "Your secrets are stored locally in `.env` and will never be committed to version control."

## Security Reminders

- Never display, echo, or log secret values
- Never suggest committing `.env`
- If the user accidentally pastes a secret in the chat, immediately tell them to treat it as compromised and rotate it
- If using Claude Code on the web (remote environment), note that `$CLAUDE_ENV_FILE` can be used in hooks to inject variables into the session without exposing them in chat
