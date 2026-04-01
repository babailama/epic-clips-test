
## Description

Test task.

Приклади скрінів, що були отримані можна побачити в storage

## Resources

- Swagger docs -   http://localhost:3000/api

- Отримати перелік поточних стрімів для категорії **counter-strike-2**
```bash
  curl -X 'GET' \
  'http://localhost:3000/scraper/category/counter-strike-2' \
  -H 'accept: */*'
```
приклад  відповіді:

```json
[
  {
    "streamer": "🔴 CANLI: AURORA - 1 🆚 1 - ALLIANCE | Bo3 | DRACULAN 6",
    "url": "https://kick.com/rootthegamer"
  },
  {
    "streamer": "Turnamen csgo kecil kecilan , medser harap kondisikan",
    "url": "https://kick.com/rezaauditore"
  },
...
]
```

- Отримати посилання на відео потік (**rachelrcsgo** назва каналу)
```bash
curl -X 'GET' \
  'http://localhost:3000/scraper/channel/rachelrcsgo' \
  -H 'accept: */*'
```
приклад  відповіді:

```text
https://eun11.playlist.live-video.net/v1/playlist/CqwHV1t...1LXdlc3QtMjDlDg.m3u8
```          


- Спробувати знайти камеру гравця і якщо знайшли, то зробити скрін:  
```bash
curl -X 'POST' \
  'http://localhost:3000/queue-manager' \
  -H 'accept: */*' \
  -H 'Content-Type: application/json' \
  -d '{
  "streamUrl": "https://eun11.playlist.live-video.net/v1/playlist/Cq...DlDg.m3u88",
  "jobName": "testPlayerCamera"
}'
```
приклад відповіді:

```json
{
  "jobId": "29"
}
```          
## Project setup

```bash
$ npm install
```
Also, you need **ffmpeg**
## Compile and run the project

```bash
# development
$ npm run start

# watch mode
$ npm run start:dev

# production mode
$ npm run start:prod
```

