# Autoszkoła 3D

Symulator nauki jazdy w przeglądarce: miasto, lasek i droga za miastem, ruch, piesi, tramwaj, pociąg, karetka i pługopiaskarka. Do tego test teoretyczny na kategorię B, katalog znaków i przepisy.

## Jak uruchomić

Gra to zwykła strona. Wystarczy ją wystawić przez dowolny serwer, na przykład GitHub Pages (Settings → Pages → Deploy from a branch → `main`), albo lokalnie:

```bash
npm start
```

## Pogoda

Słońce, deszcz albo śnieg oraz dzień albo noc wybierasz na górze zakładki „Jazda”.

## Sterowanie

| Klawisz | Działanie |
|---|---|
| W S A D lub strzałki | gaz, hamulec, kierownica |
| Q, E | kierunkowskazy |
| C | zmiana kamery |
| Z, X, V | spójrz w lewo, w prawo, do tyłu |
| H | klakson |
| R | postaw auto na drodze |
| Spacja | hamulec ręczny |
| Esc | pauza |

Na telefonie pojawiają się przyciski na ekranie. Działa też pad.

## Testy

```bash
npm test
```

```bash
npm install && npx playwright install chromium && npm run test:gra
```

Pierwsze sprawdza sieć dróg, lekcje, pytania i znaki. Drugie uruchamia grę w przeglądarce, a automatyczny kierowca przejeżdża lekcje drogowe.

## Uwagi

Pytania są ułożone do tej gry i nie pochodzą z urzędowej bazy. Stawki mandatów i przepisy sprawdź przed egzaminem w aktualnych źródłach.
