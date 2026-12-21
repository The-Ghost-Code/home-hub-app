import { readKitchen, dayKey, shift } from "../shared/kitchen.js";
export function sample() {
  const today = dayKey();
  const recipes = [
    [
      "Lemon chicken bowls",
      [
        "2 cups cooked rice",
        "4 cooked chicken breasts",
        "1 lemon",
        "1 cup cherry tomatoes",
        "2 cups baby spinach",
      ],
      "Slice the cooked chicken. Divide warm rice and spinach between bowls. Top with chicken, halved tomatoes and fresh lemon juice.",
      20,
    ],
    [
      "Berry oatmeal",
      ["2 cups rolled oats", "4 cups water", "1 cup blueberries"],
      "Simmer oats in water according to package directions. Top with berries.",
      12,
    ],
    [
      "Garden wraps",
      ["4 wraps", "2 cucumbers", "1 avocado", "1 cup lettuce"],
      "Slice the vegetables. Mash avocado onto each wrap, layer with vegetables and roll.",
      10,
    ],
    [
      "Tomato rice soup",
      ["4 cups tomato soup", "2 cups cooked rice"],
      "Warm the soup, stir in cooked rice and heat through.",
      15,
    ],
    [
      "Peach smoothies",
      ["4 peaches", "2 cups ice", "1 cup water"],
      "Pit and slice the peaches. Blend with ice and water until smooth.",
      5,
    ],
    [
      "Herbed potatoes",
      ["4 cooked potatoes", "2 tbsp olive oil", "1 bunch parsley"],
      "Cube warm potatoes and toss with olive oil and chopped parsley.",
      10,
    ],
  ].map(([title, items, steps, time], i) => ({
    id: "r" + i,
    title,
    items,
    steps,
    time,
    serves: 4,
  }));
  const plan = [];
  for (let n = -6; n <= 6; n++)
    for (const [i, slot] of ["Breakfast", "Lunch", "Dinner"].entries())
      plan.push({
        id: "p" + plan.length,
        day: shift(today, n),
        slot,
        recipe:
          "r" +
          [
            [1, 4],
            [2, 3],
            [0, 5, 3],
          ][i][Math.abs(n) % [2, 2, 3][i]],
      });
  return readKitchen({
    active: 0,
    lists: [
      {
        name: "Groceries",
        items: [
          "Blueberries",
          "Baby spinach",
          "Lemons",
          "Chicken breasts",
          "Jasmine rice",
          "Avocados",
          "Olive oil",
        ].map((name, i) => ({
          name,
          done: i === 2 || i === 6,
          store: i < 3 ? "Fred Meyer" : "Costco",
        })),
      },
    ],
    recipes,
    plan,
  });
}
