import {test,expect} from '@playwright/test'
import {fileURLToPath} from 'node:url'

// Exercise sequential navigation, including any canvas hit targets in the tab order.
async function tabTo(page,target){
  await expect(target).toBeVisible()
  for(let i=0;i<6;i++){
    if(await target.evaluate(node=>node===document.activeElement)) break
    await page.keyboard.press('Tab')
  }
  await expect(target).toBeFocused()
}

for(const width of [390,1280]){
  test(`keyboard opens Customers and dismisses the company form at ${width}px`,async ({page})=>{
    await page.setViewportSize({width,height:900})
    await page.route('**/demo/*',route=>{
      const file=new URL(route.request().url()).pathname.split('/').pop()
      return route.fulfill({path:fileURLToPath(new URL(`../../site-demo/${file}`,import.meta.url))})
    })
    await page.goto('/demo/index.html')
    await expect(page.locator('#loading')).toBeHidden()
    const button=name=>page.getByRole('button',{name,exact:true})
    await expect(button('Find app')).toBeVisible()
    await page.keyboard.press('Control+p')
    const search=page.getByRole('textbox',{name:/Search title/})
    await expect(search).toBeFocused()
    await page.keyboard.type('customers')
    await expect(page.getByRole('button',{name:/^Customers Sales/})).toBeVisible()
    await expect(page.getByRole('button',{name:/^Revenue overview/})).toBeHidden()
    await page.keyboard.press('Enter')

    const add=button('+ Company')
    await tabTo(page,add)
    await page.keyboard.press('Space')
    const company=page.getByRole('textbox',{name:'Company',exact:true})
    await tabTo(page,company)
    await expect(add).toBeHidden()
    await page.keyboard.press('Shift+Tab')
    await expect(button('Close')).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(company).toBeFocused()
    await page.keyboard.type('Keyboard Co')
    await expect(company).toHaveValue('Keyboard Co')
    await page.keyboard.press('Escape')
    await expect(company).toBeHidden()
    await expect(add).toBeFocused()
    await expect(page.locator('#error')).toBeHidden()
  })
}
