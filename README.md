# Your guide in hell — Enter the Gungeon Wiki

Неофициальная учебная энциклопедия по оригинальной **Enter the Gungeon для ПК**. Проект создан на React + Vite.

## Возможности
- Главная страница и каталоги: боссы, предметы, персонажи, торговцы, расходники и оружие.
- Отдельные страницы игровых объектов с описанием и связанными данными.
- Глобальный поиск по названиям и кратким описаниям.
- Фильтры каталога по типу/редкости (в зависимости от раздела).
- Переключатель «Вся игра / Только базовая игра».
- Избранное с сохранением в `localStorage`.
- Адаптивная вёрстка и hash-маршрутизация, подходящая для GitHub Pages.

## Запуск локально
Требуется Node.js 18 или новее.

```bash
npm install
npm run dev
```

Откройте адрес, который покажет Vite (обычно `http://localhost:5173`).

## Сборка
```bash
npm run build
npm run preview
```

Готовая версия появится в папке `dist`.

## Публикация на GitHub Pages
1. Создайте GitHub-репозиторий и загрузите содержимое проекта.
2. Если сайт будет опубликован в подпапке `https://USERNAME.github.io/REPOSITORY/`, измените `base` в `vite.config.js` на `"/REPOSITORY/"`.
3. В настройках репозитория откройте **Settings → Pages** и выберите **GitHub Actions**.
4. Добавьте workflow ниже в `.github/workflows/deploy.yml`.

```yaml
name: Deploy to GitHub Pages
on:
  push:
    branches: [main]
  workflow_dispatch:
permissions:
  contents: read
  pages: write
  id-token: write
concurrency:
  group: pages
  cancel-in-progress: true
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm
      - run: npm ci
      - run: npm run build
      - uses: actions/upload-pages-artifact@v3
        with:
          path: dist
  deploy:
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    runs-on: ubuntu-latest
    needs: build
    steps:
      - id: deployment
        uses: actions/deploy-pages@v4
```

## Структура
- `src/data/gameData.js` — структурированные записи каталога.
- `src/components/` — общие элементы интерфейса.
- `src/App.jsx` — маршрутизация, поиск, фильтры и состояние.
- `src/styles.css` — оформление.

## О контенте и правах
Сайт является неофициальным фанатским/учебным справочником и не связан с Dodge Roll или Devolver Digital. Названия и игровые материалы принадлежат правообладателям. В демонстрационный каталог включены примеры записей; это не полный список игры. Неуказанные или требующие дополнительной проверки характеристики намеренно не выдумываются.
