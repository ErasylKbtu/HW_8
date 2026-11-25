# StudyFlow HW7 — PWA: что сделано и как проверить

## Что добавлено

| Требование | Где реализовано |
| --- | --- |
| Manifest + установка | `public/manifest.json`, ссылка в `index.html`, иконки `public/icons/` (192, 512, maskable) |
| Service Worker | `src/sw.js` (Workbox, режим injectManifest), настройка в `vite.config.js` |
| Precache оболочки | JS/CSS/HTML/иконки/`offline.html` попадают в precache автоматически при `npm run build` |
| Версионные кеши | `CACHE_VERSION` в `src/sw.js`; в `activate` удаляются старые `studyflow-*` кеши, Workbox чистит старые precache |
| Обновление | `src/pwa/UpdatePrompt.jsx`: тост «New version available» + кнопка **Update now** (SKIP_WAITING + перезагрузка) |
| Cache-first | Картинки, иконки, шрифты → кеш `studyflow-assets-v1`, максимум 60 записей / 30 дней |
| Network-first | Публичный API (`/posts`, `/posts/:id`) → кеш `studyflow-api-v1`, максимум 50 записей / 7 дней |
| «Вы смотрите кеш» | SW помечает ответы из кеша заголовком, страница показывает `CachedNotice` |
| Без кеширования авторизации | Firebase/Google-запросы и запросы с `Authorization` идут только в сеть (`NetworkOnly`) |
| Offline-страница | `public/offline.html` (из precache, работает без JS) и маршрут `#/offline` (`src/pages/Offline.jsx`) |
| Индикатор Online/Offline | `src/pwa/ConnectionBadge.jsx` + реальная проверка соединения (`src/pwa/connectivity.js`) |
| Retry Connection | Делает настоящий запрос без кеша, а не читает `navigator.onLine` |
| Мобильная версия | Бургер-меню (`NavBar.jsx`), стили в конце `src/styles/main.css` (320px, ландшафт, кнопки 44–48px) |

Новая страница **Library** (`#/library`, `#/library/:id`) берёт список и детали из публичного REST API
(`jsonplaceholder.typicode.com`). Это нужно, потому что задания и данные из HW5/HW6 лежат в `localStorage`,
а Service Worker может кешировать только настоящие HTTP-запросы. Другой публичный API можно подставить в
`src/services/publicApi.js` (`PUBLIC_API`) и в `API_ORIGIN` в `src/sw.js`.

## Как запустить локально

Service Worker **не работает в `npm run dev`**. Проверять нужно на сборке:

```bash
npm run build
npm run preview      # http://127.0.0.1:4173
```

## Чек-лист проверки (Chrome DevTools)

1. **Application → Manifest**: нет ошибок, видны иконки 192/512, есть кнопка Install (или значок в адресной строке).
2. **Application → Service Workers**: статус *activated and is running*.
3. **Application → Cache Storage**: `workbox-precache-…`, `studyflow-assets-v1`, `studyflow-api-v1` (после захода в Library).
4. Откройте Library и 2–3 заметки → **Network → Offline** → перезагрузите. Страницы открываются, сверху «Viewing saved data».
5. В Offline откройте заметку, которую не открывали: если её нет ни в списке, ни в кеше, вы попадёте на `#/offline`.
6. На странице Offline нажмите **Retry connection** при выключенной сети (остаётся на странице), затем включите сеть и нажмите снова — вернётесь назад.
7. **Обновление**: измените любой текст, снова `npm run build`, перезапустите preview, обновите вкладку: появится тост **Update now**.
   Нажмите его, страница перезагрузится уже с новой версией. Очищать данные вручную не нужно.
8. **Lighthouse → Progressive Web App / Installable**: должно быть зелёное.
9. **Мобильная версия**: DevTools → Toggle device toolbar → 320×568, потом 375×667 и поворот в landscape. Нет горизонтального скролла, меню открывается кнопкой ☰.

## Деплой

Workflow `.github/workflows/deploy.yml` менять не нужно: он уже делает `npm run build`, а Service Worker и manifest попадают в `dist/`.
После пуша в `main` откройте сайт, нажмите Ctrl+Shift+R один раз и проверьте пункты 1–3 уже на публичной ссылке.
