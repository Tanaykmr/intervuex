<h1 align="center">✨ Video Calling Interview Platform ✨</h1>

![Demo App](/public/screenshot-for-readme.png)

Highlights:

- 🚀 Tech stack: Next.js & TypeScript, Stream, Convex, Clerk
- 🎥 Video Calls
- 🖥️ Screen Sharing
- 🎬 Screen Recording
- 🔒 Authentication & Authorization
- 💻 Server Components, Layouts, Server Actions
- 🎭 Client & Server Components
- 🛣️ Dynamic & Static Routes
- 🎨 Styling with Tailwind & Shadcn
- ✨ Server Actions

### Setup .env file

```js
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=
CLERK_SECRET_KEY=
CONVEX_DEPLOYMENT=
NEXT_PUBLIC_CONVEX_URL=
NEXT_PUBLIC_STREAM_API_KEY=
STREAM_SECRET_KEY=
```

### Code execution ("Run code")

The interview editor runs code on the server through `POST /api/code/execute`. Only signed-in users who are in the Stream call (creator, member or current participant) can run code. Each user gets 10 runs per minute per server instance, code is capped at 64 KB, and each run times out after 20 seconds.

Pick a provider with `CODE_EXEC_PROVIDER`. Until it is set, the Run button is disabled and shows "Code execution isn't configured". See `.env.example`.

**Self-hosted Piston**

```shell
docker run --privileged -d -p 2000:2000 --name piston ghcr.io/engineer-man/piston
# install the six runtimes the editor offers
for lang in node typescript python java gcc go; do
  curl -s -X POST localhost:2000/api/v2/packages -H 'Content-Type: application/json' \
    -d "{\"language\":\"$lang\",\"version\":\"*\"}"
done
```

```js
CODE_EXEC_PROVIDER=piston
PISTON_URL=http://localhost:2000
```

The latest installed version of each language is used.

**Judge0 (hosted on RapidAPI, or self-hosted)**

```js
CODE_EXEC_PROVIDER=judge0
JUDGE0_URL=https://judge0-ce.p.rapidapi.com
JUDGE0_API_KEY=your-rapidapi-key
```

For a `*.rapidapi.com` URL the key is sent as RapidAPI headers, for `*.sulu.sh` as a Bearer token, and for anything else (a self-hosted Judge0 with authentication on) as `X-Auth-Token`. The default language ids match the hosted Judge0 CE (JavaScript 93, TypeScript 94, Python 92, Java 91, C++ 54, Go 95). An older self-hosted Judge0 1.13 only has ids up to 89, so set `JUDGE0_LANGUAGE_IDS`, e.g. `javascript=63,typescript=74,python=71,java=62` (its Go 1.13 cannot compile the editor's Go template).

### Run the app

```shell
npm run dev
```
