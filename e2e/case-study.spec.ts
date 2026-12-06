import { expect, type Page, test } from "@playwright/test";

// These run against the real content in Sanity, like the project modal tests: Learn Plus has a
// case study, and the Designer Portfolio project (Infiniwave) will never get one.

const CASE_STUDY_PATH = "/case-studies/learn-plus-strapi-to-payload";

// Opens a project's modal by the title at the start of its card and returns it, checked to be visible
const openProject = async (page: Page, title: RegExp) => {
  await page.getByRole("button", { name: title }).click();

  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();

  return dialog;
};

test.describe("case study", () => {
  test("opens from the project modal", async ({ page }) => {
    await page.goto("/");
    const dialog = await openProject(page, /^Learn Plus/);

    await dialog.getByRole("link", { name: "Read case study" }).click();

    await expect(page).toHaveURL(CASE_STUDY_PATH);
    // Next keeps the home page in the DOM, hidden, for an instant Back, so only the visible
    // heading counts here
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      /Keeping an NGO website free to run/
    );
  });

  // Next keeps the home page hidden with its state while the article is shown, so a modal left
  // open would reappear on the way back. The button closes it before leaving.
  test("comes back to the home page without the modal (browser Back)", async ({ page }) => {
    await page.goto("/");
    const dialog = await openProject(page, /^Learn Plus/);
    await dialog.getByRole("link", { name: "Read case study" }).click();
    await expect(page).toHaveURL(CASE_STUDY_PATH);

    await page.goBack();

    await expect(page).toHaveURL("/");
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });

  test("comes back to the home page without the modal (Home link)", async ({ page, isMobile }) => {
    // On mobile the nav links are inside the menu sheet; the Back test above covers mobile
    test.skip(isMobile, "desktop navigation only");

    await page.goto("/");
    const dialog = await openProject(page, /^Learn Plus/);
    await dialog.getByRole("link", { name: "Read case study" }).click();
    await expect(page).toHaveURL(CASE_STUDY_PATH);

    await page.getByRole("navigation").getByRole("link", { name: "Home" }).click();

    await expect(page).toHaveURL("/#hero");
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });

  test("has no case study button for a project without one", async ({ page }) => {
    await page.goto("/");
    const dialog = await openProject(page, /^Designer Portfolio Landing Page/);

    await expect(dialog.getByRole("link", { name: "GitHub" })).toBeVisible();
    await expect(dialog.getByRole("link", { name: "Read case study" })).toHaveCount(0);
  });

  test("answers a malformed slug with 404 on the first request", async ({ page }) => {
    // Rejected by the proxy before the page runs, so the status is 404 right away instead of a
    // streamed 200 with noindex
    const response = await page.goto("/case-studies/Learn-Plus");

    expect(response?.status()).toBe(404);
    await expect(page.getByText("This page doesn't exist.")).toBeVisible();
  });
});
