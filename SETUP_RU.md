# StudyFlow HW_6 — подключение Firebase и сдача

Код продолжает твой StudyFlow HW_5. Перед сдачей нужно один раз создать Firebase-проект в своём Google-аккаунте и перенести его настройки. На обычном сайте после этого будут работать реальная регистрация, вход по email/паролю, Google и сохранение сессии.

## 1. Открой новую папку

Распакуй `studyflow-hw6` на рабочий стол, отдельно от общей папки `React.project`. Например:

```text
C:\Users\USER\Desktop\studyflow-hw6
```

Открой эту папку в VS Code. В PowerShell:

```powershell
cd C:\Users\USER\Desktop\studyflow-hw6
npm ci
```

В архиве нет папки .git. Создавай новый репозиторий HW_6 именно в новой папке.

## 2. Создай Firebase-проект

1. Открой https://console.firebase.google.com и войди в свой Google-аккаунт.
2. Нажми Create a project / Add project, задай имя, например StudyFlow HW6.
3. Если предлагается Google Analytics, для этого задания можно продолжить без него.
4. Дождись создания проекта.
5. На странице проекта нажми значок Web `</>` / Add app и зарегистрируй приложение StudyFlow Web.
6. Найди объект `firebaseConfig`. Позже он доступен в шестерёнке Project settings → General → Your apps → SDK setup and configuration → Config.

Нужны значения apiKey, authDomain, projectId, storageBucket, messagingSenderId и appId. Администраторский service-account JSON для этой работы не нужен.

## 3. Включи два способа входа

1. Открой Build → Authentication → Get started.
2. В Sign-in method / Sign-in providers включи Email/Password и сохрани.
3. Включи Google, выбери доступный support email и сохрани.
4. В Authentication → Settings → Authorized domains добавь `localhost` и `127.0.0.1`.
5. Для GitHub Pages добавь `erasylkbtu.github.io`. Вводи только hostname, без `https://` и без `/HW_6/`.

Google входит через всплывающее окно. Разреши popup для сайта, если браузер его блокирует.

## 4. Заполни .env.local

В папке проекта:

```powershell
Copy-Item .env.example .env.local
```

Открой `.env.local` и замени значения, начинающиеся с `your-`, данными своего firebaseConfig:

| В config Firebase | В .env.local |
| --- | --- |
| apiKey | VITE_FIREBASE_API_KEY |
| authDomain | VITE_FIREBASE_AUTH_DOMAIN |
| projectId | VITE_FIREBASE_PROJECT_ID |
| storageBucket | VITE_FIREBASE_STORAGE_BUCKET |
| messagingSenderId | VITE_FIREBASE_MESSAGING_SENDER_ID |
| appId | VITE_FIREBASE_APP_ID |

Копируй именно значения своего проекта. storageBucket может иметь другой суффикс, чем образец — оставь тот, который показывает Firebase.

Не заменяй .env.example своими значениями: этот файл остаётся примером для проверяющего. `.env.local` исключён через .gitignore.

## 5. Запусти и проверь

```powershell
npm run check:config
npm run dev
```

Открой Local URL из терминала. После изменения `.env.local` останови Vite через Ctrl+C и запусти снова.

Проверка перед сдачей:

1. Без входа открой `/#/profile`: должно перенаправить на Login.
2. Открой Sign up, заполни email, пароль минимум 6 символов и подтверждение.
3. При несовпадающих паролях должна появиться ошибка.
4. После успешной регистрации откроется Profile с email и Firebase UID.
5. Обнови страницу: профиль должен остаться доступным.
6. Нажми Log out, затем войди через email/пароль.
7. Снова выйди и проверь Continue with Google.
8. Проверь Assignments, фильтры, Next/Previous, детали, создание, изменение, завершение и удаление.
9. Проверь Dashboard и его фильтр курса.

Для кэша вернись к недавно открытой задаче: данные появятся из памяти. Reload сбрасывает кэш и запускает запрос. После сохранения задачи кэш списка/деталей/Dashboard сбрасывается. Стратегия полностью описана в README.

## 6. Загрузи в отдельный HW_6

Создай пустой репозиторий `HW_6` в GitHub без автоматического README. В новой папке на рабочем столе:

```powershell
git init
git branch -M main
git remote add origin https://github.com/ErasylKbtu/HW_6.git
git rev-parse --show-toplevel
git remote -v
```

Проверь корень: он должен заканчиваться на `studyflow-hw6`. Адрес origin должен быть `ErasylKbtu/HW_6.git`. Затем:

```powershell
git add .
git status --short
git commit -m "Complete Homework 6 - Firebase Auth and Caching"
git push -u origin main
```

В список коммита должны войти README.md, .env.example, исходники и package-lock.json. `.env.local`, node_modules и dist должны быть исключены.

## 7. Деплой через терминал

```powershell
npm run deploy -- -r https://github.com/ErasylKbtu/HW_6.git
```

Эта команда сначала проверяет Firebase-настройки, затем собирает dist и публикует сборку в gh-pages. Дождись Published. На GitHub открой HW_6 → Settings → Pages → Source → Deploy from a branch → gh-pages → /(root) → Save.

Открой ссылку, которую покажет Pages. Проверь регистрацию, вход по email/паролю, Google и сохранение сессии на опубликованном сайте. В Authorized domains Firebase должен быть `erasylkbtu.github.io`.

Файл `.env.local` читается во время локальной сборки. Если поменял настройки после деплоя, заново выполни npm run deploy.

## 8. Если выбираешь GitHub Actions

Вместо ручного деплоя можно использовать включённый workflow. В Settings → Secrets and variables → Actions → New repository secret добавь шесть имён VITE_FIREBASE_* из .env.example со своими значениями.

В Settings → Pages выбери Source → GitHub Actions. Во вкладке Actions запусти Deploy StudyFlow to GitHub Pages. Без этих шести значений workflow остановится на check:config с понятным сообщением.

## 9. Что прикрепить

- Ссылку GitHub на HW_6 с обновлённым README и .env.example.
- Ссылку на рабочий сайт.
- Нажать Turn In до дедлайна.

В README уже написано, какие ресурсы кэшируются, сколько живёт кэш и после каких операций он сбрасывается. По присланным условиям потеря за неработающий/отсутствующий деплой или функциональность — 0.5 балла; за отсутствие README или нужного описания — 0.5 балла.

## Частые ошибки

| Сообщение | Что проверить |
| --- | --- |
| Sign-in is being set up | Все шесть значений в .env.local, сохранение файла и перезапуск Vite |
| Sign-in settings need attention | Config скопирован из того же Firebase Web App |
| Sign-in method is not enabled | Email/Password и Google включены в Authentication |
| Sign-in is unavailable on this website address | Hostname добавлен в Authorized domains |
| Allow the sign-in popup | Popup разрешён для сайта |
| Пароли не совпадают | Password и Confirm password одинаковые |
| vite не найден | Выполни npm ci в папке с package.json |

Код и автоматические проверки готовы. Подключение реального проекта и проверка двух способов входа с твоими аккаунтами выполняются после настройки Firebase.
