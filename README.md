# Autoszkoła 3D

Symulator nauki jazdy w przeglądarce: miasto, lasek i droga za miastem, ruch, piesi, tramwaj, pociąg, karetka i pługopiaskarka. Do tego test teoretyczny na kategorię B, katalog znaków i przepisy.

## Jak uruchomić

Gra to zwykła strona. Wystarczy ją wystawić przez dowolny serwer, na przykład GitHub Pages (Settings → Pages → Deploy from a branch → `main`), albo lokalnie:

```bash
npm start
```

## Kurs

Zakładka „Jazda” ma cztery części:

1. **Plac manewrowy**: sprawdzenie auta pod otwartą maską (olej, płyn chłodzący, hamulcowy i do spryskiwaczy), klakson, światła, przygotowanie do jazdy, łuk, cofanie po łuku i ruszanie na wzniesieniu. Można też zrobić cały plac naraz.
2. **Jazda po mieście**: krótkie lekcje, parkowanie i jazda dowolna.
3. **Trasy egzaminacyjne**: siedem dłuższych tras z podpowiedziami. Miasto jest zmyślone, więc nie są to trasy żadnego prawdziwego ośrodka.
4. **Egzamin**: plac z losowaniem zadań, a potem losowa trasa po mieście. Kończy go błąd zagrażający bezpieczeństwu albo dwa razy ten sam błąd.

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
| Spacja | hamulec ręczny, w zakręcie auto jedzie bokiem |
| Esc | pauza |

Na telefonie pojawiają się przyciski na ekranie. Działa też pad.

## Skrzynia biegów

W menu wybierasz skrzynię automatyczną albo manualną. W manualnej biegi wrzucasz klawiszami 1–6, wsteczny to B, a luz to 0. Dźwignię na ekranie można też kliknąć albo przesunąć. Sprzęgło działa samo.

| Bieg | Do czego | Najwyższa prędkość |
|---|---|---|
| 1 | ruszanie | ok. 45 km/h |
| 2 | skręty | ok. 70 km/h |
| 3 | miasto | ok. 95 km/h |
| 4 | szybsza jazda | ok. 130 km/h |
| 5 | droga poza miastem | ok. 160 km/h |
| 6 | bardzo szybka jazda | ok. 210 km/h |

Gra podpowiada właściwy bieg na zielono. Ruszanie z trójki lub wyższego biegu gasi silnik, a zbyt niski bieg przy dużej prędkości nie wejdzie.

## Tryb sportowy

Gdy jedziesz o ponad 12 km/h za szybko, elka zmienia się w płaskie sportowe auto: jest szybsze, lepiej trzyma się drogi i nie dostajesz punktów karnych za prędkość. Po zwolnieniu do limitu wraca elka. Na placu i na egzaminie ten tryb nie działa, a na egzaminie prędkość jest oceniana.

## Zderzenia

Potrącony pieszy upada, chwilę leży, wstaje i schodzi z jezdni. Auta odbijają się, gną, a po mocnym uderzeniu w bok dachują. Znaki, pachołki, słupki i kosze da się przewrócić. W jeździe dowolnej gra toczy się dalej, a w lekcjach przyjeżdża patrol. Klawisz R stawia naprawione auto na drodze.

Mandaty i uwagi w jeździe dowolnej włącza pole „Instruktor pilnuje przepisów”.

## Testy

```bash
npm test
```

```bash
npm install && npx playwright install chromium && npm run test:gra
```

Pierwsze sprawdza sieć dróg, lekcje, pytania i znaki. Drugie uruchamia grę w przeglądarce, a automatyczny kierowca przejeżdża lekcje drogowe.

Oba zestawy można dzielić na części, na przykład `CZESC=0/3`.

## Uwagi

Pytania są ułożone do tej gry i nie pochodzą z urzędowej bazy. Stawki mandatów i przepisy sprawdź przed egzaminem w aktualnych źródłach.
