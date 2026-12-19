def choose_deck(page, selector, deck):
    page.click(selector)
    page.locator(f'.deck-shelf .shelf-box[value="{deck}"]').click()
    page.wait_for_selector(".deck-shelf[open]", state="detached")
