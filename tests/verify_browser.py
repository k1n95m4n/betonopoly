#!/usr/bin/env python3
import os
from playwright.sync_api import sync_playwright

ARTIFACT_DIR = "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/e8583546-4cb8-4dd6-8ddc-2f1e207dfc12/screenshots"
os.makedirs(ARTIFACT_DIR, exist_ok=True)
URL = "file:///home/antigravity/k1n95m4n/betonopoly/index.html"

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

        # Test EC2 Handbook & Review Mode from title screen
        page.click("#btn-title-handbook")
        page.wait_for_timeout(200)
        assert page.locator("#drawer-backdrop").is_visible()
        page.click('button[data-tab="hb-tab35"]')
        page.wait_for_timeout(150)
        page.click("#btn-close-drawer")
        page.wait_for_timeout(150)

        # Test Training menu & all 5 interactive Stage-2 challenges
        page.click("#btn-title-training")
        page.wait_for_timeout(200)

        # D1 Verbund-Werkstatt (Scenario 1: h=700, 140mm under OK -> mäßig, f_bd = 2.13)
        page.click('button[data-tr-d="d1"][data-tr-i="0"]')
        page.wait_for_timeout(250)
        page.screenshot(path=f"{ARTIFACT_DIR}/04_challenge_verbund.png")
        page.click('button[data-zone="moderate"]')
        page.eval_on_selector("#ch-fbd-range", "el => { el.value = 2.13; el.dispatchEvent(new Event('input')); }")
        page.click("#btn-challenge-submit")
        page.wait_for_timeout(200)
        assert "Perfekt" in page.locator("#stage2-feedback").inner_text()
        page.click("#btn-s2-done")
        page.wait_for_timeout(150)

        # D2 Verankerungs-Schmiede (Scenario 2: Druckstab trap -> test error animation first, then straight!)
        page.click('button[data-tr-d="d2"][data-tr-i="1"]')
        page.wait_for_timeout(200)
        page.click('button[data-form="hook90"]')
        page.click("#btn-challenge-submit")
        page.wait_for_timeout(250)
        assert "unzulässig" in page.locator("#stage2-feedback").inner_text()
        page.screenshot(path=f"{ARTIFACT_DIR}/05_challenge_verankerung_damage.png")
        page.click("#btn-s2-retry")
        page.wait_for_timeout(200)
        page.click('button[data-form="straight"]')
        page.eval_on_selector("#ch-lbd-range", "el => { el.value = 807; el.dispatchEvent(new Event('input')); }")
        page.click("#btn-challenge-submit")
        page.wait_for_timeout(200)
        assert "Normgerecht" in page.locator("#stage2-feedback").inner_text()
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

        # D4 Stoß-Baustelle (Scenario 1: 4xØ20 C30/37 staggered -> alpha6=1.4, l0=1001, transverse=true)
        page.click('button[data-tr-d="d4"][data-tr-i="0"]')
        page.wait_for_timeout(250)
        page.eval_on_selector("#ch-l0-range", "el => { el.value = 1001; el.dispatchEvent(new Event('input')); }")
        page.check("#ch-trans-st")
        page.screenshot(path=f"{ARTIFACT_DIR}/06_challenge_stoss.png")
        page.click("#btn-challenge-submit")
        page.wait_for_timeout(200)
        assert "perfekt ausgebildet" in page.locator("#stage2-feedback").inner_text()
        page.click("#btn-s2-done")
        page.wait_for_timeout(150)

        # D5 Sonderstoß-Prüfstand (Scenario 1: Stabbündel)
        page.click('button[data-tr-d="d5"][data-tr-i="0"]')
        page.wait_for_timeout(200)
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

        # 2. Start a Hot-Seat 2-player game
        page.click("#btn-start-game")
        page.wait_for_timeout(450)
        assert page.locator("#screen-game").is_visible()
        # Check no vertical scroll overflow on 1280x720
        overflow = page.evaluate("document.documentElement.scrollHeight > window.innerHeight")
        assert not overflow, "Main screen overflows vertically at 1280x720!"
        page.screenshot(path=f"{ARTIFACT_DIR}/02_board_gameplay.png")

        # Test tile click inspector
        page.evaluate("document.querySelector('#board-canvas').dispatchEvent(new MouseEvent('click', {clientX: 420, clientY: 640, bubbles: true}))")
        page.wait_for_timeout(200)
        if page.locator("#drawer-backdrop").is_visible():
            page.click("#btn-close-drawer")
            page.wait_for_timeout(150)

        # Test EC2 Handbook + Calculator open simultaneously
        page.click("#btn-top-book")
        page.wait_for_timeout(200)
        page.click('button[data-tab="hb-tab35"]')
        page.click("#btn-hb-calc")
        page.wait_for_timeout(200)
        page.screenshot(path=f"{ARTIFACT_DIR}/07_ec2_handbook_calc.png")
        page.click("#btn-close-calc")
        page.click("#btn-close-drawer")
        page.wait_for_timeout(150)

        # Test Prüfmodus checkbox
        page.click("#btn-top-review")
        page.wait_for_timeout(200)
        assert page.locator(".rv-chk").count() > 40
        page.locator(".rv-chk").first.check()
        page.click("#btn-close-drawer")
        page.wait_for_timeout(150)

        # Trigger deterministic roll onto Tile 2 (TUHH-Ereignis) to capture TUHH event card + rescue option!
        page.click("#btn-roll-dice")
        page.wait_for_timeout(150)
        page.evaluate("""() => {
            const eng = window.BETONOPOLY_UI.getEngine();
            const st = eng.getState();
            st.pendingSteps = 2;
            const p = eng.getCurrentPlayer();
            st.sites[1].ownerId = 0; st.sites[1].level = 3;
            st.sites[3].ownerId = 0; st.sites[3].level = 2;
            p.stats.answered = 6; p.stats.correct = 5;
            p.stats.byDistrict.d1 = {answered:2, correct:2};
            p.stats.byDistrict.d2 = {answered:2, correct:1};
            p.stats.byDistrict.d4 = {answered:2, correct:2};
            // Put a rescuable TUHH card on top of deck for testing rescue flow
            const idx = st.tuhhDeck.findIndex(c => c.rescuable);
            if (idx > -1) {
                const c = st.tuhhDeck.splice(idx, 1)[0];
                st.tuhhDeck.push(c);
            }
        }""")
        page.click("#btn-execute-move")
        page.wait_for_timeout(750)
        assert page.locator("#modal-backdrop").is_visible()
        page.screenshot(path=f"{ARTIFACT_DIR}/03_tuhh_event_card.png")
        # Resolve via rescue question or direct button
        if page.locator("#btn-ev-rescue").is_visible():
            page.click("#btn-ev-rescue")
            page.wait_for_timeout(150)
            page.locator(".choice-btn").first.click()
            page.wait_for_timeout(150)
            page.click("#btn-fb-continue")
        elif page.locator("#btn-ev-apply").is_visible():
            page.click("#btn-ev-apply")
        page.wait_for_timeout(250)

        # Test Victory & 5-Topic Debriefing screen
        page.evaluate("""() => {
            const eng = window.BETONOPOLY_UI.getEngine();
            eng.finishGame('3 fertige Großbaustellen (Stufe 3) abgeschlossen!');
        }""")
        page.wait_for_timeout(450)
        assert page.locator("#victory-podium-canvas").is_visible()
        page.screenshot(path=f"{ARTIFACT_DIR}/08_victory_debriefing.png")

        # Test 1440x900 viewport & Solo vs AI mode
        page.set_viewport_size({"width": 1440, "height": 900})
        page.click("#btn-vic-menu")
        page.wait_for_timeout(200)
        page.click('input[name="game-mode"][value="ai"]')
        page.click("#btn-start-game")
        page.wait_for_timeout(350)
        page.click("#btn-roll-dice")
        page.wait_for_timeout(150)
        page.click("#btn-execute-move")
        page.wait_for_timeout(1400)
        # Verify Solo-Bauleiter mode starts cleanly
        page.reload(wait_until="load")
        page.click('input[name="game-mode"][value="solo"]')
        page.click("#btn-start-game")
        page.wait_for_timeout(350)
        assert page.locator("#screen-game").is_visible()

        browser.close()

    if errors:
        print("BROWSER ERRORS DETECTED:")
        for e in errors:
            print(" -", e)
        raise SystemExit(1)
    print("PASS: Alle Browser-, Challenge-, Modi-, 1280x720- und 1440x900-Tests ohne Konsolenfehler bestanden!")

if __name__ == "__main__":
    run()
