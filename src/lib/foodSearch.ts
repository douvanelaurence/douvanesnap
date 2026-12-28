import { t } from "i18next";

const normalize = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

// Search both the original catalogue and the words displayed in the selected language.
export function matchesFoodSearch(food: { name: string; localName: string; region?: string; ingredients?: string[] }, search: string) {
  const query = normalize(search.trim());
  if (!query) return true;
  const descriptions = [food.name, food.region ?? "", ...(food.ingredients ?? [])];
  return [food.localName, ...descriptions, ...descriptions.map(value => t(value))]
    .some(value => normalize(value).includes(query));
}