import { test, expect, type Page } from '@playwright/test'

const tab = (page: Page, name: string) =>
  page.locator('nav').getByRole('button', { name, exact: true }).click()

test('D01 D02 • create a personal entry and keep it across launches', async ({page}) => {
  await page.goto('/')
  await tab(page, '단어장')
  page.once('dialog', async dialog => { await dialog.accept('DAY 88') })
  await page.getByText('＋ DAY 추가').click()
  await page.getByText('DAY 88', {exact:true}).first().click()
  await page.getByText('＋ 단어', {exact:true}).click()
  await page.getByLabel('영어 단어').fill('  SUBMIT  ')
  await page.getByLabel(/한글 뜻/).fill('제출하다, 내다')
  await page.getByRole('button',{name:'저장',exact:true}).click()
  await expect(page.getByText('submit',{exact:true})).toBeVisible()
  await page.reload()
  await tab(page, '단어장')
  await page.getByText('DAY 88', {exact:true}).first().click()
  await expect(page.getByText(/제출하다.*내다/)).toBeVisible()
})

test('Q01 Q02 Q03 • one favorite, three outside distractors, retry', async ({page}) => {
  await seed(page)
  await tab(page, '퀴즈')
  await page.getByText('즐겨찾기',{exact:true}).click()
  await page.getByText('퀴즈 시작').click()
  const choices = page.locator('.q-choice')
  await expect(choices).toHaveCount(4)
  await choices.filter({hasText:'예산'}).click()
  await page.getByText('결과 보기').click()
  await expect(page.locator('.q-ring')).toHaveText('0점')
  await page.getByText('틀린 문제만 다시 풀기').click()
  await choices.filter({hasText:'지원자'}).click()
  await page.getByText('결과 보기').click()
  await expect(page.locator('.q-ring')).toHaveText('100점')
  await tab(page, '통계')
  await expect(page.getByText('applicant',{exact:true}).first()).toBeVisible()
})

async function seed(page: Page) {
  await page.goto('/')
  await expect(page.locator('nav')).toBeVisible()
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const open = indexedDB.open('VocaDay')
      open.onerror = () => reject(open.error)
      open.onsuccess = () => resolve(open.result)
    })
    const tx = db.transaction(['days', 'words'], 'readwrite')
    tx.objectStore('days').put({ id: 'test', name: 'DAY 73' })
    const meanings = ['지원자', '관리자', '예산', '계약']
    ;['applicant', 'manager', 'budget', 'contract'].forEach((en, i) => {
      tx.objectStore('words').put({
        id: String(i), en, ko: [meanings[i]], day: 'test',
        ex: 'Check the ' + en + '.', tr: meanings[i] + ' 확인', blank: 2,
        known: false, star: !i, wrong: i === 1, errors: i === 1 ? 3 : 0,
      })
    })
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve()
      tx.onabort = () => reject(tx.error)
    })
    db.close()
  })
  await page.reload()
  await expect(page.locator('nav')).toBeVisible()
}

test('H01 H02 • all five tabs fit a narrow mobile viewport', async ({page}) => {
  await page.setViewportSize({ width: 375, height: 667 })
  const errors: string[] = []
  page.on('pageerror', e => errors.push(e.message))
  await page.goto('/')
  for (const name of ['단어장', '퀴즈', '보관함', '통계', '홈']) {
    await tab(page, name)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
  }
  expect(errors).toEqual([])
})

test('H01 • statistics survive reload and show previously missed word', async ({page}) => {
  await seed(page)
  await tab(page, '통계')
  await expect(page.getByText('DAY 73', {exact:true}).first()).toBeVisible()
  await expect(page.getByText('manager', {exact:true}).first()).toBeVisible()
  await expect(page.getByText('budget', {exact:true})).toHaveCount(0)
})
