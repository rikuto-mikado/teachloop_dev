# TeachLoop

A real-time classroom app that shows students' understanding at a glance and instantly pairs them up for peer teaching.

Students tap one of three choices: **😄 Got it**, **🤔 Mostly OK** or **🙋 Need help**. The teacher sees the whole class update live. With one button, the app matches students who understood with students who need help, and they teach each other.

## Features

- **Rooms without accounts**: create a room and get a 6-digit code plus a QR code. Students join by entering the code or scanning the QR.
- **Live comprehension check**: a stacked bar and name lists update in real time as answers come in.
- **Automatic peer matching**: pairs or small groups built from the answers, with roles (teach / learn / check together).
- **Group chat (optional)**: lets group members talk only while they are teaching each other. The teacher can read every chat, post in any group, delete messages, and turn chat off at any time.
- **Find your partner**: every group gets a color and a letter (red A, blue B, …). When pairs are announced, each phone shows its group's mark full screen, so students find each other by holding up their phones.
- **Question plan**: enter the lesson's questions in advance (paste a whole list). The next question fills in automatically, and you can add, reorder, or edit questions during class.
- **Teaching timer**: an optional countdown that starts when groups are formed, shown on the teacher's screen and every phone. The teacher can also start, extend, or stop it during class.
- **Demo mode**: try the whole flow alone. Simulated students join, answer, chat, and finish teaching.
- **Group size**: automatic pairs and small groups (default), or groups of 3–6 with someone who can teach in every group.
- **Sound effects**: soft synthesized cues for new questions, matching, finishing and time up. The teacher can silence students' devices, and everyone can mute their own.
- **Original icons**: the app uses its own icon set and characters instead of emoji.
- **Downloads**: the teacher can download the class summary as CSV (opens in Excel) or print it as PDF. Students can save their own record of the class as an image.
- **Teacher controls**:
  - close admissions anytime (up to 50 students)
  - remove a participant
  - privacy mode that blurs names for projectors
  - end-of-class summary
- **Built for real classrooms**: survives flaky phone connections with auto-reconnect, works on phones and on projectors, supports dark mode, and is keyboard and screen-reader friendly.

## Tech stack

|          |                                                                   |
| -------- | ----------------------------------------------------------------- |
| Frontend | Vite, React 19, TypeScript, Tailwind CSS v4, Motion               |
| Backend  | Django 5, Django Channels (WebSocket), Daphne                     |
| Hosting  | Render: Static Site for the frontend, Web Service for the backend |

There is no database. Room state lives in memory in a single backend process. Rooms are deleted when the host closes them or after 12 hours of inactivity.

## Getting started

**Backend** (Python 3.12+), served at http://localhost:8000:

```bash
cd backend
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements-dev.txt
python manage.py runserver 8000
```

**Frontend** (Node 22.12+), served at http://localhost:5173:

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173 and click **部屋を作成する** (Create room). To try it as a student, open a second browser window or a private window and join with the room code.

No `migrate` or `createsuperuser` is needed, because the app uses no database.

## Tests

```bash
# backend
cd backend && pytest && ruff check . && mypy classroom

# frontend
cd frontend && npm run typecheck && npm run lint && npm run test && npm run build
```

## Deployment (Render)

`render.yaml` defines both services.

| Service                                                     | Settings                                                                                                                                                                                  |
| ----------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Backend** (Web Service, paid instance so it never sleeps) | Root directory: `backend`<br>Start command: `daphne -b 0.0.0.0 -p $PORT config.asgi:application`<br>Env vars: `DJANGO_SECRET_KEY`, `FRONTEND_ORIGIN`<br>Keep it to **one instance**.      |
| **Frontend** (Static Site)                                  | Root directory: `frontend`<br>Build command: `npm ci && npm run build`<br>Publish directory: `dist`<br>Rewrite: `/*` → `/index.html`<br>Env vars: `VITE_API_BASE_URL`, `VITE_WS_BASE_URL` |

Deploying restarts the backend, which clears every live room. Deploy outside class hours.

## Project structure

```
backend/    Django + Channels: room store, matching, WebSocket consumer, REST API
frontend/   React app: landing, join, host console, student room
example/    Original Google Apps Script prototype (reference only)
render.yaml Render Blueprint
```

## Author

[@rikuto-mikado](https://github.com/rikuto-mikado)

## License

[MIT](LICENSE)
