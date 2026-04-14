// Mifflin-St Jeor equation for BMR
export function calculateBMR(
  weight_kg: number,
  height_cm: number,
  age: number,
  gender: string
): number {
  if (gender === "female") {
    return 10 * weight_kg + 6.25 * height_cm - 5 * age - 161;
  }
  return 10 * weight_kg + 6.25 * height_cm - 5 * age + 5;
}

const activityMultipliers: Record<string, number> = {
  sedentary: 1.2,
  lightly_active: 1.375,
  very_active: 1.725,
};

const goalAdjustments: Record<string, number> = {
  lose: -500,
  maintain: 0,
  gain: 300,
};

export function calculateDailyGoal(
  weight_kg: number,
  height_cm: number,
  age: number,
  gender: string,
  activity_level: string,
  goal: string
): number {
  const bmr = calculateBMR(weight_kg, height_cm, age, gender);
  const multiplier = activityMultipliers[activity_level] || 1.375;
  const adjustment = goalAdjustments[goal] || 0;
  return Math.round(bmr * multiplier + adjustment);
}
