import { test, expect } from "@playwright/test";

test("family apps keep companion launches separate from imports", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Family apps" }).click();
  await expect(
    page.getByRole("heading", { name: "Family apps" }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "Games" })).toBeVisible();
  for (const [name, url] of [
    ["My Kitchen", "/kitchen/"],
    ["My Fitness", "/fitness/"],
    ["Dribble Quest", "https://dribble-quest-family.gauzydart9.chatgpt.site/"],
  ]) {
    const link = page.getByRole("link", { name: `Open ${name} in a new tab` });
    await expect(link).toHaveAttribute("href", url);
    await expect(link).toHaveAttribute("target", "_blank");
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390,
  );
  await page.getByRole("button", { name: "Today", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Today at home" }),
  ).toBeVisible();
});

test("Kitchen and HomeHub share live shopping changes", async ({
  page,
  context,
}) => {
  await page.goto("/");
  const kitchen = await context.newPage();
  await kitchen.goto("/kitchen/");
  await expect(page.getByText("Kitchen connected")).toBeVisible();
  await kitchen
    .getByRole("button", { name: "Shopping list", exact: true })
    .click();
  await kitchen.getByLabel("Add an item", { exact: true }).fill("2 peaches");
  await kitchen.getByLabel("Add an item", { exact: true }).press("Enter");
  await expect(page.getByRole("button", { name: "2 peaches" })).toBeVisible();
  await page.getByRole("button", { name: "2 peaches" }).click();
  await expect(
    kitchen.getByRole("checkbox", { name: "2 peaches" }),
  ).toBeChecked();
  await kitchen.getByRole("checkbox", { name: "2 peaches" }).uncheck();
  await expect(page.getByRole("button", { name: "2 peaches" })).toBeVisible();
  await page.getByRole("button", { name: "Shopping", exact: true }).click();
  await page.getByRole("button", { name: "Add item" }).click();
  await page.getByLabel("Item", { exact: true }).fill("1 lime");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Add item" })
    .click();
  await expect(kitchen.getByRole("checkbox", { name: "1 lime" })).toBeVisible();
  await kitchen.getByRole("button", { name: "Recipes", exact: true }).click();
  await kitchen
    .getByRole("button", { name: "Add to favorites", exact: true })
    .first()
    .click();
  await page.getByRole("button", { name: "Today", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Favorite meals" }),
  ).toBeVisible();
});

test("Today shows the schedule count without projecting personal fitness history", async ({
  page,
  context,
}) => {
  await page.goto("/");
  const fitness = await context.newPage();
  await fitness.goto("/fitness/");
  await fitness.evaluate(() => {
    const date = new Date();
    const day = [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, "0"),
      String(date.getDate()).padStart(2, "0"),
    ].join("-");
    localStorage.setItem(
      "miletracker-v1",
      JSON.stringify({
        schedule: [{ date: day, name: "Private routine" }],
        weights: [{ weight: 150 }],
      }),
    );
  });
  await expect(
    page.getByRole("heading", { name: "Today’s workouts" }),
  ).toBeVisible();
  await expect(page.getByText("1 scheduled workout")).toBeVisible();
  await expect(page.getByText("Private routine")).toHaveCount(0);
  await expect(
    page.getByRole("link", { name: "Open Dribble Quest in a new tab" }),
  ).toBeVisible();
});

test("wall dashboard fits a 1024 by 600 viewport horizontally", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1024, height: 600 });
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Today at home" }),
  ).toBeVisible();
  await expect(page.getByText("No workouts scheduled today")).toBeVisible();
  for (const name of ["Today’s workouts", "Games"]) {
    const heading = page.getByRole("heading", { name, exact: true });
    await expect(heading).toBeInViewport();
  }
  await expect(
    page.getByRole("link", { name: "Open My Fitness in a new tab" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Open Dribble Quest in a new tab" }),
  ).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    1024,
  );
  await page.screenshot({
    path: "test-results/wall-preview.png",
    fullPage: true,
  });
});
test("shopping edits persist after an offline reload", async ({
  page,
  context,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Today at home" }),
  ).toBeVisible();
  await page
    .getByRole("navigation")
    .getByRole("button", { name: "Shopping" })
    .click();
  await page.getByRole("button", { name: "Add item" }).click();
  await page.getByLabel("Item", { exact: true }).fill("2 apples");
  await page.getByLabel("Store", { exact: true }).fill("Market");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Add item" })
    .click();
  const item = page.getByRole("button", { name: "2 apples" });
  await item.click();
  await expect(item).toHaveAttribute("aria-pressed", "true");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller)
      await new Promise((r) =>
        navigator.serviceWorker.addEventListener("controllerchange", r, {
          once: true,
        }),
      );
  });
  await context.setOffline(true);
  await page.reload();
  await page
    .getByRole("navigation")
    .getByRole("button", { name: "Shopping" })
    .click();
  await expect(item).toHaveAttribute("aria-pressed", "true");
});
test("phone layout and reviewed backup import flow", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Today at home" }),
  ).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390,
  );
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByLabel("Choose a Kitchen backup").setInputFiles({
    name: "fixture.json",
    mimeType: "application/json",
    buffer: Buffer.from(
      JSON.stringify({
        active: 0,
        lists: [{ name: "Market", items: [] }],
        recipes: [
          {
            id: "apple",
            title: "Baked apples",
            items: ["3 apples"],
            steps: "Bake until tender.",
          },
        ],
      }),
    ),
  });
  await expect(page.getByRole("dialog")).toContainText("1 recipes");
  await page.getByRole("button", { name: "Import backup" }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "Kitchen backup imported" }),
  ).toBeVisible();
  await page
    .getByRole("navigation")
    .getByRole("button", { name: "Recipes" })
    .click();
  await page.getByRole("button", { name: "View recipe" }).click();
  await expect(page.getByRole("dialog")).toContainText("3 apples");
  await page.keyboard.press("Escape");
  await page
    .getByRole("navigation")
    .getByRole("button", { name: "Meal plan" })
    .click();
  await page.getByRole("button", { name: "Plan a meal" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Save" }).click();
  await expect(
    page.getByRole("button", { name: "Baked apples", exact: true }),
  ).toBeVisible();
});
