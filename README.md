# Exam #1: "Last Race"
## Student: s339390 Ghiabi Sina

## React Client Application Routes

`/`: home page, shows the game instructions. if you're not logged in you can only see this page
`/login`: login form
`/setup`: shows the network map with all lines. only for logged in users
`/play`: the actual game (planning, execution and result are all handled here as states). only for logged in users
`/ranking`: shows the leaderboard with best scores. only for logged in users

## API Server

POST `/api/login`
  body: `{ username, password }`
  returns `{ id, username }` or 401 if wrong credentials

POST `/api/logout`
  returns 204

GET `/api/me`
  returns `{ id, username }` if there's an active session, otherwise 401

GET `/api/network` (auth required)
  returns `{ lines, stations }` used in the setup page

GET `/api/network/segments` (auth required)
  returns all the segments as `{ stationA, stationB }` pairs, used in planning phase

GET `/api/network/events` (auth required)
  returns all events `{ id, description, effect }`

GET `/api/game/start` (auth required)
  returns `{ startStationId, destStationId }` randomly chosen with at least 3 segments distance

POST `/api/game/submit` (auth required)
  body: `{ route, startStationId, destStationId }`
  validates the route and runs it, returns `{ valid, finalScore, steps }` where each step has `{ from, to, event, effect, coinsAfter }`

GET `/api/game/ranking` (auth required)
  returns `{ username, best_score }` for each user, sorted by score

## Database Tables

`lines` - stores the metro lines (id, name, color)
`stations` - stores all stations (id, name)
`line_stations` - which stations belong to which line and in what order (line_id, station_id, position)
`events` - the random events that can happen during a segment (id, description, effect)
`users` - registered users, passwords are hashed with scrypt (id, username, password, salt)
`games` - each completed game with the score (id, user_id, start_station_id, dest_station_id, score, created_at)

## Main React Components

`App` (in `App.jsx`): sets up all the routes and checks if the user is already logged in on load. also provides the UserContext
`Navbar` (in `Navbar.jsx`): the top bar, shows login or logout button depending on auth state
`Login` (in `Login.jsx`): the login form
`Setup` (in `Setup.jsx`): just shows the network map image before the game starts
`Play` (in `Play.jsx`): the main game component, handles planning phase (route building + timer), execution phase (shows steps one by one) and result phase
`Ranking` (in `Ranking.jsx`): fetches and shows the leaderboard

## Screenshots
![Ranking page](./img/ranking.png)
![In-game screenshot](./img/game.png)

## Users Credentials
 melika.sadeghi | Melik@sadeghi001 
 shayanizadi1 | Sh@yanizadi001 
 sina_ghiabi | Sin@ghiabi001 

## Use of AI Tools
I used ChatGPT and GitHub Copilot during the project. mainly for the UI parts and also to understand some backend stuff like how sessions work with passport and how to structure the route validation. I checked and modified everything myself to make sure it actually matched what the spec asked for.

