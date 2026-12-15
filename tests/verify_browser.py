#!/usr/bin/env python3
import os
import re
from playwright.sync_api import sync_playwright

ARTIFACT_DIR = "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/e8583546-4cb8-4dd6-8ddc-2f1e207dfc12/screenshots"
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


def run():
    errors = []
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(viewport={"width": 1280, "height": 720})
        page.on("pageerror", lambda err: errors.append(f"pageerror: {err}"))
        page.on("console", lambda msg: errors.append(f"console.{msg.type}: {msg.text}") if msg.type == "error" else None)

        page.goto(URL, wait_until="load")
        page.wait_for_timeout(350)

        # 1. Title screen screenshot
        assert page.locator("#screen-title").is_visible()
        page.screenshot(path=f"{ARTIFACT_DIR}/01_title_screen.png")

        # Test EC2 Handbook KaTeX rendering across all 4 tabs from title screen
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
        page.click("#btn-close-drawer")
        page.wait_for_timeout(150)

        # Test Kurzanleitung button on title screen
        page.click("#btn-title-help")
        page.wait_for_timeout(180)
        assert page.locator("#drawer-backdrop").is_visible()
        assert page.locator("#btn-guide-go").is_visible()
        assert_katex_clean(page, "#drawer-body")
        page.click("#btn-guide-go")
        page.wait_for_timeout(150)
        assert not page.locator("#drawer-backdrop").is_visible()

        # Test Training menu & all 5 interactive Stage-2 challenges + KaTeX cleanliness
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

        # D2 Verankerungs-Schmiede
        page.click('button[data-tr-d="d2"][data-tr-i="1"]')
        page.wait_for_timeout(200)
        assert_katex_clean(page, "#modal-body")
        page.click('button[data-form="hook90"]')
        page.click("#btn-challenge-submit")
        page.wait_for_timeout(250)
        assert "unzulässig" in page.locator("#stage2-feedback").inner_text()
        assert_katex_clean(page, "#stage2-feedback", require_katex=False)
        page.screenshot(path=f"{ARTIFACT_DIR}/05_challenge_verankerung_damage.png")
        page.click("#btn-s2-retry")
        page.wait_for_timeout(200)
        page.click('button[data-form="straight"]')
        page.eval_on_selector("#ch-lbd-range", "el => { el.value = 807; el.dispatchEvent(new Event('input')); }")
        page.click("#btn-challenge-submit")
        page.wait_for_timeout(200)
        assert "Normgerecht" in page.locator("#stage2-feedback").inner_text()
        assert_katex_clean(page, "#stage2-feedback", require_katex=True)
        page.click("#btn-s2-done")
        page.wait_for_timeout(150)

        # D3 Zugkraftdeckungs-Kran
        page.click('button[data-tr-d="d3"][data-tr-i="0"]')
        page.wait_for_timeout(200)
        page.eval_on_selector("#ch-al-range", "el => { el.value = 500; el.dispatchEvent(new Event('input')); }")
        page.click("#btn-challenge-submit")
        page.wait_for_timeout(200)
        assert "Saubere Zugkraftdeckung" in page.locator("#stage2-feedback").inner_text()
        page.click("#btn-s2-done")
        page.wait_for_timeout(150)

        # D4 Stoß-Baustelle
        page.click('button[data-tr-d="d4"][data-tr-i="0"]')
        page.wait_for_timeout(250)
        assert_katex_clean(page, "#modal-body")
        page.eval_on_selector("#ch-l0-range", "el => { el.value = 1001; el.dispatchEvent(new Event('input')); }")
        page.check("#ch-trans-st")
        page.screenshot(path=f"{ARTIFACT_DIR}/06_challenge_stoss.png")
        page.click("#btn-challenge-submit")
        page.wait_for_timeout(200)
        assert "perfekt ausgebildet" in page.locator("#stage2-feedback").inner_text()
        page.click("#btn-s2-done")
        page.wait_for_timeout(150)

        # D5 Sonderstoß-Prüfstand
        page.click('button[data-tr-d="d5"][data-tr-i="0"]')
        page.wait_for_timeout(200)
        assert_katex_clean(page, "#modal-body")
        page.fill("#ch-dian-inp", "34.6")
        page.select_option("#ch-bundle-fix", "ok")
        page.click("#btn-challenge-submit")
        page.wait_for_timeout(200)
        assert "Richtig" in page.locator("#stage2-feedback").inner_text()
        page.click("#btn-s2-done")
        page.wait_for_timeout(150)

        # Close training modal cleanly
        page.click("#btn-train-close")
        page.wait_for_timeout(150)

        # 2. Start a Hot-Seat 2-player game -> Quick-Start Guide opens automatically
        page.click("#btn-start-game")
        page.wait_for_timeout(300)
        assert page.locator("#screen-game").is_visible()
        assert page.locator("#modal-backdrop").is_visible()
        assert page.locator("#btn-guide-go").is_visible()
        assert_katex_clean(page, "#modal-body")

        # Check Quick-Start modal fits inside 1280x720 without scrolling
        guide_fit = page.evaluate("""() => {
            const box = document.getElementById('modal-box');
            const rect = box.getBoundingClientRect();
            return {
                scrollH: box.scrollHeight,
                clientH: box.clientHeight,
                rectH: rect.height
            };
        }""")
        assert guide_fit["scrollH"] <= guide_fit["clientH"] + 2, f"Quick-Start Guide overflows internally: {guide_fit}"
        assert guide_fit["rectH"] <= 700, f"Quick-Start Guide exceeds 700px height at 1280x720: {guide_fit}"
        page.screenshot(path=f"{ARTIFACT_DIR}/09_quickstart_guide.png")

        # Dismiss Quick-Start Guide and verify board layout
        page.click("#btn-guide-go")
        page.wait_for_timeout(200)
        assert not page.locator("#modal-backdrop").is_visible()
        overflow = page.evaluate("document.documentElement.scrollHeight > window.innerHeight")
        assert not overflow, "Main screen overflows vertically at 1280x720!"
        page.screenshot(path=f"{ARTIFACT_DIR}/02_board_gameplay.png")

        # Test topbar Anleitung button mid-game
        page.click("#btn-top-help")
        page.wait_for_timeout(180)
        assert page.locator("#drawer-backdrop").is_visible()
        assert page.locator("#btn-guide-go").is_visible()
        page.click("#btn-guide-go")
        page.wait_for_timeout(150)
        assert not page.locator("#drawer-backdrop").is_visible()

        # Test tile click inspector
        page.evaluate("document.querySelector('#board-canvas').dispatchEvent(new MouseEvent('click', {clientX: 420, clientY: 640, bubbles: true}))")
        page.wait_for_timeout(200)
        if page.locator("#drawer-backdrop").is_visible():
            assert_katex_clean(page, "#drawer-body", require_katex=False)
            page.click("#btn-close-drawer")
            page.wait_for_timeout(150)

        # Test EC2 Handbook + Calculator open simultaneously
        page.click("#btn-top-book")
        page.wait_for_timeout(200)
        page.click('button[data-tab="hb-tab35"]')
        page.click("#btn-hb-calc")
        page.wait_for_timeout(200)
        assert_katex_clean(page, "#hb-tab35")
        page.screenshot(path=f"{ARTIFACT_DIR}/07_ec2_handbook_calc.png")
        page.click("#btn-close-calc")
        page.click("#btn-close-drawer")
        page.wait_for_timeout(150)

        # Test Prüfmodus checkbox + KaTeX rendering
        page.click("#btn-top-review")
        page.wait_for_timeout(200)
        assert page.locator(".rv-chk").count() > 40
        assert_katex_clean(page, "#drawer-body")
        page.locator(".rv-chk").first.check()
        page.click("#btn-close-drawer")
        page.wait_for_timeout(150)

        # Test manual center toggle (Skyline <-> Zoom-Cam) via real click coordinates
        assert page.evaluate("window.BETONOPOLY_UI.getRenderer().getCenterMode()") == "skyline"
        page.evaluate("""() => {
            const c = document.getElementById('board-canvas');
            const rect = c.getBoundingClientRect();
            const r = window.BETONOPOLY_UI.getRenderer().centerHitRects.toggle;
            const cx = rect.left + ((r.x + r.w / 2) / c.width) * rect.width;
            const cy = rect.top + ((r.y + r.h / 2) / c.height) * rect.height;
            c.dispatchEvent(new MouseEvent('click', { clientX: cx, clientY: cy, bubbles: true }));
        }""")
        page.wait_for_timeout(120)
        assert page.evaluate("window.BETONOPOLY_UI.getRenderer().getCenterMode()") == "cam"
        page.evaluate("""() => {
            const c = document.getElementById('board-canvas');
            const rect = c.getBoundingClientRect();
            const r = window.BETONOPOLY_UI.getRenderer().centerHitRects.toggle;
            const cx = rect.left + ((r.x + r.w / 2) / c.width) * rect.width;
            const cy = rect.top + ((r.y + r.h / 2) / c.height) * rect.height;
            c.dispatchEvent(new MouseEvent('click', { clientX: cx, clientY: cy, bubbles: true }));
        }""")
        page.wait_for_timeout(120)
        assert page.evaluate("window.BETONOPOLY_UI.getRenderer().getCenterMode()") == "skyline"

        # Seed Player 0 without step-mod tool so Smart Auto-Lauf runs onto Tile 2 (TUHH-Ereignis)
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

        # Wait for Smart Auto-Lauf to start moving and verify 2.4x Zoom Follow-Cam
        page.wait_for_function("() => window.BETONOPOLY_UI.getEngine().getState().phase === 'moving'", timeout=3000)
        page.wait_for_timeout(180)
        assert page.evaluate("window.BETONOPOLY_UI.getRenderer().getCenterMode()") == "cam"
        page.screenshot(path=f"{ARTIFACT_DIR}/12_zoom_follow_cam.png")

        # Wait for Tile 2 arrival modal
        page.wait_for_selector("#modal-backdrop:not(.hidden)", timeout=3000)
        assert page.locator("#modal-backdrop").is_visible()
        page.screenshot(path=f"{ARTIFACT_DIR}/03_tuhh_event_card.png")
        if page.locator("#btn-ev-rescue").is_visible():
            page.click("#btn-ev-rescue")
            page.wait_for_timeout(150)
            assert_katex_clean(page, "#modal-body", require_katex=False)
            page.locator(".choice-btn").first.click()
            page.wait_for_timeout(150)
            assert_katex_clean(page, "#task-feedback-area", require_katex=False)
            page.click("#btn-fb-continue")
        elif page.locator("#btn-ev-apply").is_visible():
            page.click("#btn-ev-apply")
        page.wait_for_timeout(250)

        # Test Victory & 5-Topic Debriefing screen with guaranteed KaTeX mistake formula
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
            eng.finishGame('3 fertige Großbaustellen (Stufe 3) abgeschlossen!');
        }""")
        page.wait_for_timeout(450)
        assert page.locator("#victory-podium-canvas").is_visible()
        assert_katex_clean(page, "#modal-body")
        page.screenshot(path=f"{ARTIFACT_DIR}/08_victory_debriefing.png")

        # Test 1440x900 viewport, skip-intro persistence, tool-pause, Spacebar & Solo vs AI mode
        page.set_viewport_size({"width": 1440, "height": 900})
        page.click("#btn-vic-menu")
        page.wait_for_timeout(200)
        page.click("#btn-title-help")
        page.wait_for_timeout(150)
        page.check("#chk-skip-intro")
        page.click("#btn-guide-go")
        page.wait_for_timeout(150)

        page.click('input[name="game-mode"][value="ai"]')
        page.click("#btn-start-game")
        page.wait_for_timeout(300)
        assert not page.locator("#btn-guide-go").is_visible(), "Quick-Start Guide should stay skipped when checkbox is set!"

        # Test tool-pause + Spacebar trigger: give human Player 0 feinvermessung tool
        page.evaluate("""() => {
            const eng = window.BETONOPOLY_UI.getEngine();
            eng.getCurrentPlayer().tools = ['feinvermessung'];
            eng.getState().nextForcedRoll = 3;
            window.BETONOPOLY_UI.getRenderer();
        }""")
        page.keyboard.press("Space")
        page.wait_for_function("() => window.BETONOPOLY_UI.getEngine().getState().phase === 'rolled'", timeout=2500)
        page.wait_for_timeout(700)
        # Because player has feinvermessung, Smart Auto-Lauf must stay paused in 'rolled'
        assert page.evaluate("window.BETONOPOLY_UI.getEngine().getState().phase") == "rolled", "Expected tool-pause to keep phase == 'rolled'"
        assert page.locator("#btn-execute-move").is_visible()
        page.keyboard.press("Space")
        page.wait_for_timeout(1600)

        # Clear skip flag and verify Solo-Bauleiter opens Quick-Start Guide again
        page.evaluate("localStorage.removeItem('betonopoly_skip_intro')")
        page.reload(wait_until="load")
        page.wait_for_timeout(200)
        page.click('input[name="game-mode"][value="solo"]')
        page.click("#btn-start-game")
        page.wait_for_timeout(300)
        assert page.locator("#btn-guide-go").is_visible(), "Quick-Start Guide should appear after clearing skip flag!"
        page.click("#btn-guide-go")
        page.wait_for_timeout(150)
        assert page.locator("#screen-game").is_visible()

        browser.close()

    if errors:
        print("BROWSER ERRORS DETECTED:")
        for e in errors:
            print(" -", e)
        raise SystemExit(1)
    print("PASS: Alle Browser-, KaTeX-, Kurzanleitungs-, Challenge-, Modi-, 1280x720- und 1440x900-Tests ohne Fehler bestanden!")


if __name__ == "__main__":
    run()

