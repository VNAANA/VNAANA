
import os
import sys
from playwright.sync_api import sync_playwright, TimeoutError as PlaywrightTimeoutError


FRONTEND_URL = os.getenv(
    "K6_FRONTEND_URL",
    "http://localhost:5173",
)

EMAIL = os.environ["K6_TEST_EMAIL"]
PASSWORD = os.environ["K6_TEST_PASSWORD"]


def main():
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(headless=True)
        page = browser.new_page()

        try:
            page.goto(
                f"{FRONTEND_URL}/#login",
                wait_until="domcontentloaded",
                timeout=60000,
            )

            page.locator("#login-email").wait_for(
                state="visible",
                timeout=30000,
            )

            page.locator("#login-email").fill(EMAIL)
            page.locator("#login-password").fill(PASSWORD)

            page.locator('button[type="submit"]').click()

            # Wait for Supabase to persist the authenticated session.
            page.wait_for_function(
                """
                () => {
                    for (let i = 0; i < localStorage.length; i++) {
                        const key = localStorage.key(i);

                        if (!key || !key.endsWith("-auth-token")) {
                            continue;
                        }

                        try {
                            const session = JSON.parse(
                                localStorage.getItem(key)
                            );

                            if (session?.access_token) {
                                return true;
                            }
                        } catch {
                            // Ignore unrelated storage entries.
                        }
                    }

                    return false;
                }
                """,
                timeout=60000,
            )

            token = page.evaluate(
                """
                () => {
                    for (let i = 0; i < localStorage.length; i++) {
                        const key = localStorage.key(i);

                        if (!key || !key.endsWith("-auth-token")) {
                            continue;
                        }

                        try {
                            const session = JSON.parse(
                                localStorage.getItem(key)
                            );

                            if (session?.access_token) {
                                return session.access_token;
                            }
                        } catch {
                            // Ignore unrelated storage entries.
                        }
                    }

                    return null;
                }
                """
            )

            if not token:
                raise RuntimeError("Could not retrieve Supabase access token.")

            # stdout is reserved for the token consumed by the workflow.
            print(token)

        except PlaywrightTimeoutError:
            notices = page.locator('[role="status"]').all_text_contents()
            print(
                f"Login timed out. Page status messages: {notices}",
                file=sys.stderr,
            )
            raise

        finally:
            browser.close()


if __name__ == "__main__":
    main()
