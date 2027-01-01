# Öteki tarayıcı sınamaları için: ilk açılıştaki tanıtım sorusu kendiliğinden “Hayır” ile kapatılır (tanıtımın kendisi e2e_ogren.py’de sınanır).
# Kayda doğrudan dokunulmaz: sayfa açılır açılmaz localStorage’a yazmak, file:// sayfalarında sınamanın koyduğu kaydı silebiliyor.
SEEN = "new MutationObserver(() => { const b = document.querySelector('.sheet #tgo'); if (b) b.closest('.sheet').querySelector('[data-cancel]').click(); }).observe(document, { childList: true, subtree: true });"


def quiet(browser):
    new_context, new_page = browser.new_context, browser.new_page

    async def context(*a, **k):
        c = await new_context(*a, **k); await c.add_init_script(SEEN); return c

    async def page(*a, **k):
        g = await new_page(*a, **k); await g.add_init_script(SEEN); return g
    browser.new_context, browser.new_page = context, page
    return browser
