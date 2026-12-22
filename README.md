# Мой Поток

Дневник для Android и браузера. Интерфейс на React и TypeScript, сборка через Rsbuild и Capacitor 8. Для входа нужна учётная запись Сетевого города.

[История изменений](CHANGELOG.md) · [Обновления и выпуск Android](RELEASE.md) · [Интеграция с дневником](DIARY.md)

## Где искать код

| Задача                                     | С чего начать                                                                                                                                                         |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Найти маршрут и экран                      | [Маршруты](src/main.tsx), [экраны](src/pages)                                                                                                                         |
| Проверить расчёт среднего и историю оценок | [Оценки](src/diary/domain/grades/performance.util.ts), [сравнение отчётов](src/diary/domain/shared/changes.util.ts)                                                   |
| Разобраться в синхронизации                | [Состояние](src/diary/state/diary.store.ts), [запросы](src/diary/state/index.ts), [применение ответа](src/diary/state/report-updates.util.ts)                         |
| Изменить расписание                        | [Преобразование занятий](src/diary/domain/schedule/lessons.util.ts), [календарь](src/modules/components/schedules)                                                    |
| Изменить общие элементы                    | [компоненты](src/modules/ui), [нижние панели](src/modules/libs/bottom-sheet)                                                                                          |
| Проверить веб-вход и ленту колледжа        | [Прокси дневника](server/diary.service.ts), [сессии](server/diary-session.service.ts), [новости](server/vk.service.ts), [статические файлы](server/static.service.ts) |
| Найти код Android                          | [Манифест](android/app/src/main/AndroidManifest.xml), [фоновые задачи, плагины и виджеты](android/app/src/main/java/com/example/collegestarter)                       |
| Подготовить версию                         | [Сборка](scripts/build-apk.mjs), [подпись](scripts/sign-apk.mjs), [инструкция по выпуску](RELEASE.md)                                                                 |

## Запуск в браузере

Установи Node.js 22 LTS (не ниже 22.12). Открой терминал в корне проекта. При первом запуске создай локальный файл настроек.

```powershell
if (!(Test-Path .env)) { Copy-Item .env.example .env }
```

Укажи значения в `.env` без кавычек, по одной переменной на строку.

- `PUBLIC_DIARY_ORIGIN` — доверенный HTTPS-адрес дневника без пути и параметров. Без него вход отключён.
- `PUBLIC_COLLEGE_TIMEZONE` — часовой пояс организации в формате IANA. По умолчанию используется UTC.
- `PUBLIC_VK_GROUP_URL` и `PUBLIC_VK_OWNER_ID` — адрес сообщества ВК и отрицательный ID его стены. Если оставить оба поля пустыми, встроенная лента отключится.

Переменные окружения имеют приоритет. Значения `PUBLIC_*` попадают в клиентскую сборку. Не записывай туда пароли, токены или ключи подписи. После правок перезапусти сервер. При смене адреса дневника или часового пояса пересобери APK.

Для запуска выполни команды ниже.

```powershell
npm ci
npm run dev
```

Открой адрес из терминала. Меняй компоненты в `src/pages` для экранов, `src/styles.css` для стилей. `npm run build` проверяет типы и собирает веб-версию в `dist/`.

## Проверка изменений

Для тестов и команд `bun run` понадобится Bun. Проверки ниже не создают APK.

| Команда                | Что проверяет                                                                   |
| ---------------------- | ------------------------------------------------------------------------------- |
| `bun test`             | Дневник, расписание, демо обновления и сценарии сборки в изолированном каталоге |
| `bun run test:diary`   | Расчёты, пропуски и обработку расписания                                        |
| `bun run typecheck`    | Типы и неиспользуемые переменные в клиенте и на сервере                         |
| `bun run build`        | TypeScript и сборку сайта в `dist/`                                             |
| `bun run format:check` | Соответствие исходников и документации настройкам Prettier                      |
| `bun run format`       | Применяет форматирование к тем же файлам                                        |

