# Путь к кванту — HiTech & Classic

Интерактивная карта развития MCSkill HiTech 1.7.10 и HiTech Classic 1.7.10. Оригинальные файлы опубликованной версии сохранены без изменений в `dist/`. Исходный коммит: `6a1948a3c9667922e99ab2ef8f697ad44448f020`.

## Публикация на GitHub Pages

1. Создай публичный репозиторий на GitHub, например `mcskill-roadmap`.
2. Распакуй архив. Загрузи **содержимое** папки `mcskill-roadmap` в корень репозитория (включая скрытую папку `.github`).
3. В Settings → Pages → Build and deployment выбери Source: **GitHub Actions**.
4. Во вкладке Actions запусти workflow **Deploy to GitHub Pages** → Run workflow (ветка main).
5. После успешного запуска открой ссылку из Settings → Pages.

При следующих push в main сайт обновляется автоматически.

Через терминал (из распакованной папки):

```bash
git init -b main
git add .
git commit -m "Initial release"
git remote add origin https://github.com/YOUR_USERNAME/mcskill-roadmap.git
git push -u origin main
```

## Локальный запуск

```bash
python -m http.server 8000 --directory dist
```

Открой http://localhost:8000. Node.js, npm, сборка и серверная часть не нужны.

## Структура

- dist/index.html — интерфейс.
- dist/style.css — оформление.
- dist/data.js — базовый контент.
- dist/editions.js — различия сборок.
- dist/app.js — интерактивность, расчёты и хранение прогресса.
- .github/workflows/pages.yml — автоматическая публикация.

Прогресс каждой сборки хранится в localStorage отдельно, на текущем устройстве и домене. Для переноса с прежнего сайта экспортируй JSON в настройках старого сайта и импортируй его на GitHub Pages для каждой сборки отдельно.
