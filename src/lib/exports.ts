import { jsPDF } from "jspdf";
import { t as tr } from "i18next";
import { getLocale } from "@/lib/i18n";

interface MealRow {
  date: string;
  food_name: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  input_method: string;
}

export function exportCSV(meals: MealRow[], filename = "davesnap-export.csv") {
  const header = tr("Date,Meal Name,Calories,Protein (g),Carbs (g),Fat (g),Input Method");
  const rows = meals.map(
    (m) => `${m.date},"${m.food_name}",${m.calories},${m.protein_g},${m.carbs_g},${m.fat_g},${m.input_method}`
  );
  const csv = [header, ...rows].join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportPDF(meals: MealRow[], filename = "davesnap-report.pdf") {
  const doc = new jsPDF();
  
  doc.setFontSize(20);
  doc.setTextColor(14, 165, 233);
  doc.text(tr("DaveSnap Report"), 20, 20);
  
  doc.setFontSize(10);
  doc.setTextColor(100);
  doc.text(`${tr("Generated")}: ${new Date().toLocaleDateString(getLocale())}`, 20, 28);
  doc.text(`${tr("Total meals")}: ${meals.length}`, 20, 34);
  
  const totalCal = meals.reduce((s, m) => s + m.calories, 0);
  doc.text(`${tr("Total calories")}: ${totalCal} kcal`, 20, 40);
  
  // Table header
  let y = 52;
  doc.setFontSize(8);
  doc.setTextColor(50);
  doc.text(tr("Date"), 20, y);
  doc.text(tr("Meal"), 50, y);
  doc.text(tr("Cal"), 120, y);
  doc.text(tr("P(g)"), 140, y);
  doc.text(tr("C(g)"), 155, y);
  doc.text(tr("F(g)"), 170, y);
  doc.text(tr("Method"), 185, y);
  
  y += 4;
  doc.setDrawColor(200);
  doc.line(20, y, 200, y);
  y += 4;
  
  doc.setTextColor(30);
  for (const m of meals) {
    if (y > 280) {
      doc.addPage();
      y = 20;
    }
    doc.text(m.date.slice(5), 20, y);
    doc.text(m.food_name.slice(0, 30), 50, y);
    doc.text(String(m.calories), 120, y);
    doc.text(String(m.protein_g), 140, y);
    doc.text(String(m.carbs_g), 155, y);
    doc.text(String(m.fat_g), 170, y);
    doc.text(tr(m.input_method || "photo"), 185, y);
    y += 6;
  }
  
  doc.save(filename);
}
