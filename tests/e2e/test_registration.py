"""A new visitor creates an account with email and password."""

from uuid import uuid4

from playwright.sync_api import Page, expect

from tests.e2e.support import SEEDED_STORY

PASSWORD = "new-user-password-123"


def test_new_account_lands_in_the_app(page: Page):
    # A unique address every run, so this test never depends on an earlier one.
    email = f"e2e+{uuid4().hex[:8]}@vnaana.test"

    page.goto("/#sign-up")
    page.get_by_label("First name").fill("Test")
    page.get_by_label("Last name").fill("User")
    page.get_by_label("Email").fill(email)
    page.get_by_label("Password", exact=True).fill(PASSWORD)
    page.get_by_label("Repeat password").fill(PASSWORD)
    # The language starts empty and has to be chosen before the form submits.
    page.get_by_label("Language").select_option("en")
    page.get_by_role("button", name="Create account", exact=True).click()

    # Consent isn't part of the form any more: onboarding asks it first.
    consent = page.get_by_role("dialog", name="Personalise your news?")
    expect(consent).to_be_visible()
    consent.get_by_role("button", name="Accept", exact=True).click()

    topics = page.get_by_role("dialog", name="What news do you want?")
    expect(topics).to_be_visible()
    topics.get_by_role("button", name="Skip for now").click()

    expect(topics).to_be_hidden()
    expect(page.get_by_role("article", name=SEEDED_STORY)).to_have_count(5)
