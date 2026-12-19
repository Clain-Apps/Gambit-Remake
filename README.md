# App-Template

Starting point for a new Next.js application. The first page is a demo of the App Framework interface elements and styles. Replace that demo with the application you want to build. Next.js covers pages, server routes, and backend work in one app. Do not rebuild the shared framework or the deploy pipeline.

## Start a new app

1. On GitHub, use **Use this template**.
2. Make the new repository public. Deploy needs the organisation secret `VPS_SSH_KEY`, and that secret is currently available to public repositories.
3. Rename `name` in `package.json` to the repository name.
4. Push to `main`. The app is served at `https://<repository-name>.clain.au`.

## What this starter already has

- Next.js App Router in `src/app`
- A demo landing page that shows `af-theme`, `af-heading`, `af-panel`, buttons, and forms
- Application configuration in `src/configuration.ts`
- Shared deploy caller in `.github/workflows/deploy.yml`
- Shared Cursor rules in `.cursor/rules/framework`

`framework.config.json` is the list of Framework modules. `true` means this app uses that module. `false` means it does not.

| Module             | This starter | Purpose                   |
| ------------------ | ------------ | ------------------------- |
| `app-config`       | on           | Typed environment values  |
| `cursor-standards` | on           | Shared Cursor rules       |
| `deploy`           | on           | Shared deploy workflow    |
| `dev-tools`        | off          | Framework CLI             |
| `realtime`         | on           | Socket.IO connections     |
| `ui`               | on           | Shared interface elements |

A module that is not in that file does not exist yet. Payments, login, and other catalogue ideas stay in App-Framework until they have an implementation. Do not copy them into the app.

## Where to put new work

| Path                    | Put this here                         |
| ----------------------- | ------------------------------------- |
| `src/app`               | Pages, layouts, and server routes     |
| `src`                   | Application code used by those routes |
| `.cursor/rules`         | Rules for this product only           |
| `framework.config.json` | Which Framework modules are on        |

Leave `.cursor/rules/framework` and `.github/workflows/deploy.yml` unchanged.

## Do

- Start every new app from this template.
- Keep generic solutions in [App-Framework](https://github.com/Clain-Apps/App-Framework).
- Turn a Framework module on in `framework.config.json`, then install its GitHub Release file.
- Use Next.js for frontend and backend work in this app.
- Run `pnpm check` before you rely on a change.

## Do not

- Copy Framework package source into the app.
- Add deploy host, path, or domain settings. The shared workflow owns those.
- Recreate a problem App-Framework already solves.
- Edit the shared Cursor rules in `.cursor/rules/framework`.
- Treat a catalogue idea as available before App-Framework implements it.

## Commands

```bash
pnpm install
pnpm dev
pnpm check
```

The page title comes from `APP_NAME` in `.env`. See `.env.example`. The deployed starter is `https://app-template.clain.au`.
