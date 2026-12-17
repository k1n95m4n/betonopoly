#!/usr/bin/env python3
import os
import re
from playwright.sync_api import sync_playwright

ARTIFACT_DIR = os.environ.get("BETONOPOLY_SCREENSHOT_DIR", "/tmp/betonopoly_screenshots")
os.makedirs(ARTIFACT_DIR, exist_ok=True)
URL = "file:///home/antigravity/k1n95m4n/betonopoly/index.html"

RAW_UNDERSCORE_RE = re.compile(
    r"(?:l_b|l_0|l_bd|f_bd|f_yd|f_ctd|f_ctk|f_ck|A_s|A_st|c_d|c_nom|c_1|w_k|n_s|s_0|a_l|σ_sd|α_[0-9]|η_[0-9]|Ø_n)"
)


def assert_katex_clean(page, scope_selector, require_katex=True):
    err_count = page.locator(".katex-error").count()
    assert err_count == 0, f"KaTeX parse error detected in {scope_selector}: count={err_count}"
    if require_katex:
        katex_count = page.locator(f"{scope_selector} .katex").count()
        assert katex_count > 0, f"Expected rendered .katex nodes inside {scope_selector}, found 0"
    txt = page.locator(scope_selector).inner_text()
    m = RAW_UNDERSCORE_RE.search(txt)
    assert not m, f"Raw underscore math '{m.group(0)}' leaked in {scope_selector}: {txt[:200]}"
    assert "&amp;" not in txt, f"Double-escaped '&amp;' leaked in {scope_selector}: {txt[:200]}"


def dispatch_canvas_pointer(page, rect_js_expr):
    page.evaluate(f"""() => {{
        const c = document.getElementById('board-canvas');
        const rect = c.getBoundingClientRect();
        const r = {rect_js_expr};
        const cx = rect.left + ((r.x + r.w / 2) / c.width) * rect.width;
        const cy = rect.top + ((r.y + r.h / 2) / c.height) * rect.height;
        c.dispatchEvent(new PointerEvent('pointerdown', {{ clientX: cx, clientY: cy, button: 0, bubbles: true }}));
    }}""")


