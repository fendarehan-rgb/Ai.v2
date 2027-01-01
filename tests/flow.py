"""Run against npm run dev with the Python playwright package and Chromium."""
import json
import os
import shutil
from playwright.sync_api import sync_playwright, expect

URL = os.getenv('GARDEN_URL', 'http://127.0.0.1:4173/')
errors = []

def exercise(browser, mobile):
    page = browser.new_page(viewport={'width':390,'height':844} if mobile else {'width':1280,'height':800},
                            has_touch=mobile, reduced_motion='no-preference' if mobile else 'reduce')
    page.on('pageerror',lambda exc: errors.append(str(exc)))
    page.set_default_timeout(5500)
    def state(key):
        expect(page.locator('body')).to_have_attribute('data-page', key)
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        if os.getenv('SCREENSHOTS'):
            page.wait_for_timeout(1850 if key == 'lily' else 600)
            page.screenshot(path=f"/tmp/{int(mobile)}{key}.jpg",full_page=True)

    def go(key):
        page.locator(f'.cta[data-go="{key}"], .error [data-go="{key}"]').click()
        state(key)

    page.goto(URL)
    state('cover')
    go('cake')
    music=page.locator('#music')
    expect(music).to_have_attribute('aria-pressed','true')
    music.click()
    expect(music).to_have_attribute('aria-pressed','false')
    music.click()
    page.locator('.cake').click()
    state('wish')
    go('album')
    page.locator('[data-photo="1"]').click()
    expect(page.locator('figure img')).to_have_attribute('src','photos/memory-1.webp')
    page.keyboard.press('ArrowLeft')
    expect(page.locator('figure img')).to_have_attribute('src','photos/memory-0.webp')
    if mobile:
        expect(page.locator('.thumbnails')).to_be_hidden()
    else:
        last = page.locator('.thumbnails button').last
        last.click()
        expect(last).to_have_attribute('aria-current', 'true')
        expect(page.locator('figure img')).to_have_attribute('src','photos/memory-3.webp')
        expect(page.locator('[data-photo="1"]')).to_be_disabled()
        page.keyboard.press('ArrowLeft')
        expect(page.locator('.pager span')).to_have_text('3 / 4')
    go('envelope')
    go('letter')
    go('prayer')
    page.locator('#back').click()
    state('letter')
    go('prayer')
    go('gift')
    go('lily')
    with page.expect_download() as dl:
        page.locator('a[download]').click()
    assert dl.value.suggested_filename=='Buket-Lili.png'
    go('end')
    state('error')
    expect(music).to_be_hidden()
    if mobile:
        page.reload()
        state('question')
        no=page.locator('#no')
        for i in range(3):
            no.tap()
            expect(no).to_have_attribute('data-move',str(i+1))
            expect(no).to_be_in_viewport(ratio=1)
        no.tap()
        state('decline')
    else:
        go('question')
        go('party')
        expect(page.locator('.finale .cta')).to_be_enabled()
        go('party')
    page.locator('.restart').click()
    state('cover')
    page.reload()
    state('cover')
    page.close()

def check_customization(browser):
    page=browser.new_page(viewport={'width':320,'height':640}, reduced_motion='reduce')
    page.on('pageerror',lambda exc: errors.append(str(exc)))
    page.set_default_timeout(5000)

    def configure(route):
        cfg=route.fetch().json()
        cfg.update(name="Seseorang yang sangat istimewa", age=20,
                   photos=[{"src":"photos/missing.jpg","caption":"Contoh"}],
                   confession="Baris satu\nBaris dua <3", music="missing.mp3")
        route.fulfill(content_type='application/json', body=json.dumps(cfg))

    page.route('**/config.json',configure)
    page.goto(URL)
    page.locator('.book').wait_for()
    page.evaluate('document.fonts.ready')
    assert page.locator('.recipient').evaluate('elem=>elem.scrollWidth<=elem.clientWidth')
    page.locator('.book').click()
    page.locator('.cake').click()
    expect(page.locator('h1')).to_contain_text('ke-20')
    page.locator('[data-go=album]').click()
    expect(page.locator('figure img')).to_have_attribute('src','assets/garden.webp')
    expect(page.locator('#music')).to_be_hidden()
    for key in ('envelope','letter','prayer','gift','lily','end','question'):
        page.locator(f'button.cta[data-go={key}], .error button[data-go={key}]').click()
    expect(page.locator('h1')).to_have_text('Baris satu Baris dua <3')
    page.locator('#no').press('Enter')
    expect(page.locator('body')).to_have_attribute('data-page','decline')
    page.close()


with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=shutil.which('chromium'))
    exercise(browser,True)
    exercise(browser,False)
    check_customization(browser)
    browser.close()
    assert not errors,errors
    print('Mobile, desktop, refresh and both answers passed')
