export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Metoda niedozwolona' });
  }

  try {
    const { image, mode, manualText, portion, gramsText } = req.body;

    if (!process.env.OPENAI_API_KEY) {
      return res.status(500).json({
        error: 'Brak klucza OPENAI_API_KEY w Vercel',
      });
    }

    if (mode === 'photo' && !image) {
      return res.status(400).json({ error: 'Brak zdjęcia' });
    }

    if (mode === 'manual' && !manualText) {
      return res.status(400).json({ error: 'Wpisz produkty do policzenia' });
    }

    const prompt =
      mode === 'manual'
        ? `Oblicz kalorie na podstawie wpisu użytkownika: ${manualText}. Dodatkowa ilość/gramatura: ${
            gramsText || 'brak'
          }. Porcja: ${portion}.`
        : `Rozpoznaj jedzenie ze zdjęcia. Dodatkowa ilość/gramatura od użytkownika: ${
            gramsText || 'brak'
          }. Porcja: ${portion}.`;

    const fullPrompt = `${prompt}

Policz kalorie możliwie dokładnie. Jeśli podano sztuki, np. 2 ziemniaki, oszacuj typową gramaturę. Jeśli podano gramy, użyj gramów.

Zwróć WYŁĄCZNIE czysty JSON:
{
  "name": "nazwa posiłku",
  "description": "krótki opis",
  "ingredients": [
    {
      "name": "produkt",
      "amount": "np. 2 sztuki / 150 g",
      "estimated_grams": 150,
      "kcal": 123
    }
  ],
  "kcal": 123,
  "range": "np. 400-550 kcal",
  "note": "wynik szacunkowy"
}`;

    const content =
      mode === 'photo'
        ? [
            { type: 'text', text: fullPrompt },
            { type: 'image_url', image_url: { url: image } },
          ]
        : [{ type: 'text', text: fullPrompt }];

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [{ role: 'user', content }],
        response_format: { type: 'json_object' },
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      return res.status(500).json({
        error: 'Błąd OpenAI',
        details: data,
      });
    }

    const text = data.choices?.[0]?.message?.content;

    if (!text) {
      return res.status(500).json({
        error: 'Brak odpowiedzi AI',
        details: data,
      });
    }

    return res.status(200).json(JSON.parse(text));
  } catch (error) {
    return res.status(500).json({
      error: 'Błąd analizy',
      details: error.message,
    });
  }
}
