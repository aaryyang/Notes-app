# ThinkBoard

ThinkBoard is a shared notes board for keeping reminders, meeting details and ideas in one place. Write a note, find it on the board, update it as plans change and delete it when the work is done. MongoDB stores notes across browser sessions.

[GitHub repository](https://github.com/aaryyang/Notes-app) · [Runnable demo](./demo.mjs) · [Code0 development notes](#development-with-code0)

**Use sample data only.** Everyone who can reach the API can read, change and delete every note.

## Quick demonstration

After installing dependencies, run `node demo.mjs` from the repository root. It exercises the real controllers and Mongoose document validation with temporary in-memory storage. No database credentials are needed for this mode.

| Action | Expected result |
| --- | --- |
| Create a reminder with the text “Bring slides” | The controller returns 201 and a note ID |
| Read the note and list the board | Both responses include the new note |
| Change the text to “Bring slides and projector” | A separate read returns the updated text |
| Delete the demo note | The final list excludes its ID |

With the backend running against a test database, run `node demo.mjs --live` to repeat the workflow over HTTP. It creates a real note and attempts to delete only that note, even if an intermediate check fails. If interrupted, look for a title starting with `Demo` followed by a timestamp.

## Application Screenshots

### Dashboard
![ThinkBoard dashboard with two notes and a New Note button](screenshots/dashboard.png)

### Create Note
![Create New Note form with empty title and content fields and a Create Note button](screenshots/create-note.png)

### Edit Note
![Edit Note form](screenshots/edit-note.png)

### Delete Note
![Success message after deleting Test2, with Test remaining on the board](screenshots/delete-note.png)

### MongoDB Atlas
![Atlas showing the remaining Test note and its creation and update timestamps](screenshots/mongodb-atlas.png)

### API Testing with Code0
The VS Code terminal shows `GET /api/notes` returning `200 OK` and a JSON array. The note ID matches the Atlas document shown above. The two captures show different versions of the note.

![Code0 debugging plan and API testing guidance alongside the curl response](screenshots/code0-usage.png)

## Setup

Use Node.js 22, npm, a MongoDB database (local or Atlas) and an Upstash Redis database with REST credentials.

```sh
git clone https://github.com/aaryyang/Notes-app.git
cd Notes-app
npm ci --prefix BACKEND
npm ci --prefix FRONTEND
```

Create `BACKEND/.env` locally. Replace the sample values and keep credentials out of Git.

```dotenv
MONGO_URI=mongodb://127.0.0.1:27017/thinkboard
UPSTASH_REDIS_REST_URL=https://your-database.upstash.io
UPSTASH_REDIS_REST_TOKEN=replace_with_your_rest_token
```

Start MongoDB if using the local URI. From the project root, run each command in a separate terminal.

```sh
npm run dev --prefix BACKEND
```

```sh
npm run dev --prefix FRONTEND
```

Open [ThinkBoard](http://localhost:5173). Express listens on port 5001 after MongoDB connects. Keep Vite on port 5173 because development CORS allows that exact origin.

### Try the browser workflow

1. Choose **New Note**. Try submitting a blank field to see the validation message.
2. Enter a title and content, then select **Create Note**. The newest note appears first.
3. Open the card, edit the content and select **Save Changes**. Refresh and reopen the card to check persistence.
4. Select the trash icon. Cancel once to keep the note, then confirm to remove it.

### Production build

From the root on macOS or Linux, build the client and serve it through Express.

```sh
npm run build --prefix FRONTEND
NODE_ENV=production npm start
```

Open [the production build](http://localhost:5001). Express serves `FRONTEND/dist` and returns its HTML entry point for browser routes such as `/create`.

## Architecture

| Layer | Responsibility |
| --- | --- |
| [React client](./FRONTEND/src) | React Router handles the board, creation form and note editor. Tailwind CSS and daisyUI style the interface. React Hot Toast reports outcomes. |
| [Axios client](./FRONTEND/src/lib/axios.js) | Uses the local Express API during development and same-origin `/api` in production. |
| [Express server](./BACKEND/src/server.js) | Parses JSON, applies the Upstash limiter and routes requests to [note controllers](./BACKEND/src/controllers/notesController.js). |
| [Mongoose model](./BACKEND/src/models/Note.js) | Defines required title and content strings and adds creation and update timestamps in MongoDB. |

## API

POST and PUT accept JSON such as `{"title":"Meeting","content":"Bring slides"}`. Use the returned `_id` in place of `:id`.

| Method | Path | Successful response |
| --- | --- | --- |
| GET | `/api/notes` | 200 with an array sorted by creation time, newest first |
| POST | `/api/notes` | 201 with the saved note |
| GET | `/api/notes/:id` | 200 with one note |
| PUT | `/api/notes/:id` | 200 with the updated note |
| DELETE | `/api/notes/:id` | 200 with a confirmation message |

## Development with Code0

The [Code0 VS Code extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0) assisted with debugging and testing. Each suggested change was checked against a separate source of evidence.

| Activity | Code0 assistance | Verification and outcome |
| --- | --- | --- |
| Production assets | Traced the Express static path after switching to ES modules. | Comparing the resolved path with the Vite output exposed an extra `BACKEND` directory. Both static serving and the browser fallback now use the same verified build directory. |
| Rate limiting | Separated quota exhaustion from Redis connection errors. | A simulated rejection returned 429. Reviewing the error branch confirmed that an outage permits requests. Live Redis enforcement remains unverified. |
| API testing | Investigated why local checks could not confirm the notes response. | The developer identified that `curl -I` sends HEAD. The demo uses GET, parses JSON in live mode and checks note IDs and edited content. |
| CRUD regression check | Built a repeatable workflow that can run without external services. | A separate read after editing and a list after deletion confirmed the expected controller results in memory. |

## Verification and limitations

Run `npm run lint --prefix FRONTEND`, `npm run build --prefix FRONTEND` and `node demo.mjs` from the root. All three passed locally. A separate schema check rejected missing title and content. The [screenshots](#application-screenshots) document manual browser testing, a stored MongoDB note and a successful API read. The full live demo and live HTTP 429 response remain unverified.

- The limiter shares one sliding window of 100 requests per 60 seconds across clients. It also runs before production static assets. A Redis outage temporarily removes that protection.
- Forms reject whitespace-only fields. Direct API updates lack equivalent validation. Invalid IDs and some validation failures can return 500.
- A missing note can trigger a second response after a 404. The editor can render without a loaded note, and the creation form assumes network errors include an HTTP response.

## Credits

Built with guidance from [freeCodeCamp](https://www.freecodecamp.org/).

## License

MIT
