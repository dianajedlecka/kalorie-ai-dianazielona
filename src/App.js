import React, { useEffect, useState } from "react";

const MEALS = ["Śniadanie", "Obiad", "Podwieczorek", "Kolacja"];

export default function App() {
  const [mode, setMode] = useState("photo");
  const [mealType, setMealType] = useState("Śniadanie");
  const [portion, setPortion] = useState("Średnia porcja");
  const [gramsText, setGramsText] = useState("");
  const [manualText, setManualText] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [loading, setLoading] = useState(false);
  const [meals, setMeals] = useState([]);

  useEffect(() => {
    const saved = localStorage.getItem("calorieMealsPro");
    if (saved) setMeals(JSON.parse(saved));
  }, []);

  useEffect(() => {
    localStorage.setItem("calorieMealsPro", JSON.stringify(meals));
  }, [meals]);

  function handleImage(e) {
    const file = e.target.files[0];
    if (!file) return;
    setImageFile(file);
    setPreview(URL.createObjectURL(file));
  }

  function toBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  async function analyzeMeal() {
    if (mode === "photo" && !imageFile) {
      alert("Dodaj zdjęcie potrawy.");
      return;
    }

    if (mode === "manual" && manualText.trim() === "") {
      alert("Wpisz produkty do policzenia.");
      return;
    }

    setLoading(true);

    try {
      const image = imageFile ? await toBase64(imageFile) : null;

      const response = await fetch("/api/analyze-food", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image, mode, manualText, portion, gramsText }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Nie udało się policzyć kalorii.");
      }

      const newMeal = {
        id: Date.now(),
        date: new Date().toISOString(),
        mealType,
        portion,
        gramsText,
        image: preview,
        name: data.name || "Posiłek",
        description: data.description || "",
        ingredients: data.ingredients || [],
        kcal: Number(data.kcal || 0),
        range: data.range || "",
        note: data.note || "Wynik jest szacunkowy.",
      };

      setMeals([newMeal, ...meals]);
      setImageFile(null);
      setPreview("");
      setManualText("");
      setGramsText("");
    } catch (error) {
      alert("Błąd: " + error.message);
    } finally {
      setLoading(false);
    }
  }

  function deleteMeal(id) {
    setMeals(meals.filter((meal) => meal.id !== id));
  }

  function clearAll() {
    if (window.confirm("Usunąć wszystkie zapisane posiłki?")) {
      setMeals([]);
    }
  }

  const today = new Date().toDateString();

  const todayMeals = meals.filter(
    (meal) => new Date(meal.date).toDateString() === today
  );

  const daySum = todayMeals.reduce((sum, meal) => sum + meal.kcal, 0);

  const weekStart = new Date();
  weekStart.setDate(weekStart.getDate() - 6);

  const weekMeals = meals.filter((meal) => new Date(meal.date) >= weekStart);
  const weekSum = weekMeals.reduce((sum, meal) => sum + meal.kcal, 0);

  return (
    <div style={styles.page}>
      <div style={styles.overlay}>
        <div style={styles.container}>
          <header style={styles.header}>
            <div>
              <h1 style={styles.title}>🥗 Calorie Foto AI</h1>
              <p style={styles.subtitle}>
                Dodaj zdjęcie potrawy albo wpisz produkty ręcznie. Aplikacja rozpozna składniki, gramaturę i zsumuje kalorie.
              </p>
            </div>

            <div style={styles.stats}>
              <div style={styles.statDark}>
                <span>Dzisiaj</span>
                <strong>{daySum} kcal</strong>
              </div>
              <div style={styles.statLight}>
                <span>7 dni</span>
                <strong>{weekSum} kcal</strong>
              </div>
            </div>
          </header>

          <section style={styles.card}>
            <h2 style={styles.sectionTitle}>Dodaj posiłek</h2>

            <div style={styles.tabs}>
              <button
                onClick={() => setMode("photo")}
                style={mode === "photo" ? styles.tabActive : styles.tab}
              >
                📷 Zdjęcie potrawy
              </button>

              <button
                onClick={() => setMode("manual")}
                style={mode === "manual" ? styles.tabActive : styles.tab}
              >
                ✍️ Policz ręcznie
              </button>
            </div>

            <select
              value={mealType}
              onChange={(e) => setMealType(e.target.value)}
              style={styles.input}
            >
              {MEALS.map((meal) => (
                <option key={meal}>{meal}</option>
              ))}
            </select>

            <select
              value={portion}
              onChange={(e) => setPortion(e.target.value)}
              style={styles.input}
            >
              <option>Mała porcja</option>
              <option>Średnia porcja</option>
              <option>Duża porcja</option>
              <option>Bardzo duża porcja</option>
            </select>

            <input
              value={gramsText}
              onChange={(e) => setGramsText(e.target.value)}
              placeholder="Ilość / gramatura, np. 2 ziemniaki, 150 g kurczaka"
              style={styles.input}
            />

            {mode === "photo" ? (
              <label style={styles.uploadBox}>
                {preview ? (
                  <img src={preview} alt="Podgląd potrawy" style={styles.preview} />
                ) : (
                  <div>
                    <div style={{ fontSize: 48 }}>🥦</div>
                    <strong>Dodaj zdjęcie potrawy</strong>
                    <p>AI rozpozna jedzenie i obliczy kalorie</p>
                  </div>
                )}

                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImage}
                  style={{ display: "none" }}
                />
              </label>
            ) : (
              <textarea
                value={manualText}
                onChange={(e) => setManualText(e.target.value)}
                placeholder="Np. garść sałaty, 2 pomidory, łyżka oliwy, 150 g kurczaka..."
                style={styles.textarea}
              />
            )}

            <button onClick={analyzeMeal} disabled={loading} style={styles.mainButton}>
              {loading ? "Liczenie kalorii..." : "Rozpoznaj / policz i dodaj"}
            </button>
          </section>

          <section style={styles.mealsGrid}>
            {MEALS.map((type) => {
              const list = todayMeals.filter((meal) => meal.mealType === type);
              const sum = list.reduce((acc, meal) => acc + meal.kcal, 0);

              return (
                <div key={type} style={styles.mealCard}>
                  <div style={styles.mealHeader}>
                    <h3>{type}</h3>
                    <strong>{sum} kcal</strong>
                  </div>

                  {list.length === 0 ? (
                    <p style={styles.empty}>Brak posiłków.</p>
                  ) : (
                    list.map((meal) => (
                      <div key={meal.id} style={styles.mealItem}>
                        {meal.image && (
                          <img src={meal.image} alt={meal.name} style={styles.thumb} />
                        )}

                        <div style={{ flex: 1 }}>
                          <strong>{meal.name}</strong>
                          <p style={styles.smallText}>{meal.description}</p>
                          <p style={styles.smallText}>
                            {meal.portion} • {meal.kcal} kcal
                          </p>

                          {meal.range && (
                            <p style={styles.smallText}>Zakres: {meal.range}</p>
                          )}

                          {meal.ingredients.length > 0 && (
                            <details>
                              <summary>Składniki</summary>
                              {meal.ingredients.map((ing, index) => (
                                <div key={index} style={styles.ingredient}>
                                  {ing.name} — {ing.amount} — {ing.kcal} kcal
                                </div>
                              ))}
                            </details>
                          )}
                        </div>

                        <button onClick={() => deleteMeal(meal.id)} style={styles.deleteButton}>
                          Usuń
                        </button>
                      </div>
                    ))
                  )}
                </div>
              );
            })}
          </section>

          <section style={styles.summary}>
            <h2>Podsumowanie</h2>
            <p><strong>Suma dnia:</strong> {daySum} kcal</p>
            <p><strong>Suma tygodnia:</strong> {weekSum} kcal</p>
            <button onClick={clearAll} style={styles.clearButton}>
              Wyczyść wszystko
            </button>
            <p style={styles.note}>
              Kalorie są szacunkowe. Dokładność rośnie, gdy wpiszesz ilość albo gramaturę.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    backgroundColor: "#dff5df",
    backgroundImage:
      "radial-gradient(circle at 20% 20%, rgba(46,125,50,0.18), transparent 25%), radial-gradient(circle at 80% 10%, rgba(102,187,106,0.2), transparent 25%), linear-gradient(45deg, rgba(76,175,80,0.12) 25%, transparent 25%), linear-gradient(-45deg, rgba(76,175,80,0.12) 25%, transparent 25%)",
    backgroundSize: "auto, auto, 42px 42px, 42px 42px",
    fontFamily: "Arial, sans-serif",
    color: "#102a12",
  },
  overlay: {
    minHeight: "100vh",
    background: "rgba(245,255,246,0.72)",
    padding: 20,
  },
  container: {
    maxWidth: 1150,
    margin: "0 auto",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    gap: 20,
    alignItems: "center",
    flexWrap: "wrap",
    marginBottom: 24,
  },
  title: {
    fontSize: 40,
    margin: "0 0 8px",
    color: "#1b5e20",
  },
  subtitle: {
    color: "#315c34",
    maxWidth: 680,
    lineHeight: 1.5,
  },
  stats: {
    display: "flex",
    gap: 12,
  },
  statDark: {
    background: "#1b5e20",
    color: "white",
    padding: 18,
    borderRadius: 20,
    minWidth: 125,
    textAlign: "center",
    boxShadow: "0 12px 30px rgba(27,94,32,0.25)",
  },
  statLight: {
    background: "#e8f5e9",
    color: "#1b5e20",
    padding: 18,
    borderRadius: 20,
    minWidth: 125,
    textAlign: "center",
    boxShadow: "0 12px 30px rgba(27,94,32,0.12)",
  },
  card: {
    background: "rgba(255,255,255,0.95)",
    padding: 24,
    borderRadius: 28,
    boxShadow: "0 18px 45px rgba(27,94,32,0.16)",
    marginBottom: 24,
    border: "1px solid rgba(46,125,50,0.15)",
  },
  sectionTitle: {
    marginTop: 0,
    color: "#1b5e20",
  },
  tabs: {
    display: "flex",
    gap: 10,
    marginBottom: 14,
  },
  tab: {
    flex: 1,
    padding: 14,
    borderRadius: 16,
    border: "1px solid #a5d6a7",
    background: "#f1f8e9",
    color: "#1b5e20",
    cursor: "pointer",
    fontWeight: "bold",
  },
  tabActive: {
    flex: 1,
    padding: 14,
    borderRadius: 16,
    border: "none",
    background: "#1b5e20",
    color: "white",
    cursor: "pointer",
    fontWeight: "bold",
  },
  input: {
    width: "100%",
    padding: 14,
    marginBottom: 12,
    borderRadius: 16,
    border: "1px solid #a5d6a7",
    fontSize: 16,
    boxSizing: "border-box",
    background: "#fbfff9",
  },
  uploadBox: {
    minHeight: 280,
    border: "2px dashed #66bb6a",
    borderRadius: 24,
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    textAlign: "center",
    color: "#2e7d32",
    cursor: "pointer",
    overflow: "hidden",
    marginBottom: 14,
    background: "#f1f8e9",
  },
  preview: {
    width: "100%",
    maxHeight: 360,
    objectFit: "contain",
  },
  textarea: {
    width: "100%",
    minHeight: 160,
    padding: 14,
    borderRadius: 16,
    border: "1px solid #a5d6a7",
    fontSize: 16,
    boxSizing: "border-box",
    marginBottom: 14,
    background: "#fbfff9",
  },
  mainButton: {
    width: "100%",
    padding: 16,
    border: "none",
    borderRadius: 16,
    background: "#1b5e20",
    color: "white",
    fontSize: 17,
    fontWeight: "bold",
    cursor: "pointer",
    boxShadow: "0 12px 28px rgba(27,94,32,0.22)",
  },
  mealsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
    gap: 18,
  },
  mealCard: {
    background: "#e8f5e9",
    padding: 20,
    borderRadius: 24,
    boxShadow: "0 14px 35px rgba(27,94,32,0.12)",
    border: "1px solid #c8e6c9",
  },
  mealHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    color: "#1b5e20",
  },
  empty: {
    color: "#5f7f62",
  },
  mealItem: {
    display: "flex",
    gap: 12,
    borderTop: "1px solid #c8e6c9",
    paddingTop: 12,
    marginTop: 12,
    alignItems: "flex-start",
  },
  thumb: {
    width: 58,
    height: 58,
    borderRadius: 14,
    objectFit: "cover",
  },
  smallText: {
    margin: "4px 0",
    color: "#315c34",
    fontSize: 14,
  },
  ingredient: {
    fontSize: 13,
    color: "#315c34",
    marginTop: 4,
  },
  deleteButton: {
    border: "none",
    background: "#ffcdd2",
    color: "#7f1d1d",
    padding: "8px 10px",
    borderRadius: 12,
    cursor: "pointer",
  },
  summary: {
    background: "#dcedc8",
    padding: 24,
    borderRadius: 28,
    marginTop: 24,
    boxShadow: "0 14px 35px rgba(27,94,32,0.12)",
    border: "1px solid #c5e1a5",
  },
  clearButton: {
    padding: 12,
    border: "none",
    borderRadius: 14,
    background: "#2e7d32",
    color: "white",
    cursor: "pointer",
  },
  note: {
    color: "#315c34",
    marginTop: 16,
  },
};