def run():
    errors = []
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(viewport={"width": 1280, "height": 720})
        page.on("pageerror", lambda err: errors.append(f"pageerror: {err}"))
        page.on("console", lambda msg: errors.append(f"console.{msg.type}: {msg.text}") if msg.type == "error" else None)

        page.goto(URL, wait_until="load")
        page.wait_for_timeout(350)

        # 1. Title screen screenshot + Koop radio + difficulty selector visible & fits 1280x720
        assert page.locator("#screen-title").is_visible()
        assert page.locator('input[name="game-mode"][value="coop"]').is_visible()
        assert page.locator('input[name="task-difficulty"][value="basis"]').is_checked(), "Basis difficulty must be preselected by default!"
        assert page.locator('input[name="task-difficulty"][value="vertiefung"]').is_visible()
        assert not page.locator('input[name="task-difficulty"][value="vertiefung"]').is_checked()
        title_fit = page.evaluate("""() => {
            const card = document.querySelector('#screen-title .title-card');
            const rect = card.getBoundingClientRect();
            return { scrollH: document.documentElement.scrollHeight, winH: window.innerHeight, cardH: rect.height };
        }""")
        assert title_fit["scrollH"] <= title_fit["winH"] + 2, f"Start screen overflows 1280x720: {title_fit}"
        assert title_fit["cardH"] <= 705, f"Title card exceeds 705px height: {title_fit}"
        page.screenshot(path=f"{ARTIFACT_DIR}/01_title_screen.png")

        # 2. EC2 Handbook KaTeX rendering across all 4 tabs + Escape shortcut
        page.click("#btn-title-handbook")
        page.wait_for_timeout(200)
        assert page.locator("#drawer-backdrop").is_visible()
        assert_katex_clean(page, "#hb-formulas")
        page.screenshot(path=f"{ARTIFACT_DIR}/10_katex_formulas_handbook.png")
        page.click('button[data-tab="hb-tab35"]')
        page.wait_for_timeout(150)
        assert_katex_clean(page, "#hb-tab35")
        page.click('button[data-tab="hb-bond"]')
        page.wait_for_timeout(150)
        assert_katex_clean(page, "#hb-bond")
        page.click('button[data-tab="hb-splice"]')
        page.wait_for_timeout(150)
        assert_katex_clean(page, "#hb-splice")
        page.keyboard.press("Escape")
        page.wait_for_timeout(150)
        assert not page.locator("#drawer-backdrop").is_visible(), "Escape should close drawer!"

        # 3. Kurzanleitung from title screen
        page.click("#btn-title-help")
        page.wait_for_timeout(180)
        assert page.locator("#drawer-backdrop").is_visible()
        assert page.locator("#btn-guide-go").is_visible()
        assert_katex_clean(page, "#drawer-body")
        page.click("#btn-guide-go")
        page.wait_for_timeout(150)
        assert not page.locator("#drawer-backdrop").is_visible()

        # 4. Training menu & all 5 interactive Stage-2 challenges + NEUTRAL DEFAULTS verification!
        page.click("#btn-title-training")
        page.wait_for_timeout(200)

        # D1 Verbund-Werkstatt
        page.click('button[data-tr-d="d1"][data-tr-i="0"]')
        page.wait_for_timeout(250)
        assert_katex_clean(page, "#modal-body")
        page.screenshot(path=f"{ARTIFACT_DIR}/04_challenge_verbund.png")
        page.click('button[data-zone="moderate"]')
        page.eval_on_selector("#ch-fbd-range", "el => { el.value = 2.13; el.dispatchEvent(new Event('input')); }")
        page.click("#btn-challenge-submit")
        page.wait_for_timeout(200)
        assert "Perfekt" in page.locator("#stage2-feedback").inner_text()
        page.click("#btn-s2-done")
        page.wait_for_timeout(150)

        # D2 Verankerungs-Schmiede (damage + retry + efficiency bonus)
        page.click('button[data-tr-d="d2"][data-tr-i="1"]')
        page.wait_for_timeout(200)
        assert_katex_clean(page, "#modal-body")
        page.click('button[data-form="hook90"]')
        page.click("#btn-challenge-submit")
        page.wait_for_timeout(260)
        assert "unzulässig" in page.locator("#stage2-feedback").inner_text()
        page.screenshot(path=f"{ARTIFACT_DIR}/05_challenge_verankerung_damage.png")
        page.click("#btn-s2-retry")
        page.wait_for_timeout(200)
        page.click('button[data-form="straight"]')
        page.eval_on_selector("#ch-lbd-range", "el => { el.value = 807; el.dispatchEvent(new Event('input')); }")
        page.click("#btn-challenge-submit")
        page.wait_for_timeout(200)
        fb_d2 = page.locator("#stage2-feedback").inner_text()
        assert "Normgerecht" in fb_d2 and "Effizienz-Bonus" in fb_d2, f"Expected D2 efficiency bonus, got: {fb_d2}"
        page.click("#btn-s2-done")
        page.wait_for_timeout(150)

        # D3 Zugkraftdeckungs-Kran -> verify neutral defaults FAIL untouched, then PASS solved!
        page.click('button[data-tr-d="d3"][data-tr-i="0"]')
        page.wait_for_timeout(200)
        page.click("#btn-challenge-submit")
        page.wait_for_timeout(200)
        assert "unzureichend" in page.locator("#stage2-feedback").inner_text(), "D3 defaults must fail untouched!"
        page.click("#btn-s2-retry")
        page.wait_for_timeout(150)
        page.eval_on_selector("#ch-al-range", "el => { el.value = 500; el.dispatchEvent(new Event('input')); }")
        page.select_option("#ch-share-sel", "25")
        page.fill("#ch-fsd-inp", "240")
        page.click("#btn-challenge-submit")
        page.wait_for_timeout(200)
        assert "Saubere Zugkraftdeckung" in page.locator("#stage2-feedback").inner_text()
        page.click("#btn-s2-done")
        page.wait_for_timeout(150)

        # D4 Stoß-Baustelle -> verify neutral defaults FAIL untouched, then PASS solved with efficiency bonus!
        page.click('button[data-tr-d="d4"][data-tr-i="0"]')
        page.wait_for_timeout(220)
        assert_katex_clean(page, "#modal-body")
        page.click("#btn-challenge-submit")
        page.wait_for_timeout(200)
        assert "versetzte Anordnung" in page.locator("#stage2-feedback").inner_text(), "D4 defaults must fail untouched!"
        page.click("#btn-s2-retry")
        page.wait_for_timeout(150)
        page.select_option("#ch-stagger-sel", "25")
        page.select_option("#ch-a6-sel", "1.4")
        page.eval_on_selector("#ch-l0-range", "el => { el.value = 1001; el.dispatchEvent(new Event('input')); }")
        page.check("#ch-trans-st")
        page.screenshot(path=f"{ARTIFACT_DIR}/06_challenge_stoss.png")
        page.click("#btn-challenge-submit")
        page.wait_for_timeout(200)
        fb_d4 = page.locator("#stage2-feedback").inner_text()
        assert "perfekt ausgebildet" in fb_d4 and "Effizienz-Bonus" in fb_d4, f"Expected D4 pass + bonus, got: {fb_d4}"
        page.click("#btn-s2-done")
        page.wait_for_timeout(150)

        # D5 Sonderstoß-Prüfstand (bundle & mesh neutral defaults!)
        page.click('button[data-tr-d="d5"][data-tr-i="0"]')
        page.wait_for_timeout(200)
        assert_katex_clean(page, "#modal-body")
        assert page.input_value("#ch-dian-inp") == "28.0", "D5 bundle input should start at neutral 28.0"
        page.fill("#ch-dian-inp", "34.6")
        page.select_option("#ch-bundle-fix", "ok")
        page.click("#btn-challenge-submit")
        page.wait_for_timeout(200)
        assert "Richtig" in page.locator("#stage2-feedback").inner_text()
        page.click("#btn-s2-done")
        page.wait_for_timeout(150)

        # D5 mesh neutral defaults check
        page.click('button[data-tr-d="d5"][data-tr-i="1"]')
        page.wait_for_timeout(200)
        assert page.input_value("#ch-a7-inp") == "1.0", "D5 mesh alpha7 should start at neutral 1.0"
        page.click("#btn-challenge-submit")
        page.wait_for_timeout(180)
        assert "Nicht bestanden" in page.locator("#stage2-feedback").inner_text(), "D5 mesh defaults must fail untouched!"
        page.click("#btn-s2-done")
        page.wait_for_timeout(150)

        # 4b. Switch Training menu to Vertiefung & solve h2-d1-1, h2-d2-1 (trap+pass), h2-d4-1 (Versuchsbalken)
        page.click('button[data-tr-diff="vertiefung"]')
        page.wait_for_timeout(180)
        assert page.locator('button[data-tr-d]').count() == 15, "Vertiefung Training muss 15 Szenarien zeigen!"
        assert_katex_clean(page, "#modal-body")

        # h2-d1-1: h=800, y=420 (good), Ø40 -> eta_2=0.92 -> f_bd = 3.10 N/mm² (hideZoneGuide)
        page.click('button[data-tr-d="d1"][data-tr-i="0"]')
        page.wait_for_timeout(200)
        assert_katex_clean(page, "#modal-body")
        page.click('button[data-zone="good"]')
        page.eval_on_selector("#ch-fbd-range", "el => { el.value = 3.10; el.dispatchEvent(new Event('input')); }")
        page.click("#btn-challenge-submit")
        page.wait_for_timeout(200)
        assert "Perfekt" in page.locator("#stage2-feedback").inner_text(), f"Expected h2-d1-1 pass, got: {page.locator('#stage2-feedback').inner_text()}"
        page.click("#btn-s2-done")
        page.wait_for_timeout(150)

        # h2-d2-1: c_d=45 < 3*Ø=60 trap (hook90 + direct support -> alpha1=1.0, l_bd=538 mm; trap alpha1=0.7 -> 377 mm)
        page.click('button[data-tr-d="d2"][data-tr-i="0"]')
        page.wait_for_timeout(200)
        assert_katex_clean(page, "#modal-body")
        page.click('button[data-form="hook90"]')
        page.check("#ch-direct-sup")
        page.eval_on_selector("#ch-lbd-range", "el => { el.value = 377; el.dispatchEvent(new Event('input')); }")
        page.click("#btn-challenge-submit")
        page.wait_for_timeout(180)
        trap_fb = page.locator("#stage2-feedback").inner_text()
        assert "Betondeckung" in trap_fb or "c_d" in trap_fb or "3·Ø" in trap_fb or "Schadensbild" in trap_fb, f"Expected cd<3d trap fail, got: {trap_fb}"
        page.click("#btn-s2-retry")
        page.wait_for_timeout(180)
        page.click('button[data-form="hook90"]')
        page.check("#ch-direct-sup")
        page.eval_on_selector("#ch-lbd-range", "el => { el.value = 538; el.dispatchEvent(new Event('input')); }")
        page.click("#btn-challenge-submit")
        page.wait_for_timeout(180)
        assert "Normgerecht" in page.locator("#stage2-feedback").inner_text()
        page.click("#btn-s2-done")
        page.wait_for_timeout(150)

        # h2-d4-1: Lernkarten-Versuchsbalken (100% unversetzt, alpha6=1.4, l_0=801 mm, Querbewehrung)
        page.click('button[data-tr-d="d4"][data-tr-i="0"]')
        page.wait_for_timeout(220)
        assert_katex_clean(page, "#modal-body")
        page.select_option("#ch-stagger-sel", "100")
        page.select_option("#ch-a6-sel", "1.4")
        page.eval_on_selector("#ch-l0-range", "el => { el.value = 801; el.dispatchEvent(new Event('input')); }")
        page.check("#ch-trans-st")
        page.screenshot(path=f"{ARTIFACT_DIR}/20_challenge_vertiefung_versuchsbalken.png")
        page.click("#btn-challenge-submit")
        page.wait_for_timeout(200)
        assert "perfekt ausgebildet" in page.locator("#stage2-feedback").inner_text()
        page.click("#btn-s2-done")
        page.wait_for_timeout(150)

        page.click("#btn-train-close")
        page.wait_for_timeout(150)

        # 4c. Review Modal (#rv-diff-tabs): Alle (110), Basis (55), Vertiefung (55)
        page.click("#btn-title-review")
        page.wait_for_timeout(220)
        assert page.locator("#drawer-backdrop").is_visible()
        assert "110" in page.locator('button[data-rv-diff="all"]').inner_text()
        assert "55" in page.locator('button[data-rv-diff="basis"]').inner_text()
        assert "55" in page.locator('button[data-rv-diff="vertiefung"]').inner_text()
        assert_katex_clean(page, "#drawer-body")
        page.click('button[data-rv-diff="basis"]')
        page.wait_for_timeout(160)
        assert page.locator('#rv-table tbody input[data-rid^="h"]').count() == 0
        assert_katex_clean(page, "#drawer-body")
        page.click('button[data-rv-diff="vertiefung"]')
        page.wait_for_timeout(160)
        assert page.locator('#rv-table tbody input[data-rid^="h"]').count() == 55
        assert_katex_clean(page, "#drawer-body")
        page.keyboard.press("Escape")
        page.wait_for_timeout(150)
        assert not page.locator("#drawer-backdrop").is_visible()

        # 5. Start Hot-Seat 2-player game -> 64-Bit Character Selection Screen (8 unique characters)!
        page.click("#btn-start-game")
        page.wait_for_timeout(260)
        assert page.locator("#screen-charselect").is_visible(), "Character selection screen must open after clicking Start!"
        assert page.locator("#cs-grid .char-card").count() == 8, "Exactly 8 playable characters expected!"
        cs_overflow = page.evaluate("document.documentElement.scrollHeight > window.innerHeight")
        assert not cs_overflow, "Character selection screen overflows vertically at 1280x720!"

        # Player 1 (Team Elbe) chooses Professor-Lukas -> verify KaTeX motto renders cleanly!
        page.click('.char-card[data-char-id="lukas"]')
        page.wait_for_timeout(180)
        assert "Professor-Lukas" in page.locator("#cs-preview-name").inner_text()
        assert_katex_clean(page, "#cs-preview-motto")
        page.screenshot(path=f"{ARTIFACT_DIR}/18_character_select_p1.png")
        page.click("#btn-cs-confirm")
        page.wait_for_timeout(200)

        # Player 2 (Team Alster) sees Professor-Lukas disabled/taken, picks Möwe Mörtel!
        assert page.locator('.char-card[data-char-id="lukas"]').is_disabled(), "Already chosen character must be disabled for Player 2!"
        page.click('.char-card[data-char-id="moertel"]')
        page.wait_for_timeout(180)
        assert "Möwe Mörtel" in page.locator("#cs-preview-name").inner_text()
        assert_katex_clean(page, "#cs-preview-motto")
        page.screenshot(path=f"{ARTIFACT_DIR}/19_character_select_p2.png")
        page.click("#btn-cs-confirm")
        page.wait_for_timeout(300)

        assert page.locator("#screen-game").is_visible()
        assert page.locator("#modal-backdrop").is_visible()
        assert page.locator("#btn-guide-go").is_visible()
        assert_katex_clean(page, "#modal-body")
        assert page.evaluate("window.BETONOPOLY_UI.getEngine().getState().players[0].characterId") == "lukas"
        assert page.evaluate("window.BETONOPOLY_UI.getEngine().getState().players[1].characterId") == "moertel"
        assert page.locator('canvas[data-hud-char="lukas"]').is_visible(), "HUD portrait for Professor-Lukas missing!"
        assert page.locator('canvas[data-hud-char="moertel"]').is_visible(), "HUD portrait for Möwe Mörtel missing!"

        guide_fit = page.evaluate("""() => {
            const box = document.getElementById('modal-box');
            const rect = box.getBoundingClientRect();
            return { scrollH: box.scrollHeight, clientH: box.clientHeight, rectH: rect.height };
        }""")
        assert guide_fit["scrollH"] <= guide_fit["clientH"] + 2, f"Quick-Start Guide overflows: {guide_fit}"
        assert guide_fit["rectH"] <= 700, f"Quick-Start Guide exceeds 700px: {guide_fit}"
        page.screenshot(path=f"{ARTIFACT_DIR}/09_quickstart_guide.png")

        page.click("#btn-guide-go")
        page.wait_for_timeout(200)
        assert not page.locator("#modal-backdrop").is_visible()
        overflow = page.evaluate("document.documentElement.scrollHeight > window.innerHeight")
        assert not overflow, "Main screen overflows vertically at 1280x720!"
        page.screenshot(path=f"{ARTIFACT_DIR}/02_board_gameplay.png")

        # 6. Test safe calculator (f_yd, x^2/3, sqrt, =) + Handbook simultaneously + Escape closes calc first
        page.click("#btn-top-book")
        page.wait_for_timeout(180)
        page.click('button[data-tab="hb-tab35"]')
        page.click("#btn-hb-calc")
        page.wait_for_timeout(150)
        page.click('#calc-keys button[data-k="FYD"]')
        page.click('#calc-keys button[data-k="="]')
        calc_val = float(page.input_value("#calc-display"))
        assert abs(calc_val - 434.7826) < 0.01, f"Calculator f_yd failed: {calc_val}"
        page.click('#calc-keys button[data-k="C"]')
        page.click('#calc-keys button[data-k="2"]')
        page.click('#calc-keys button[data-k="5"]')
        page.click('#calc-keys button[data-k="POW23"]')
        pow_val = float(page.input_value("#calc-display"))
        assert abs(pow_val - 8.5499) < 0.01, f"Calculator POW23 failed: {pow_val}"
        page.screenshot(path=f"{ARTIFACT_DIR}/07_ec2_handbook_calc.png")
        page.keyboard.press("Escape")
        page.wait_for_timeout(100)
        assert not page.locator("#calc-window").is_visible(), "First Escape should close calculator"
        assert page.locator("#drawer-backdrop").is_visible(), "Drawer should remain open after first Escape"
        page.keyboard.press("Escape")
        page.wait_for_timeout(120)
        assert not page.locator("#drawer-backdrop").is_visible(), "Second Escape should close drawer"

        # 7. Test Free Pre-Roll Build button (P0 Pacing Fix!)
        page.evaluate("""() => {
            const eng = window.BETONOPOLY_UI.getEngine();
            const st = eng.getState();
            st.sites[1].ownerId = 0; st.sites[1].level = 1;
            st.sites[3].ownerId = 0; st.sites[3].level = 2;
            eng.log('Seeded sites for pre-roll build test', 'info');
            st.builtThisTurn = false;
            eng.getCurrentPlayer().budget = 600000;
            // Force HUD refresh
            eng.adjustBudget(eng.getCurrentPlayer(), 0);
            window.BETONOPOLY_UI.getEngine().getState().phase = 'ready';
        }""")
        # Trigger HUD refresh via menu/toggle or site_changed
        page.evaluate("window.BETONOPOLY_UI.getEngine().buySite(window.BETONOPOLY_UI.getEngine().getCurrentPlayer(), 5, 0)")
        page.wait_for_timeout(150)
        assert page.locator("#btn-free-build").is_visible(), "Free pre-roll build button must be visible when owning upgradable site!"
        page.click("#btn-free-build")
        page.wait_for_timeout(150)
        assert page.locator('button[data-rm-idx="1"]').is_visible()
        page.click("#btn-rm-cancel")
        page.wait_for_timeout(120)

        # 8. Test center toggle (Skyline <-> Zoom-Cam) via PointerEvent
        assert page.evaluate("window.BETONOPOLY_UI.getRenderer().getCenterMode()") == "skyline"
        dispatch_canvas_pointer(page, "window.BETONOPOLY_UI.getRenderer().centerHitRects.toggle")
        page.wait_for_timeout(120)
        assert page.evaluate("window.BETONOPOLY_UI.getRenderer().getCenterMode()") == "cam"
        dispatch_canvas_pointer(page, "window.BETONOPOLY_UI.getRenderer().centerHitRects.toggle")
        page.wait_for_timeout(120)
        assert page.evaluate("window.BETONOPOLY_UI.getRenderer().getCenterMode()") == "skyline"

        # 9. Test Dice Animation, Zoom Follow-Cam, TUHH Event Vignette & Peer-Audit on wrong answer!
        page.evaluate("""() => {
            const eng = window.BETONOPOLY_UI.getEngine();
            const st = eng.getState();
            st.nextForcedRoll = 2;
            const p = eng.getCurrentPlayer();
            p.tools = ['spickzettel'];
            st.sites[1].ownerId = 0; st.sites[1].level = 3;
            st.sites[3].ownerId = 0; st.sites[3].level = 2;
            p.stats.answered = 6; p.stats.correct = 5;
            p.stats.byDistrict.d1 = {answered:2, correct:2};
            p.stats.byDistrict.d2 = {answered:2, correct:1};
            p.stats.byDistrict.d4 = {answered:2, correct:2};
            const idx = st.tuhhDeck.findIndex(c => c.rescuable);
            if (idx > -1) {
                const c = st.tuhhDeck.splice(idx, 1)[0];
                st.tuhhDeck.push(c);
            }
        }""")
        page.click("#btn-roll-dice")
        page.wait_for_timeout(320)
        assert page.evaluate("window.BETONOPOLY_UI.getEngine().getState().phase") == "rolling"
        assert page.evaluate("window.BETONOPOLY_UI.getRenderer().getCenterMode()") == "dice"
        page.screenshot(path=f"{ARTIFACT_DIR}/11_dice_animation.png")

        page.wait_for_function("() => window.BETONOPOLY_UI.getEngine().getState().phase === 'moving'", timeout=3000)
        page.wait_for_timeout(180)
        assert page.evaluate("window.BETONOPOLY_UI.getRenderer().getCenterMode()") == "cam"
        page.screenshot(path=f"{ARTIFACT_DIR}/12_zoom_follow_cam.png")

        page.wait_for_selector("#modal-backdrop:not(.hidden)", timeout=3000)
        assert page.locator("#tuhh-vignette-canvas").is_visible(), "TUHH event card should display 32-bit pixel vignette!"
        page.screenshot(path=f"{ARTIFACT_DIR}/03_tuhh_event_card.png")

        # Click rescue -> deliberately click a WRONG answer -> verify Peer-Audit box appears & works!
        page.click("#btn-ev-rescue")
        page.wait_for_timeout(180)
        correct_idx = int(page.locator("#choice-list").get_attribute("data-correct-idx"))
        wrong_idx = (correct_idx + 1) % 4
        page.click(f'.choice-btn[data-opt="{wrong_idx}"]')
        page.wait_for_timeout(180)
        assert page.locator("#peer-audit-box").is_visible(), "Peer-Audit box must appear in Hot-Seat on wrong answer!"
        # Trigger Peer-Audit for Team Alster (pid=1) and answer correctly for +30k €
        b_before = page.evaluate("window.BETONOPOLY_UI.getEngine().getState().players[1].budget")
        page.click('button[data-audit-pid="1"]')
        page.wait_for_timeout(180)
        audit_correct = int(page.locator("#choice-list").get_attribute("data-correct-idx"))
        page.click(f'.choice-btn[data-opt="{audit_correct}"]')
        page.wait_for_timeout(180)
        page.click("#btn-fb-continue")
        page.wait_for_timeout(200)
        b_after = page.evaluate("window.BETONOPOLY_UI.getEngine().getState().players[1].budget")
        assert b_after == b_before + 30000, f"Peer-Audit should award +30000€, got {b_before} -> {b_after}"

        # 10. Test Autosave Resume Banner after page reload!
        page.reload(wait_until="load")
        page.wait_for_timeout(250)
        assert page.locator("#resume-save-bar").is_visible(), "Autosave resume bar should appear after reload!"
        page.click("#btn-resume-save")
        page.wait_for_timeout(250)
        assert page.locator("#screen-game").is_visible(), "Resume button should restore active game!"

        # 10b. Regression test: TUHH-Bibliothek EC2 release modal MUST close cleanly on Weiter (pass & fail)!
        page.evaluate("""() => {
            const eng = window.BETONOPOLY_UI.getEngine();
            const st = eng.getState();
            st.currentPlayerIdx = 0;
            st.players[0].pos = 6;
            st.players[0].detained = true;
            localStorage.setItem('betonopoly_autosave_v1', JSON.stringify(eng.serializeState()));
        }""")
        page.reload(wait_until="load")
        page.wait_for_timeout(200)
        page.click("#btn-resume-save")
        page.wait_for_timeout(220)
        assert page.locator("#btn-det-ec2").is_visible(), "Detention modal should open for detained player!"
        page.click("#btn-det-ec2")
        page.wait_for_timeout(180)
        det_correct = int(page.locator("#choice-list").get_attribute("data-correct-idx"))
        page.click(f'.choice-btn[data-opt="{det_correct}"]')
        page.wait_for_timeout(180)
        page.click("#btn-fb-continue")
        page.wait_for_timeout(200)
        assert not page.locator("#modal-backdrop").is_visible(), "Modal MUST close after passing Bib EC2 release!"
        assert page.evaluate("window.BETONOPOLY_UI.getEngine().getCurrentPlayer().detained") is False
        assert page.locator("#btn-roll-dice").is_visible(), "Player must be able to roll immediately after Bib release!"

        # Also verify failing Bib EC2 release closes modal cleanly and advances turn!
        page.evaluate("""() => {
            const eng = window.BETONOPOLY_UI.getEngine();
            const st = eng.getState();
            st.currentPlayerIdx = 0;
            st.players[0].pos = 6;
            st.players[0].detained = true;
            localStorage.setItem('betonopoly_autosave_v1', JSON.stringify(eng.serializeState()));
        }""")
        page.reload(wait_until="load")
        page.wait_for_timeout(200)
        page.click("#btn-resume-save")
        page.wait_for_timeout(220)
        page.click("#btn-det-ec2")
        page.wait_for_timeout(180)
        det_correct2 = int(page.locator("#choice-list").get_attribute("data-correct-idx"))
        det_wrong2 = (det_correct2 + 1) % 4
        page.click(f'.choice-btn[data-opt="{det_wrong2}"]')
        page.wait_for_timeout(180)
        page.click("#btn-fb-continue")
        page.wait_for_timeout(200)
        assert not page.locator("#modal-backdrop").is_visible(), "Modal MUST close after failing Bib EC2 release!"
        assert page.evaluate("window.BETONOPOLY_UI.getEngine().getState().currentPlayerIdx") == 1, "Turn should advance after failing Bib release!"
        # Restore player 0 as active & clean state for Step 11
        page.evaluate("""() => {
            const st = window.BETONOPOLY_UI.getEngine().getState();
            st.players[0].detained = false;
            st.currentPlayerIdx = 0;
        }""")

        # 11. Test Board-Center Victory Ceremony (Fireworks, Podium, Helmet & Vest Handover) -> Summary Modal & Replay!
        page.evaluate("""() => {
            const eng = window.BETONOPOLY_UI.getEngine();
            const st = eng.getState();
            if (!st.mistakesLog || st.mistakesLog.length === 0) {
                st.mistakesLog = [{
                    title: 'Verbundfestigkeit $f_{bd}$',
                    formula: '$f_{bd} = 2{,}25 \\cdot \\eta_1 \\cdot \\eta_2 \\cdot f_{ctd}$',
                    skriptRef: 'Gl. 6.8'
                }];
            }
            // Give player 1 higher EC2 accuracy so Helmet & Vest go to distinct winners for visual inspection!
            st.players[0].stats.answered = 6; st.players[0].stats.correct = 4;
            st.players[1].stats.answered = 5; st.players[1].stats.correct = 5;
            eng.finishGame('3 fertige Großbaustellen (Stufe 3 ★) abgeschlossen!');
        }""")
        page.wait_for_timeout(250)
        assert not page.locator("#modal-backdrop").is_visible(), "Summary modal must NOT open before ceremony is completed/skipped!"
        assert page.evaluate("window.BETONOPOLY_UI.getRenderer().getCenterMode()") == "ceremony", "Board center must switch to ceremony mode!"
        assert page.locator("#btn-open-summary").is_visible(), "HUD summary button must be visible during ceremony!"

        # Capture Helmet handover (~2.65s into choreography)
        page.evaluate("window.BETONOPOLY_UI.getEngine().getState().ceremony.startTime = Date.now() - 2650;")
        page.wait_for_timeout(220)
        page.screenshot(path=f"{ARTIFACT_DIR}/15_ceremony_helmet_handover.png")

        # Capture Vest handover (~5.65s into choreography)
        page.evaluate("window.BETONOPOLY_UI.getEngine().getState().ceremony.startTime = Date.now() - 5650;")
        page.wait_for_timeout(220)
        page.screenshot(path=f"{ARTIFACT_DIR}/16_ceremony_vest_handover.png")

        # Capture Grand Finale (~7.5s into choreography, glowing CTA + fireworks + cheering golden winners)
        page.evaluate("window.BETONOPOLY_UI.getEngine().getState().ceremony.startTime = Date.now() - 7500;")
        page.wait_for_timeout(260)
        page.screenshot(path=f"{ARTIFACT_DIR}/17_ceremony_finale.png")

        # Click board-center summary button to transition into Victory Summary Modal
        dispatch_canvas_pointer(page, "window.BETONOPOLY_UI.getRenderer().centerHitRects.action")
        page.wait_for_timeout(350)
        assert page.locator("#victory-podium-canvas").is_visible(), "Clicking center ceremony button must open victory summary modal!"
        assert page.locator("#btn-vic-replay").is_visible(), "Replay ceremony button must be visible in summary modal!"
        assert page.locator("#debrief-cube-tabs .cube-tab-btn").count() == 6
        first_tab_active = page.locator('#debrief-cube-tabs .cube-tab-btn[data-cube-idx="0"]').evaluate("el => el.classList.contains('active')")
        assert first_tab_active, "Debriefing Cube must start on 1. Emotionen!"
        assert_katex_clean(page, "#modal-body")
        page.screenshot(path=f"{ARTIFACT_DIR}/08_victory_debriefing.png")

        # Test Replay Ceremony button -> closes modal & restarts ceremony -> Space opens summary again!
        page.click("#btn-vic-replay")
        page.wait_for_timeout(220)
        assert not page.locator("#modal-backdrop").is_visible(), "Replay button should close summary modal!"
        assert page.evaluate("window.BETONOPOLY_UI.getRenderer().getCenterMode()") == "ceremony", "Replay should restart ceremony mode!"
        page.keyboard.press("Space")
        page.wait_for_timeout(250)
        assert page.locator("#victory-podium-canvas").is_visible(), "Space during ceremony should open summary modal!"

        # Click through cube tab 3 (Ziel) & 6 (Takeaway) and capture Debriefing Cube close-up
        page.click('#debrief-cube-tabs .cube-tab-btn[data-cube-idx="2"]')
        page.wait_for_timeout(120)
        assert_katex_clean(page, "#debrief-cube-prompt")
        page.screenshot(path=f"{ARTIFACT_DIR}/13_debriefing_cube.png")
        page.click("#btn-export-report")
        page.wait_for_timeout(120)
        assert "geladen" in page.locator("#report-export-status").inner_text() or "kopiert" in page.locator("#report-export-status").inner_text()

        # 12. Test Game #2 (Koop Mode!) via Quick-Start Character Selection + Verify NO duplicate BoardRenderer listener bug!
        page.click("#btn-vic-menu")
        page.wait_for_timeout(200)
        page.evaluate("localStorage.setItem('betonopoly_skip_intro', '1')")
        page.click('input[name="game-mode"][value="coop"]')
        page.click("#btn-start-game")
        page.wait_for_timeout(200)
        assert page.locator("#screen-charselect").is_visible(), "Character selection must open for Koop mode too!"
        page.click("#btn-cs-quickstart")
        page.wait_for_timeout(300)
        assert page.locator("#hud-coop-pill").is_visible(), "Koop HUD pill must be visible in Koop mode!"
        coop_chars = page.evaluate("window.BETONOPOLY_UI.getEngine().getState().players.map(p => p.characterId)")
        assert len(set(coop_chars)) == len(coop_chars), f"Koop quick-start must assign unique characters: {coop_chars}"

        # Single toggle click in Game #2 MUST switch skyline -> cam (not double-toggle back to skyline!)
        assert page.evaluate("window.BETONOPOLY_UI.getRenderer().getCenterMode()") == "skyline"
        dispatch_canvas_pointer(page, "window.BETONOPOLY_UI.getRenderer().centerHitRects.toggle")
        page.wait_for_timeout(120)
        assert page.evaluate("window.BETONOPOLY_UI.getRenderer().getCenterMode()") == "cam", "Listener leak! Game #2 toggle double-fired!"

        # 12b. Test AI Mode Character Selection -> human chooses character, AI bots automatically receive unique remaining characters!
        page.click("#btn-top-menu")
        page.wait_for_timeout(180)
        page.click('input[name="game-mode"][value="ai"]')
        page.click("#btn-start-game")
        page.wait_for_timeout(200)
        assert page.locator("#screen-charselect").is_visible()
        assert page.locator("#cs-ai-hint").is_visible(), "AI hint must be visible in AI mode character select!"
        page.click('.char-card[data-char-id="bot"]')
        page.click("#btn-cs-confirm")
        page.wait_for_timeout(260)
        ai_chars = page.evaluate("window.BETONOPOLY_UI.getEngine().getState().players.map(p => p.characterId)")
        assert ai_chars[0] == "bot", f"Human chose B500B-Bot, got {ai_chars}"
        assert len(set(ai_chars)) == len(ai_chars), f"AI opponents must receive unique remaining characters: {ai_chars}"

        # 12c. Test Vertiefung + Compete Mode end-to-end (HUD pill, h*-tasks, 60s/120s timers, Autosave restore)
        page.click("#btn-top-menu")
        page.wait_for_timeout(180)
        page.click('input[name="game-mode"][value="solo"]')
        page.click('input[name="didactic-mode"][value="compete"]')
        page.click('input[name="task-difficulty"][value="vertiefung"]')
        page.click("#btn-start-game")
        page.wait_for_timeout(200)
        page.click("#btn-cs-quickstart")
        page.wait_for_timeout(280)
        assert "Vertiefung" in page.locator("#hud-diff-pill").inner_text(), "HUD pill must display Vertiefung!"
        diff_check = page.evaluate("""() => {
            const eng = window.BETONOPOLY_UI.getEngine();
            return {
                diff: eng.getState().difficulty,
                t1: eng.pickTask('d1', 1).id,
                t2: eng.pickTask('d2', 2).id,
                t3: eng.pickTask('d4', 3).id
            };
        }""")
        assert diff_check["diff"] == "vertiefung", f"Expected vertiefung state: {diff_check}"
        assert diff_check["t1"].startswith("h1-") and diff_check["t2"].startswith("h2-") and diff_check["t3"].startswith("h3-"), diff_check

        # Verify 60s Compete MC timer on Stage-1 Vertiefung buy + answer + advance to next turn
        page.evaluate("""() => {
            const eng = window.BETONOPOLY_UI.getEngine();
            eng.getState().nextForcedRoll = 1;
            eng.getCurrentPlayer().tools = ['spickzettel'];
        }""")
        page.click("#btn-roll-dice")
        page.wait_for_selector("#btn-site-buy", timeout=7000)
        page.click("#btn-site-buy")
        page.wait_for_selector("#choice-list", timeout=2000)
        assert "Vertiefung" in page.locator("#modal-badge").inner_text()
        mc_timer_txt = page.locator("#modal-timer-pill").inner_text()
        mc_sec = int(re.search(r"(\d+)", mc_timer_txt).group(1))
        assert 55 <= mc_sec <= 60, f"Expected ~60s Vertiefung MC timer, got: {mc_timer_txt}"
        v_correct = int(page.locator("#choice-list").get_attribute("data-correct-idx"))
        page.click(f'.choice-btn[data-opt="{v_correct}"]')
        page.wait_for_timeout(160)
        page.click("#btn-fb-continue")
        page.wait_for_timeout(240)

        # Verify 120s Compete Challenge timer via pre-roll free build on bought site 1
        assert page.locator("#btn-free-build").is_visible(), "Free build button expected on turn 2 after buying site 1!"
        page.click("#btn-free-build")
        page.wait_for_selector('button[data-rm-idx="1"]', timeout=2000)
        page.click('button[data-rm-idx="1"]')
        page.wait_for_selector("#modal-timer-pill", timeout=2000)
        assert "Vertiefung" in page.locator("#modal-badge").inner_text()
        s2_timer_txt = page.locator("#modal-timer-pill").inner_text()
        s2_sec = int(re.search(r"(\d+)", s2_timer_txt).group(1))
        assert 115 <= s2_sec <= 120, f"Expected ~120s Vertiefung Stage-2 timer, got: {s2_timer_txt}"
        page.click('button[data-zone="good"]')
        page.click("#btn-challenge-submit")
        page.wait_for_timeout(180)
        page.click("#btn-s2-done")
        page.wait_for_timeout(200)

        # Verify Autosave banner shows Vertiefung and restores difficulty after reload
        page.reload(wait_until="load")
        page.wait_for_timeout(250)
        assert page.locator("#resume-save-bar").is_visible()
        assert "Vertiefung" in page.locator("#resume-save-bar").inner_text()
        page.click("#btn-resume-save")
        page.wait_for_timeout(260)
        assert page.evaluate("window.BETONOPOLY_UI.getEngine().getState().difficulty") == "vertiefung"
        assert "Vertiefung" in page.locator("#hud-diff-pill").inner_text()

        # 13. Test Mobile Portrait Viewport (390x844)
        page.set_viewport_size({"width": 390, "height": 844})
        page.evaluate("window.dispatchEvent(new Event('resize'))")
        page.wait_for_timeout(250)
        canvas_w = page.evaluate("document.getElementById('board-canvas').getBoundingClientRect().width")
        assert 280 <= canvas_w <= 385, f"Mobile canvas width out of bounds: {canvas_w}"
        page.screenshot(path=f"{ARTIFACT_DIR}/14_mobile_view.png")

        browser.close()

    if errors:
        print("BROWSER ERRORS DETECTED:")
        for e in errors:
            print(" -", e)
        raise SystemExit(1)
    print("PASS: Alle 64-Bit-, Charakterauswahl-, P0/P1/P2 Browser-, Neutral-Defaults-, Peer-Audit-, Koop-, KI-, Autosave-, Debriefing-Cube-, Listener-Leak- & Mobile-Tests bestanden!")


if __name__ == "__main__":
    run()
