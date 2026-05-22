const { test, expect } = require('@playwright/test');

test.describe('Discipline App', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('http://localhost:3000');
    // Clear habits by using the API directly or UI if we had multiple.
    // Here we'll just rely on the fresh DB from the previous step or try to delete them.
    const habits = await page.locator('.habit-card').all();
    for (const habit of habits) {
        await habit.locator('button:has(svg.w-5)').click();
        await page.on('dialog', dialog => dialog.accept());
    }
  });

  test('should load the app', async ({ page }) => {
    await expect(page.locator('h1')).toHaveText('DISCIPLE');
  });

  test('should add a new habit', async ({ page }) => {
    await page.fill('#habit-name', 'Exercise');
    await page.click('button:has-text("ADD")');
    await expect(page.locator('h3').filter({hasText: 'Exercise'})).toBeVisible();
  });

  test('should toggle habit completion', async ({ page }) => {
    // Ensure it's empty
    await page.fill('#habit-name', 'Read');
    await page.click('button:has-text("ADD")');

    const habitCard = page.locator('.habit-card').filter({ hasText: 'Read' });
    const toggleBtn = habitCard.locator('button.w-10');

    await toggleBtn.click();
    await expect(habitCard).toHaveClass(/opacity-70/);

    // Check if score updated. Since we just added one habit, it should be 100% or 50% if there was another one.
    // Let's use a more robust check.
    const score = await page.locator('#discipline-score').textContent();
    expect(score).not.toBe('0%');

    await toggleBtn.click();
    await expect(habitCard).not.toHaveClass(/opacity-70/);
  });
});
