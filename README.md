# DevDeck

A small private board for a developer team: one stopwatch each, a note required to stop it,
and everyone sees what the others are doing.

React + Vite, no UI libraries. It uses the `team` API of the Django backend (`/api/v1/team/`),
which also handles sign-in: a name and a password, for members of its `Team` group. Add people and
set passwords in the Django admin under Team, Team members.

## Run

    npm install
    npm run dev        # expects the API on http://127.0.0.1:8000 (or set VITE_PROXY_TARGET)

## Deploy

`npm run build`, then serve `dist/` as static files on its own site, forwarding `/api/` to the
backend on the same origin.