Команда `npm ci` устанавливает Prettier 3.10.3 из `package-lock.json`. Для Java используй clang-format с [настройками Android](android/.clang-format). Файлы в `dist/` и `android/app/src/main/assets/public/` создаются при сборке.

## Android на Windows

1. Установи Android Studio 2025.2.1 или новее. В **SDK Manager** установи **Android 16 (API 36)**, **Android SDK Platform-Tools** и **Android SDK Build-Tools**.
2. Выполни `npm run android:open`. Команда соберёт React, синхронизирует проект и откроет Android Studio. Дождись Gradle Sync.
3. Нажми **Run** с запущенным эмулятором или подключённым телефоном. Для APK из Android Studio: **Build → Build Bundle(s) / APK(s) → Build APK(s)** (название зависит от версии).
4. Для сборки прямо из терминала выставь `JAVA_HOME` на JBR/JDK 21 (проверь версию встроенного JBR), если Java 21 ещё не настроена. SDK должен определяться через `android/local.properties`, который создаёт Android Studio, или через `ANDROID_HOME`. Затем запусти:

```powershell
bun run build:apk --version minor
```

### Release APK с новой версией

Запускай из корня проекта. Команда обновляет версию приложения и Android, увеличивает `versionCode` на 1, проверяет TypeScript, собирает веб-часть, выполняет `cap sync android` и `:app:assembleRelease`.

| Команда                                                   | Пример с 1.2.3                      |
| --------------------------------------------------------- | ----------------------------------- |
| `bun run build:apk` или `--version patch`                 | 1.2.4                               |
| `bun run build:apk --version minor`                       | 1.3.0                               |
| `bun run build:apk --version major` или `--version merge` | 2.0.0                               |
| `bun run build:apk --version minor --dry-run`             | Показывает план без записи и сборки |

Результат — `release-output/Potok-1.3.0.apk`. Скрипт проверяет подпись перед копированием. Без настроенного ключа сборка релиза остановится. [Настройка ключа и резервная копия](RELEASE.md#подпись-android).

### Подпись APK

- `bun run sign:apk --test` подписывает готовый `-unsigned.apk` текущей версии из `release-output` локальным ключом `~/.android/debug.keystore`. Версия и исходник сохраняются. Устанавливай копию `-test.apk`.
- `bun run build:apk --version patch --test` повышает версию, собирает release и подписывает его тем же тестовым ключом.
- `bun run sign:apk` подписывает готовый APK постоянным ключом из локального хранилища или переменных окружения. Для `POTOK_KEYSTORE` укажи абсолютный путь. Храни ключ и пароли вне репозитория и сделай резервную копию.

Для обновления поверх установленного приложения нужен тот же сертификат. Тестовые APK не публикуй. Скрипт проверяет подпись через Android SDK Build-Tools перед сохранением копии. Добавь `--dry-run`, чтобы проверить пути без подписи.

При ошибке сборки скрипт восстанавливает прежние версии. Для повторной сборки без повышения версии используй `npm run android:apk`. Результат будет в `android/app/build/outputs/apk/release/`.

Если PowerShell блокирует `npm.ps1`, открой CMD или используй `npm.cmd` вместо `npm`.

Перед публикацией замени временный идентификатор `com.example.collegestarter` в конфиге Capacitor и нативном Android-проекте. [Требования Capacitor 8](https://capacitorjs.com/docs/v8/getting-started/environment-setup).

## Объявления колледжа

При установке зависимостей без скриптов выполните `npm ci --prefix server`. Команды `bun run dev` и `bun run start` обслуживают `GET /api/vk/posts`. Отдельный сервер Elysia запускается через `bun run api:vk` на порту `PORT` (по умолчанию 3001).

Сервер читает публичную страницу группы, хранит пять последних записей в памяти пять минут и помечает устаревшие данные полем `stale`. При изменении разметки ВК проверьте `parseWall` запросом к запущенному серверу.

Для отдельного сервера задайте перед сборкой `PUBLIC_VK_API_URL=https://example.org/api/vk/posts`. Без этой переменной браузер обращается к своему серверу, а Android использует CapacitorHttp для чтения страницы группы.
