import { describe, expect, it } from "vitest";
import i18n from "@/lib/i18n";
import { matchesFoodSearch } from "@/lib/foodSearch";

describe("food search follows the app language", () => {
  const food = { name: "Bitter Leaf Stew", localName: "Ndolé", ingredients: ["Peanuts"] };

  it("finds the French words displayed for a food", async () => {
    await i18n.changeLanguage("fr");
    expect(matchesFoodSearch(food, "arachides")).toBe(true);
    expect(matchesFoodSearch(food, "ragout")).toBe(true);
    expect(matchesFoodSearch(food, "fish")).toBe(false);
  });

  it("keeps traditional names searchable in either language", async () => {
    await i18n.changeLanguage("en");
    expect(matchesFoodSearch(food, "ndole")).toBe(true);
    expect(matchesFoodSearch(food, "peanuts")).toBe(true);
    expect(food.localName).toBe("Ndolé");
  });
});