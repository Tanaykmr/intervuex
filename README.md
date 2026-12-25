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

**Self-hosted Judge0 (Docker)**

`docker/judge0/` runs [Judge0 CE v1.13.1](https://github.com/judge0/judge0/releases/tag/v1.13.1), the latest release, with its API server, workers, Postgres and Redis. It follows the release's deployment guide: images are pinned, the API listens on `127.0.0.1:2358` only, and telemetry, callbacks and network access from submitted code are off.

Requirements: Linux, Docker with Compose v2, a user that can run `docker`, about 10 GB of free disk for the images (the Judge0 image alone is a 3.3 GB download), and a host on cgroup v1 (see below). Judge0's server and workers run as privileged containers, because its sandbox (isolate) creates cgroups and namespaces for each run.

```shell
npm run judge0:up     # first run writes docker/judge0/.env with random secrets, then starts and waits for Judge0
npm run judge0:smoke  # runs the six editor templates plus a compile error and a runtime error through the app's Judge0 adapter
npm run judge0:down   # stops it; add -- --volumes to also delete its database
```

`judge0:up` prints the values to put in `.env.local` (they are also in `.env.example`):

```js
CODE_EXEC_PROVIDER=judge0
JUDGE0_URL=http://localhost:2358
JUDGE0_API_KEY=<JUDGE0_API_KEY from docker/judge0/.env>
JUDGE0_LANGUAGE_IDS=javascript=63,typescript=74,python=71,java=62,cpp=54,go=60
```

`JUDGE0_API_KEY` is Judge0's `AUTHN_TOKEN`; the app sends it as `X-Auth-Token`. If `.env.local` already has a `JUDGE0_API_KEY` when `docker/judge0/.env` is first created, that value is reused. `docker/judge0/.env` is gitignored; `docker/judge0/.env.example` lists its keys.

Judge0 1.13.1 ships older runtimes than the hosted Judge0 CE, so `JUDGE0_LANGUAGE_IDS` is required:

| Editor language | Judge0 1.13.1 runtime | Id | Not available |
| --- | --- | --- | --- |
| JavaScript | Node.js 12.14.0 | 63 | `?.`, `??` and other ES2020+ syntax |
| TypeScript | TypeScript 3.7.4 | 74 | TS 4.x+ features |
| Python | Python 3.8.1 | 71 | `match`, `list[int]` at runtime (3.9+) |
| Java | OpenJDK 13.0.1 | 62 | records, text blocks; the class must be `public class Main` |
| C++ | GCC 9.2.0 | 54 | most of C++20 |
| Go | Go 1.13.5 | 60 | generics and `any` (Go 1.18); the editor's Go template uses `interface{}` so it runs here |

**Judge0 needs cgroup v1.** Judge0 1.13.1 sandboxes code with isolate 1.x, which only supports cgroup v1. Ubuntu 21.10 and later boot with cgroup v2 only, so on a stock Ubuntu 22.04 or 24.04 every submission fails with an internal error ("Failed to create control group /sys/fs/cgroup/memory/box-…" in the worker logs). `npm run judge0:up` checks `docker info` and refuses to start on cgroup v2 (`JUDGE0_SKIP_CGROUP_CHECK=1` overrides it). cgroup v2 support is still an open issue upstream ([judge0#543](https://github.com/judge0/judge0/issues/543)).

Check the host with `stat -fc %T /sys/fs/cgroup`: `cgroup2fs` means cgroup v2, `tmpfs` means v1. To switch an Ubuntu host to v1:

1. Add `systemd.unified_cgroup_hierarchy=0` to `GRUB_CMDLINE_LINUX` in `/etc/default/grub` (with sudo).
2. `sudo update-grub && sudo reboot`.

What that means by release:

- **Ubuntu 22.04 and 24.04** (systemd 249 and 255): the steps above work.
- **Ubuntu 24.10 and 25.04** (systemd 256 and 257): also add `SYSTEMD_CGROUP_ENABLE_LEGACY_FORCE=1` to the same line, or systemd stays on v2.
- **Ubuntu 26.04 and anything on systemd 258+**: cgroup v1 was removed, so Judge0 1.13.1 cannot run. Use a 22.04 or 24.04 host.
- **macOS or Windows (Docker Desktop, WSL2)**: the Docker VM is cgroup v2, so Judge0 does not run locally. Run it on a Linux VM and tunnel it with `ssh -N -L 2358:127.0.0.1:2358 you@your-vm`; `JUDGE0_URL=http://localhost:2358` then works unchanged.

The switch applies to the whole machine: every container and systemd service on it moves to cgroup v1. Docker 29 still supports v1 but has deprecated it, and rootless Docker needs v2. A machine that runs only Judge0 is the simplest setup.

**Judge0 in production**

Vercel can't run Judge0, because it needs long-running privileged containers. Run it on a small Linux VM (Ubuntu 24.04, at least 2 vCPUs and 4 GB of RAM) and point the deployed app at it:

1. Install Docker, switch the VM to cgroup v1 as above, and reboot.
2. Copy `docker/judge0/` to the VM, create `docker/judge0/.env` from `.env.example` with long random values (or run `npm run judge0:up` from a checkout), and start it with `docker compose -f docker/judge0/docker-compose.yml up -d`.
3. Keep the API on `127.0.0.1` and put a TLS reverse proxy in front of it. With Caddy, the Caddyfile is `judge0.example.com { reverse_proxy 127.0.0.1:2358 }`. Ports published by Docker bypass ufw, so don't bind Judge0 itself to a public address.
4. In Vercel, set `CODE_EXEC_PROVIDER=judge0`, `JUDGE0_URL=https://judge0.example.com`, `JUDGE0_API_KEY` (the VM's token) and the `JUDGE0_LANGUAGE_IDS` above.

Workers default to twice the VM's CPU count; set `COUNT` in `docker/judge0/judge0.conf` to change it. Run nothing else sensitive on that VM: submitted code runs in privileged containers, and Judge0 has had sandbox escapes before (fixed in 1.13.1). To check it from any checkout, run `JUDGE0_URL=https://judge0.example.com JUDGE0_API_KEY=<token> npm run judge0:smoke`.

**Judge0 hosted on RapidAPI**

```js
CODE_EXEC_PROVIDER=judge0
JUDGE0_URL=https://judge0-ce.p.rapidapi.com
JUDGE0_API_KEY=your-rapidapi-key
JUDGE0_LANGUAGE_IDS=
```

For a `*.rapidapi.com` URL the key is sent as RapidAPI headers, and for `*.sulu.sh` as a Bearer token. With `JUDGE0_LANGUAGE_IDS` empty, the default ids match the hosted Judge0 CE (JavaScript 93, TypeScript 94, Python 92, Java 91, C++ 54, Go 95).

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

### Run the app

```shell
npm run dev
```
