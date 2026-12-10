import { expect, test } from '@playwright/test';

test('finishing a lesson unlocks the next one and persists after reload', async ({ page }) => {
  await page.goto('/');
  const input = page.getByRole('textbox', { name: '打字练习输入框' });
  const prompt = await page.locator('[data-prompt]').getAttribute('data-prompt');
  await expect(input).toHaveAccessibleDescription(new RegExp(prompt!));
  await input.pressSequentially(prompt!);
  await expect(page.getByText('课程通过')).toBeVisible();
  await page.getByRole('button', { name: '下一课' }).click();
  await expect(page.getByRole('heading', { name: '基准行' })).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: /基准行/ }).click();
  await expect(page.getByRole('heading', { name: '基准行' })).toBeVisible();
  await page.getByRole('button', { name: '练习记录' }).click();
  await expect(page.getByRole('table').getByText('找到 F 和 J')).toBeVisible();
});

test('the speed test starts with input and finishes after 60 seconds', async ({ page }) => {
  await page.clock.install();
  await page.goto('/');
  await page.getByRole('button', { name: '速度测试' }).click();
  await expect(page.getByText('60 秒', { exact: true })).toBeVisible();
  const prompt = await page.locator('[data-prompt]').getAttribute('data-prompt');
  await page.getByRole('textbox', { name: '打字练习输入框' }).pressSequentially(prompt!.slice(0, 6));
  await page.clock.runFor(60_100);
  await expect(page.getByText('测速完成')).toBeVisible();
  await expect(page.getByText('100%', { exact: true }).first()).toBeVisible();
});

test('a last-character typo can be corrected before finishing', async ({ page }) => {
  await page.goto('/');
  const input = page.getByRole('textbox', { name: '打字练习输入框' });
  const prompt = (await page.locator('[data-prompt]').getAttribute('data-prompt'))!;
  await input.pressSequentially(prompt.slice(0, -1) + 'z');
  await expect(page.getByText('请退格修正错字后完成课程')).toBeVisible();
  await input.press('Backspace');
  await input.pressSequentially(prompt.slice(-1));
  await expect(page.getByText('课程通过')).toBeVisible();
  await page.getByRole('button', { name: '复练错键' }).click();
  await expect(page.getByText(/本轮目标键/)).toContainText(prompt.slice(-1).toUpperCase());
});

test('C++ accepts Enter and indentation, tracks corrections, and saves the selected template', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'C++ 模板', exact: true }).click();
  await page.getByRole('button', { name: '二分查找', exact: true }).click();
  await expect(page.getByRole('heading', { name: '二分查找' })).toBeVisible();

  const input = page.getByRole('textbox', { name: '打字练习输入框' });
  const prompt = (await page.locator('[data-prompt]').getAttribute('data-prompt'))!;
  expect(prompt).toMatch(/\n {4}\S/);

  const [firstLine, ...otherLines] = prompt.split('\n');
  await input.pressSequentially(firstLine);
  await input.press('Enter');
  await expect(input).toHaveValue(firstLine + '\n');
  await input.pressSequentially('z');
  await expect(page.getByText('请先退格修正错字')).toBeVisible();
  await input.press('Backspace');

  for (const [index, line] of otherLines.entries()) {
    if (index > 0) await input.press('Enter');
    if (line.startsWith('    int left')) {
      await expect(input).toHaveAccessibleDescription(/缩进 4 个空格/);
    }
    if (line) await input.pressSequentially(line);
  }
  await expect(page.getByRole('heading', { name: '模板练习完成' })).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: '练习记录' }).click();
  await expect(page.getByRole('table').getByText('C++ · 二分查找')).toBeVisible();
});

test('C++ shortcuts extend and remove indentation without skipping code', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'C++ 模板', exact: true }).click();
  const input = page.getByRole('textbox', { name: '打字练习输入框' });
  const prefix = 'struct Node {\n';

  await input.pressSequentially(prefix.trimEnd());
  await input.press('Enter');
  await input.pressSequentially('  ');
  await input.press('Tab');
  await expect(input).toBeFocused();
  await expect(input).toHaveValue(prefix + '    ');
  await input.press('Tab');
  await expect(input).toHaveValue(prefix + '    ');
  await input.press('Shift+Tab');
  await expect(input).toHaveValue(prefix);
  await input.press('Shift+Tab');
  await expect(input).toHaveValue(prefix);

  await input.press('Tab');
  await input.pressSequentially('int value');
  await input.press('Control+Backspace');
  await expect(input).toHaveValue(prefix + '    int ');

  await input.press('Escape');
  await expect(page.getByRole('button', { name: '显示键盘提示' })).toBeFocused();
  await page.getByRole('button', { name: '指法练习' }).click();
  await input.press('Tab');
  await expect(input).not.toBeFocused();
});
