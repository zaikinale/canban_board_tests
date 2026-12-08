const {test, expect} = require('@playwright/test')

test.describe('Отображение страницы', async t => {
    test('1. Страница отображает три колонки', async ({page}) => {

        await page.goto('/')
        await expect(page.getByRole('heading').first()).toBeVisible();
        await expect(page.getByRole('heading').first()).toHaveText(/Канбан-доска/);
        await expect(page.getByTestId('column-todo')).toBeVisible()
        await expect(page.getByTestId('column-in-progress')).toBeVisible()
        await expect(page.getByTestId('column-done')).toBeVisible()
    });

    test('2. Пустая доска: счётчики 0, пустые состояния видны', async ({page})=> {
        page.addInitScript(() => localStorage.clear())
        await page.goto('/')

        await expect(page.getByTestId('empty-todo')).toBeVisible();
        await expect(page.getByTestId('empty-in-progress')).toBeVisible();
        await expect(page.getByTestId('empty-done')).toBeVisible();

        await expect(page.getByTestId('count-todo')).toHaveText('0');
        await expect(page.getByTestId('count-in-progress')).toHaveText('0');
        await expect(page.getByTestId('count-done')).toHaveText('0');
        await expect(page.getByTestId('card')).toHaveCount(0);
    })

    test('3. Создание карточки с заголовком, описанием и приоритетом', async ({page}) => {
        page.addInitScript(() => localStorage.clear())
        await page.goto('/')

        await page.getByTestId('add-card-btn').click();
        const dialog = page.getByTestId('card-dialog');
        await expect(dialog).toBeVisible();

        await dialog.getByTestId('card-title-input').fill('Написать тесты');
        await dialog.getByTestId('card-description-input').fill('E2E');
        await dialog.getByTestId('card-priority-input').selectOption('high');
        await dialog.getByTestId('save-btn').click();

        await expect(dialog).not.toBeVisible();

        const todoCards = page.getByTestId('cards-todo').getByTestId('card');
        await expect(todoCards).toHaveCount(1);
        await expect(todoCards.first().getByTestId('card-title')).toHaveText('Написать тесты');
        await expect(todoCards.first().getByTestId('card-description')).toHaveText('E2E');
        await expect(todoCards.first().getByTestId('card-priority')).toHaveText('Высокий');

        await expect(page.getByTestId('count-todo')).toHaveText('1');
        await expect(page.getByTestId('count-in-progress')).toHaveText('0');
        await expect(page.getByTestId('count-done')).toHaveText('0');
    })

    test('4. Валидация: пустой заголовок не создаёт карточку', async ({page}) => {
        await page.addInitScript(() => localStorage.clear());
        await page.goto('/');

        await page.getByTestId('add-card-btn').click();
        const dialog = page.getByTestId('card-dialog');
        await expect(dialog).toBeVisible();

        await dialog.getByTestId('card-title-input').fill('   ');
        await dialog.getByTestId('card-description-input').fill('Описание');
        await dialog.getByTestId('save-btn').click();

        await expect(dialog.getByTestId('card-error')).toBeVisible();
        await expect(dialog.getByTestId('card-error')).toContainText('Заголовок обязателен');
        await expect(page.getByTestId('card')).toHaveCount(0);
        await expect(dialog).toBeVisible();
    })

    test('5. Отмена не создаёт карточку', async ({page}) => {
        await page.addInitScript(() => localStorage.clear());
        await page.goto('/');

        await page.getByTestId('add-card-btn').click();
        const dialog = page.getByTestId('card-dialog');
        await expect(dialog).toBeVisible();

        await dialog.getByTestId('card-title-input').fill('Черновик');
        await dialog.getByTestId('cancel-btn').click();

        await expect(dialog).not.toBeVisible();
        await expect(page.getByTestId('card')).toHaveCount(0);

        await page.getByTestId('add-card-btn').click();
        await expect(dialog).toBeVisible();
        await expect(dialog.getByTestId('card-title-input')).toHaveValue('');
    })

    test('6. Редактирование карточки', async ({page}) => {
        await page.addInitScript(() => localStorage.clear());
        await page.goto('/');

        await page.getByTestId('add-card-btn').click();
        const dialog = page.getByTestId('card-dialog');
        await dialog.getByTestId('card-title-input').fill('Старый заголовок');
        await dialog.getByTestId('card-priority-input').selectOption('low');
        await dialog.getByTestId('save-btn').click();
        await expect(dialog).not.toBeVisible();

        const card = page.getByTestId('cards-todo').getByTestId('card').first();
        await card.getByTestId('edit-card').click();

        await expect(dialog).toBeVisible();
        await expect(dialog.getByTestId('card-title-input')).toHaveValue('Старый заголовок');

        await dialog.getByTestId('card-title-input').fill('Новый заголовок');
        await dialog.getByTestId('card-priority-input').selectOption('high');
        await dialog.getByTestId('save-btn').click();

        await expect(dialog).not.toBeVisible();
        await expect(card.getByTestId('card-title')).toHaveText('Новый заголовок');
        await expect(card.getByTestId('card-priority')).toHaveText('Высокий');
        await expect(page.getByTestId('card')).toHaveCount(1);
    })

    test('7. Удаление карточки', async ({ page }) => {
        await page.addInitScript(() => localStorage.clear());
        await page.goto('/');

        const dialog = page.getByTestId('card-dialog');

        await page.getByTestId('add-card-btn').click();
        await dialog.getByTestId('card-title-input').fill('Первая');
        await dialog.getByTestId('save-btn').click();
        await expect(dialog).not.toBeVisible();

        await page.getByTestId('add-card-btn').click();
        await dialog.getByTestId('card-title-input').fill('Вторая');
        await dialog.getByTestId('save-btn').click();
        await expect(dialog).not.toBeVisible();

        await page
            .getByTestId('cards-todo')
            .getByTestId('card')
            .filter({ hasText: 'Первая' })
            .getByTestId('delete-card')
            .click();

        const todoCards = page.getByTestId('cards-todo').getByTestId('card');
        await expect(todoCards).toHaveCount(1);
        await expect(todoCards.first().getByTestId('card-title')).toHaveText('Вторая');
        await expect(page.getByTestId('count-todo')).toHaveText('1');
    });


    test('8. Кнопка "Очистить всё"', async ({page}) => {
        await page.addInitScript(() => localStorage.clear());
        await page.goto('/');

        const dialog = page.getByTestId('card-dialog');

        await page.getByTestId('add-card-btn').click();
        await dialog.getByTestId('card-title-input').fill('Карточка 1');
        await dialog.getByTestId('save-btn').click();
        await expect(dialog).not.toBeVisible();

        await page.getByTestId('add-card-btn').click();
        await dialog.getByTestId('card-title-input').fill('Карточка 2');
        await dialog.getByTestId('save-btn').click();
        await expect(dialog).not.toBeVisible();

        await page
            .getByTestId('cards-todo')
            .getByTestId('card')
            .filter({ hasText: 'Карточка 1' })
            .getByTestId('move-next')
            .click();

        await page.getByTestId('clear-all').click();

        await expect(page.getByTestId('card')).toHaveCount(0);
        await expect(page.getByTestId('count-todo')).toHaveText('0');
        await expect(page.getByTestId('count-in-progress')).toHaveText('0');
        await expect(page.getByTestId('count-done')).toHaveText('0');
        await expect(page.getByTestId('empty-todo')).toBeVisible();
        await expect(page.getByTestId('empty-in-progress')).toBeVisible();
        await expect(page.getByTestId('empty-done')).toBeVisible();
    })

    test('9. Кнопка "→" двигает карточку вперёд', async ({ page }) => {
        await page.addInitScript(() => localStorage.clear());
        await page.goto('/');

        const dialog = page.getByTestId('card-dialog');
        await page.getByTestId('add-card-btn').click();
        await dialog.getByTestId('card-title-input').fill('Задача');
        await dialog.getByTestId('save-btn').click();
        await expect(dialog).not.toBeVisible();

        await page
            .getByTestId('cards-todo')
            .getByTestId('card')
            .filter({ hasText: 'Задача' })
            .getByTestId('move-next')
            .click();

        await expect(page.getByTestId('cards-todo').getByTestId('card')).toHaveCount(0);
        const inProgressCards = page.getByTestId('cards-in-progress').getByTestId('card');
        await expect(inProgressCards).toHaveCount(1);
        await expect(inProgressCards.first().getByTestId('card-title')).toHaveText('Задача');

        await expect(page.getByTestId('count-todo')).toHaveText('0');
        await expect(page.getByTestId('count-in-progress')).toHaveText('1');
        await expect(page.getByTestId('count-done')).toHaveText('0');
    });

    test('10. Кнопка "←" двигает карточку назад', async ({ page }) => {
        await page.addInitScript(() => localStorage.clear());
        await page.goto('/');

        const dialog = page.getByTestId('card-dialog');
        await page.getByTestId('add-card-btn').click();
        await dialog.getByTestId('card-title-input').fill('Задача');
        await dialog.getByTestId('save-btn').click();
        await expect(dialog).not.toBeVisible();

        await page
            .getByTestId('cards-todo')
            .getByTestId('card')
            .filter({ hasText: 'Задача' })
            .getByTestId('move-next')
            .click();

        await page
            .getByTestId('cards-in-progress')
            .getByTestId('card')
            .filter({ hasText: 'Задача' })
            .getByTestId('move-next')
            .click();

        await page
            .getByTestId('cards-done')
            .getByTestId('card')
            .filter({ hasText: 'Задача' })
            .getByTestId('move-prev')
            .click();

        const inProgressCards = page.getByTestId('cards-in-progress').getByTestId('card');
        await expect(inProgressCards).toHaveCount(1);
        await expect(inProgressCards.first().getByTestId('card-title')).toHaveText('Задача');
        await expect(page.getByTestId('count-in-progress')).toHaveText('1');
        await expect(page.getByTestId('count-done')).toHaveText('0');
    });

    test('11. На границах колонок кнопки перемещения скрыты', async ({ page }) => {
        await page.addInitScript(() => localStorage.clear());
        await page.goto('/');

        const dialog = page.getByTestId('card-dialog');
        await page.getByTestId('add-card-btn').click();
        await dialog.getByTestId('card-title-input').fill('Задача');
        await dialog.getByTestId('save-btn').click();
        await expect(dialog).not.toBeVisible();

        let card = page.getByTestId('cards-todo').getByTestId('card').filter({ hasText: 'Задача' });
        await expect(card.getByTestId('move-prev')).toHaveCount(0);
        await expect(card.getByTestId('move-next')).toBeVisible();

        await card.getByTestId('move-next').click();

        card = page.getByTestId('cards-in-progress').getByTestId('card').filter({ hasText: 'Задача' });
        await expect(card.getByTestId('move-prev')).toBeVisible();
        await expect(card.getByTestId('move-next')).toBeVisible();

        await card.getByTestId('move-next').click();

        card = page.getByTestId('cards-done').getByTestId('card').filter({ hasText: 'Задача' });
        await expect(card.getByTestId('move-next')).toHaveCount(0);
        await expect(card.getByTestId('move-prev')).toBeVisible();
    });

    test('12. Поиск по заголовку и описанию', async ({ page }) => {
        await page.addInitScript(() => localStorage.clear());
        await page.goto('/');

        const dialog = page.getByTestId('card-dialog');

        await page.getByTestId('add-card-btn').click();
        await dialog.getByTestId('card-title-input').fill('Купить хлеб');
        await dialog.getByTestId('card-description-input').fill('Продукты');
        await dialog.getByTestId('save-btn').click();
        await expect(dialog).not.toBeVisible();

        await page.getByTestId('add-card-btn').click();
        await dialog.getByTestId('card-title-input').fill('Написать отчёт');
        await dialog.getByTestId('card-description-input').fill('Для работы');
        await dialog.getByTestId('save-btn').click();
        await expect(dialog).not.toBeVisible();

        await page.getByTestId('add-card-btn').click();
        await dialog.getByTestId('card-title-input').fill('Позвонить маме');
        await dialog.getByTestId('save-btn').click();
        await expect(dialog).not.toBeVisible();

        const search = page.locator('[data-testid="search"], #search').first();

        await search.fill('хлеб');
        await expect(page.getByTestId('card')).toHaveCount(1);
        await expect(page.getByTestId('card').first().getByTestId('card-title')).toHaveText('Купить хлеб');

        await search.fill('');
        await search.fill('работы');
        await expect(page.getByTestId('card')).toHaveCount(1);
        await expect(page.getByTestId('card').first().getByTestId('card-title')).toHaveText('Написать отчёт');

        await search.fill('');
        await expect(page.getByTestId('card')).toHaveCount(3);
    });

    test('13. Фильтр по приоритету', async ({ page }) => {
        await page.addInitScript(() => localStorage.clear());
        await page.goto('/');

        const dialog = page.getByTestId('card-dialog');

        await page.getByTestId('add-card-btn').click();
        await dialog.getByTestId('card-title-input').fill('Высокая');
        await dialog.getByTestId('card-priority-input').selectOption('high');
        await dialog.getByTestId('save-btn').click();
        await expect(dialog).not.toBeVisible();

        await page.getByTestId('add-card-btn').click();
        await dialog.getByTestId('card-title-input').fill('Средняя');
        await dialog.getByTestId('card-priority-input').selectOption('medium');
        await dialog.getByTestId('save-btn').click();
        await expect(dialog).not.toBeVisible();

        await page.getByTestId('add-card-btn').click();
        await dialog.getByTestId('card-title-input').fill('Низкая');
        await dialog.getByTestId('card-priority-input').selectOption('low');
        await dialog.getByTestId('save-btn').click();
        await expect(dialog).not.toBeVisible();

        const filterPriority = page.locator('[data-testid="filter-priority"], #filter-priority').first();

        await filterPriority.selectOption('high');
        const todoCards = page.getByTestId('cards-todo').getByTestId('card');
        await expect(todoCards).toHaveCount(1);
        await expect(todoCards.first().getByTestId('card-priority')).toHaveText('Высокий');

        await filterPriority.selectOption('');
        await expect(page.getByTestId('card')).toHaveCount(3);
    }); 
})
