# StudyFlow HW8 — Redux Toolkit: что сделано и как проверить

## Что изменилось

| Было (HW7) | Стало (HW8) |
| --- | --- |
| `useApi` + `revision` в `RootLayout` | Thunks + слайсы, хуки `useAssignments`, `useLibrary` |
| Фильтры/сортировка/пагинация считались в сервисе при каждом запросе | Один список в store, страница считается мемоизированными селекторами |
| Dashboard и Assignments грузили данные отдельно | Оба берут один и тот же `summaries` из store |
| Уведомления и `busy` в локальном state `RootLayout` | Слайс `notifications` и статус мутации в слайсе `assignments` |
| Поиск без debounce | Debounce 350 мс (`useDebouncedParam`), значение в URL |

Остались без изменений: авторизация (`AuthContext`), защищённые маршруты, PWA и service worker, offline-страница, мобильная вёрстка.

## Что где лежит

- `src/store/store.js` — `configureStore`; `Provider` подключён в `src/main.jsx`.
- `src/store/slices/` — `assignmentsSlice`, `librarySlice`, `notificationsSlice` (три слайса, `extraReducers` для `pending/fulfilled/rejected`).
- `src/store/thunks/` — 7 `createAsyncThunk`: список, детали, create/update/remove, список и детали Library.
- `src/store/selectors/` — простые селекторы и 4 мемоизированных `createSelector`.
- `src/hooks/` — хуки, через которые компоненты работают со store.
- `src/services/` — API-слой без Redux.
- `tests/redux.test.js` — 15 тестов Redux.

## Как защитить (что говорить)

- **Зачем `condition` в thunk:** не отправлять второй запрос, пока первый идёт, и не грузить свежие данные (до 60 с) повторно.
- **Устаревшие ответы:** в `fulfilled/rejected` ответ применяется, только если `meta.requestId` совпадает с последним запросом.
- **После мутации:** кеш списка и деталей обновляется из ответа сервера и помечается `stale`, список перезагружается при следующем показе.
- **Почему авторизация не в Redux:** задание разрешает оставить её в `AuthContext`, она управляется Firebase.
- **Почему фильтры не в Redux:** их источник правды — URL, иначе было бы дублирование состояния.

## Проверка перед сдачей

```powershell
npm install
npm run lint
npm test          # должно быть 47 тестов, все зелёные
npm run build
npm run preview   # http://127.0.0.1:4173
```

В браузере (F12 → Network, Redux DevTools по желанию):

1. Assignments: фильтры, сортировка, страницы работают, URL меняется. Поиск обновляет URL через ~0,3 с после паузы.
2. Смена фильтра или страницы **не** создаёт новых запросов (в сервисе это чтение `localStorage`, поэтому видно только по быстрой реакции).
3. Откройте задание, нажмите «Mark as completed»: статус меняется сразу, появляется уведомление. Вернитесь в список: данные актуальны.
4. «New assignment», затем «Remove» — оба работают, после удаления вы на списке.
5. API playground: «Fail next save», затем сохраните: ошибка, данные не изменились, повтор работает.
6. Dashboard: цифры и фильтр по курсу.
7. Library и Offline: как в HW7 (service worker, «Viewing saved data», `#/offline`).
8. Вход/выход через Firebase, Profile.

## Деплой

Новую папку HW8 лучше сделать копией HW7, чтобы `.env.local` и `.github` остались. Затем в ней:

```powershell
git init -b main
git add .
git commit -m "HW8: refactor to Redux Toolkit"
git remote add origin https://github.com/ErasylKbtu/HW_8.git
git push -u origin main
npm run deploy
```

В репозитории: Settings → Pages → Source: Deploy from a branch → `gh-pages` / root. Удалите `.github/workflows/deploy.yml`, если он есть: деплой идёт через `npm run deploy`.
