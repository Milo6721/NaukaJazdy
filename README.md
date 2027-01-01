# Autoszkoła 3D

Symulator nauki jazdy w przeglądarce: miasto, lasek i droga za miastem, ruch, piesi, tramwaj, pociąg, karetka i pługopiaskarka. Do tego test teoretyczny na kategorię B, katalog znaków i przepisy. W ustawieniach są też Multiplayer mode (wspólna jazda po mieście) i własna rejestracja, a po zalogowaniu administratora Racing mode, czołg, helikopter, auto Mr. Beana i niebieskie auto na trzech kołach.

## Jak uruchomić

Gra to zwykła strona. Wystarczy ją wystawić przez dowolny serwer, na przykład GitHub Pages (Settings → Pages → Deploy from a branch → `main`), albo lokalnie:

```bash
npm start
```

## Kurs

Zakładka „Jazda” ma sześć części:

1. **Plac manewrowy**: sprawdzenie auta pod otwartą maską (olej, płyn chłodzący, hamulcowy i do spryskiwaczy), klakson, światła, przygotowanie do jazdy, łuk, cofanie po łuku ruszanie na wzniesieniu i wjazd tyłem do garażu. Można też zrobić cały plac naraz.
2. **Jazda po mieście**: krótkie lekcje, parkowanie i jazda dowolna. Są też rowerzyści, zawracanie na trzy razy i droga ekspresowa z pasem rozbiegowym, wyprzedzaniem i zjazdem.
3. **Trasy egzaminacyjne**: siedem dłuższych tras z podpowiedziami. Miasto jest zmyślone, więc nie są to trasy żadnego prawdziwego ośrodka.
4. **Egzamin**: plac z losowaniem zadań, a potem losowa trasa po mieście. Kończy go błąd zagrażający bezpieczeństwu albo dwa razy ten sam błąd.
5. **Znane ulice**: Piotrkowska, Nowy Świat z Krakowskim Przedmieściem i krakowska Droga Królewska.
6. **Crazy lekcja**: wszystkie przepisy obowiązują, ale świat robi kierowcy na złość.

## Podpowiedzi podczas jazdy

Na środku u góry ekranu jest niebieskie pole z kierunkiem jazdy, a pod nim pomarańczowe pole z podpowiedziami: co mówi przepis w tym miejscu, komu ustąpić, kiedy włączyć kierunkowskaz, kiedy zwolnić i na jaki bieg zmienić. Podpowiedzi zależą od ustawienia „Przestrzegaj zasady”: po jego wyłączeniu znikają. Na egzaminie nie ma ich nigdy. Reguły są w pliku `js/rada.js`.

Przy wyłączonych zasadach bardzo szybka jazda zmienia auto w sportowe.

## Znane ulice

Trzy prawdziwe ulice: Piotrkowska w Łodzi, Nowy Świat z Krakowskim Przedmieściem w Warszawie oraz Grodzka, Rynek i Floriańska w Krakowie. Przebieg ulic, obrysy domów, latarnie, ławki i drzewa pochodzą z mapy (`js/ulice-dane.js`), a elewacje i zabytki są narysowane w grze (`js/ulice.js`). Nie ma tu żadnych zdjęć. Kolory domów i nazwy sklepów są wymyślone.

Dane mapy: © OpenStreetMap contributors, Overture Maps Foundation, licencja [ODbL](https://www.openstreetmap.org/copyright).

## Miasta: Łódź

Karta „Miasta” to cała Łódź w skali 1:1, razem z Nowosolną, Kalonką, Janowem i Byszewami. Można zacząć z listy miejsc, wpisać nazwę ulicy albo adres (na przykład „Janów 2F”) albo wybrać punkt na dużej mapie (klawisz N): „Prowadź tutaj” włącza nawigację, a „Zacznij stąd” przenosi auto. Miasto wczytuje się kawałkami w czasie jazdy.

Z mapy pochodzą: ulice z nazwami, limitami i kierunkami, skrzyżowania, światła, przejścia dla pieszych, znaki, tory i trasy tramwajów, wiadukty, obrysy i wysokości budynków, chodniki, parki, lasy, woda i latarnie. Z otwartych baz pochodzą też: nazwy prawdziwych lokali i firm (szyld wisi na budynku, w którym lokal jest naprawdę), wzniesienia terenu, ogrodzenia, zaparkowane auta (także w zatokach przy ulicach), drzewa i to, gdzie jest trawa, a gdzie podwórko. Domy mają tabliczki z prawdziwymi numerami, a nawigacja pokazuje adres, przy którym stoi auto. Domy jednorodzinne dostają dach dopasowany do obrysu, drzwi od strony ulicy, ganki, garaże i tarasy, ale te szczegóły są dobrane, a nie odwzorowane. Markety i stacje mają nazwę i barwy swojej sieci (Netto, Biedronka, Lidl i inne) na własnym rysunku budynku. Elewacje są narysowane w grze według rodzaju, wysokości, dachu i koloru budynku. Nie są to zdjęcia i nic nie pochodzi z Google Street View, bo regulamin Google na to nie pozwala. Tam, gdzie mapa czegoś nie podaje, szerokość jezdni, liczba pasów, znaki i program świateł są dobrane do rodzaju drogi, więc mogą się różnić od prawdziwych.

- `js/lodz/`: dane mapy, `siec.js` (cała sieć ulic) i kafle `k*.js`,
- `js/lodz.js`, `js/lodz-domy.js`: wczytywanie, teren, budynki i drobiazgi,
- `js/lodz-domki.js`, `js/lodz-sklepy.js`, `js/lodz-adresy.js`: domy jednorodzinne, markety i stacje, numery domów i szukanie adresu (spis w `js/lodz/adresy.js`),
- `js/lodz-jazda.js`, `js/lodz-ruch.js`: jazda, auta, tramwaje, piesi i ocena,
- `js/lodz-meble.js`: mała architektura przy ulicach (wiaty, słupy ogłoszeniowe, kosze, stojaki z rowerami, hydranty, parkomaty, szafki, pojemniki na szkło, kiosk, fontanny),
- `js/przystanki.js`: przystanki, które żyją: ludzie czekają pod wiatą, autobus podjeżdża do krawężnika, otwiera drzwi, ktoś wysiada, reszta wsiada i autobus odjeżdża,
- `js/lodz-parking.js`, `js/lodz-trawa.js`: zaparkowane auta; źdźbła trawy, kwiaty na łąkach i leśne runo wokół auta,
- `js/uprawy.js`: zboże, buraki i ścierniska z balami słomy, także w zwykłym mieście; auto kładzie rośliny i zostawia ślad,
- `js/ekspres-zielen.js`: zieleń przy drodze ekspresowej: trawa na poboczach, pola za siatką, runo w lasach i żwir przy asfalcie,
- `js/lodz-krawezniki.js`: krawężniki w Łodzi: betonowe bloki przy samym asfalcie, także na łukach, rondach i wysepkach, niższe przy przejściach, a przed pasami żółte płytki z wypustkami,
- `js/ulice-poprzeczne.js`: przecznice znanych ulic z krawężnikami, pasami i przejściami oraz trawa na trawnikach przy tych ulicach,
- `js/auto-zyje.js` i `js/fotel.js`: auto przy wysiadaniu (uginanie nadwozia, odgłosy pasa i drzwi, lampka, zamykanie z pilota, gasnące światła) oraz przednie fotele i pas,
- `js/otoczenie.js`: odgłosy otoczenia liczone na żywo: ptaki zależnie od miejsca, świerszcze nocą, wiatr, szum miasta, mijające auta i szelest zboża,
- `js/lodz-plan.js`: nawigacja, duża mapa i karta „Miasta”,
- `js/wysokosc.js`: wzniesienia (dane w `js/lodz/teren.js`),
- `js/lodz-reczne.js`, `js/lodz-elewacje.js`: narzędzia do miejsc odtwarzanych ręcznie (płoty, bramy, żywopłoty, szyldy, ściany biur i szkół). Same miejsca: `js/lodz-janow.js` (Janów i ulica Główna), `js/lodz-janow-wies.js` (dróżka z betonowych płyt, pola i brzozowe lasy), `js/lodz-janow-ulica.js` (chodnik wzdłuż Głównej i domy na wschodzie), `js/lodz-janow-domy.js` (domy przy bramie, 6 i 7A, korty, rów, sad i przystanek), `js/lodz-osiedle*.js` (osiedle Janów 2A–2T za bramą), `js/lodz-nieszawska.js` (ul. Nieszawska), `js/lodz-bisul.js` (szkoła BISUL, Biblioteka UŁ i Narutowicza). Zdjęcia służyły tylko jako wzór, w grze nie ma żadnego fragmentu zdjęcia.
- `narzedzia/lodz_satelita_pob.py`, `narzedzia/lodz_satelita.py`: prawdziwe kolory dachów ze zdjęć satelitarnych Sentinel-2, trzeba je uruchomić przed `lodz2.py`.
- `narzedzia/lodz_linie.py`: trasy linii 110 i 220 kV z mapy do `js/lodz/linie.js`.
- `narzedzia/lodz_barwy.py`: prawdziwe kolory pól, łąk i trawników z tych samych zdjęć (plik `js/lodz/barwy.js`).
- `js/lodz-instytucje.js`: wygląd szkół, przedszkoli, uczelni, szpitali, biur, hoteli i urzędów; rodzaj budynku jest z mapy.
- `narzedzia/lodz_teren.py`, `narzedzia/lodz_adresy.py`, `narzedzia/lodz_dod.py`, `narzedzia/lodz1.py`, `narzedzia/lodz2.py`: skrypty, które robią pliki z danych mapy (w tej kolejności).

Dane mapy: © OpenStreetMap contributors, Overture Maps Foundation, licencja [ODbL](https://www.openstreetmap.org/copyright). Kolory dachów i pól: zmodyfikowane dane Copernicus Sentinel-2 (2025 i 2026). Pliki w `js/lodz/` są bazą pochodną i mają tę samą licencję. Lokale i firmy: OpenStreetMap oraz Overture Maps Places (CDLA-Permissive-2.0). Adresy: Overture Maps Addresses (Państwowy Rejestr Granic, GUGiK). Wysokości: Terrain Tiles (SRTM, EU-DEM; wyprodukowano z danych Copernicus finansowanych przez Unię Europejską). Rodzaj terenu: © ESA WorldCover 2021 (CC BY 4.0), zawiera zmodyfikowane dane Copernicus Sentinel.

## Ekran jazdy

Obraz zajmuje cały ekran. Na górze jest niebieska nawigacja, a pod nią pomarańczowe podpowiedzi. Przekroczenia przepisów to dwa małe czerwone napisy w górnych rogach: w lewym widać, co się stało, a w prawym, co za to grozi (`ui.naroza`). Omijają mapkę, nawigację i licznik.

Prędkość, znak z limitem i bieg można dodatkowo wyświetlić na tylnej szybie auta, a w widoku kierowcy na dole przedniej: Ustawienia, pauza albo klawisz L (`js/szyba.js`).

## Crazy lekcja

Jest pięć poziomów:

1. **Pechowy dzień**: 13 sytuacji, między innymi rogatki tuż przed maską, zajechana droga, czerwone światło bez żółtego i ciężarówki z przeciwka.
2. **Tłumy i kaczki**: 9 sytuacji. Kilkadziesiąt osób wchodzi rzędem na przejście, za nimi idą kaczki, do tego szkolna wycieczka, dziecko z piłką i gęsi.
3. **Godzina szczytu**: 11 sytuacji, między innymi kolumna elek, auto ruszające spod krawężnika, karetka i tłum z obu stron ulicy.
4. **Koszmar instruktora**: 16 sytuacji w nocy i w ulewie.
5. **Impossible ride**: tej trasy nie da się dojechać do końca. W losowym miejscu na drodze stoi czołg, który rusza prosto na gracza. Gracz cały czas steruje i ma swoją kamerę, a czołg goni go i powoli przejeżdża po aucie. Po jeździe można obejrzeć to jeszcze raz jako film z boku. Model czołgu, gniecenie blachy i ujęcia kamery są w `js/czolg.js`.

Poza czołgiem każdą sytuację da się przejechać bez błędu, a gra zawsze zostawia drogę na zatrzymanie. Zasady są tu włączone na stałe, a tryb multiplayer jest wyłączony. Poziomy to listy scenek na końcu pliku `js/szalony.js`.

## Wygląd pojazdów

- `js/pojazdy.js`: zwykłe auta, koła i światła,
- `js/detale-aut.js`: zderzaki, wycieraczki, klamki, wydechy i nadkola,
- `js/duze-auta.js`: autobus, ciężarówka, pługopiaskarka, tramwaj i pociąg,
- `js/superauta.js`: auto sportowe i auta z wyścigów,
- `js/lzejsze.js`: Porsche widziane z daleka ma prostszą siatkę, żeby gra działała płynnie.

Bryła dużego pojazdu powstaje raz dla każdego koloru, a potem jest kopiowana (`geoDuzych`).

## Zwierzęta i drzewa

Kaczki, kaczory, kaczątka i gęsi mają własne modele z piórami, chodzą gęsiego, rozglądają się i odlatują, gdy ktoś podjedzie za blisko (`js/zwierzeta.js`). Drzewa, krzaki i żywopłoty są zbudowane z gałązek z liśćmi albo igłami (`js/drzewa.js`).

## Budynki, las i woda

Szyby odbijają ulicę i niebo z danego miejsca i pory dnia (`js/elewacje.js`). Las ma gęste drzewa, młodniki, kłody, pniaki i poszycie (`js/las.js`). Płoty, ławki, garaże i słupki są twarde, a drewniany płot może się przewrócić. Auto, które wjedzie do rzeki, tonie i wraca na drogę (`js/teren.js`).

## Piesi

Przechodnie mają różne twarze, fryzury, sylwetki i wiek, a ubrania dobierają do pogody. Ich modele i ruch są w pliku `js/ludzie.js`. Oczy i usta widać u każdego, także z daleka, a szczegóły postaci powstają po trochu już w menu, więc jazda się przez nie nie zacina. Gdy auto stoi im na drodze, obchodzą je dookoła (`js/omijanie.js`).

## Pogoda

Słońce, deszcz, burzę, mgłę albo śnieg oraz dzień, zachód słońca albo noc wybierasz na górze zakładki „Jazda”.

Tam też wybierasz porę roku. Jesienią drzewa są żółte, pomarańczowe i czerwone, liście spadają, leżą pod drzewami i lecą za autami, a na polach zostają ścierniska. Wiosną kwitną drzewa, krzewy, łąki i rzepak. Zima to pogoda „Śnieg”. Wszystko jest w pliku `js/pory-roku.js`.

- **Burza:** ulewa i wiatr, na jezdni stoją kałuże, w których odbija się ulica. Uderzają pioruny, a grzmot dochodzi tym później, im dalej uderzył piorun. Błysk jest zawsze jeden i łagodny. Jest śliżej niż w deszczu.
- **Mgła:** widać na kilkadziesiąt metrów. Światła aut, sygnalizatory i latarnie widać wcześniej niż resztę. Kierowcy jadą wolniej.

Kod jest w pliku `js/burza.js`.

## Sterowanie

| Klawisz | Działanie |
|---|---|
| W S A D lub strzałki | gaz, hamulec, kierownica |
| Q, E | kierunkowskazy |
| C | zmiana kamery |
| Z, X, V | spójrz w lewo, w prawo, do tyłu |
| H | klakson |
| R | postaw auto na drodze |
| F | wysiądź z auta, wsiądź do niego albo na zieloną hulajnogę |
| L | prędkość i limit na szybie |
| Spacja | hamulec ręczny, w zakręcie auto jedzie bokiem |
| Esc | pauza |

Na telefonie pojawiają się przyciski na ekranie. Działa też pad.

## Widok kierowcy

Klawisz C przełącza kamerę, także na widok zza kierownicy.

- Ręce w sportowych rękawicach trzymają kierownicę i skręcają razem z nią. Przy dużym skręcie przekładają się po kolei, tak jak w prawdziwym aucie.
- Prawa ręka sięga do dźwigni, przesuwa ją na wybrany bieg i wraca na kierownicę. W automacie przestawia dźwignię między D a R.
- Zegary za kierownicą pokazują prędkość, obroty, bieg, ograniczenie, kierunkowskazy i kontrolki.
- Ekran na desce pokazuje nawigację, trasę i innych graczy, a na torze mapę toru i miejsce w wyścigu.
- Na komputerze mapa i prędkość znikają wtedy z rogów ekranu, bo pokazuje je auto. Na telefonie zostają, bo tam ekran w aucie jest mały.

Dłonie i rękawice są w `js/dlon.js`, a wnętrze auta w `js/kabina.js`.

## Pieszo i na hulajnodze

Klawisz F działa w jeździe po mieście, na znanych ulicach i w Łodzi, gdy auto stoi. Drzwi się otwierają, postać wstaje z fotela, a auto czeka na miejscu. Zwykłe drzwi otwierają się na zewnątrz, a w Porsche i w aucie elektrycznym unoszą się do góry. W tych dwóch autach kierowca ma granatowy garnitur, a w aucie Mr. Beana tweedową marynarkę, czerwony krawat i minę Mr. Beana.

| Klawisz | Działanie |
|---|---|
| W S A D | idź, kierunek zależy od kamery |
| Shift | bieg, a na hulajnodze pełna prędkość |
| Spacja | skok, a na hulajnodze hamulec |
| Mysz, kółko | rozglądanie się i odległość kamery |
| F | wsiądź do auta albo na hulajnogę, zejdź z hulajnogi |
| R | auto przyjeżdża do gracza |

Zielone hulajnogi stoją grupkami przy chodnikach i jeżdżą do 28 km/h. Rozpędzone auto przewraca postać, która po chwili sama wstaje.

Gołębie (`js/golebie.js`) chodzą i dziobią na chodnikach, a gdy auto lub pieszy podejdzie za blisko albo ktoś zatrąbi, zrywają się stadem i siadają gdzie indziej. Przy słońcu po ulicach i polach płyną też cienie chmur (`CHMURY` w `js/materialy.js`).

W rzece i stawach odbijają się drzewa i domy z drugiego brzegu, a przy brzegach rosną płatami trzciny i pałki wodne (`js/trzciny.js`). Puste place przy znanych ulicach mają trawniki z krawężnikami, drzewami i krzewami (`trawnikiUlicy` w `js/ulice.js`). W zwykłym mieście między polami ciągną się miedze z krzewami, stoją zagajniki, a świat zamyka las na horyzoncie (`krajobraz` w `js/las.js`). Drzewo z daleka ma ten sam kolor co z bliska. Drogi bez krawężnika mają żwirowe pobocze z nierównym brzegiem, a tory kolejowe: tłuczeń, betonowe podkłady, stalowe szyny i płyty na przejeździe. Znak nie chowa się za innym znakiem ani za latarnią.

Kod: `js/pieszo.js` (chodzenie i kamera), `js/postac.js` (szkielet), `js/drzwi.js`, `js/hulajnogi.js`. Dane postaci robi `narzedzia/postac.py`. Ciało i ubrania pochodzą z projektu MakeHuman (CC0 1.0), a ruch z nagrań prawdziwych ludzi: The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.

## Kolekcja aut

Po wyjściu z auta podejdź do innego i naciśnij F. Możesz wsiąść do aut zaparkowanych i do takich, które zatrzymały się na drodze. Autobusy, ciężarówki, auta służb, auta egzaminacyjne i auto Mr. Beana są zamknięte. Twoje poprzednie auto zostaje tam, gdzie stało, i można do niego wrócić.

Wsiąść można z każdej strony: postać sama obchodzi auto i podchodzi do drzwi kierowcy. Gdy nie da się do nich dojść, wsiada drzwiami pasażera.

Elkę, Porsche, czerwone BMW X4, Hyundaia i20, Forda Mustanga, Skodę Octavię, Fiata 500 i białe auto elektryczne ma każdy. Siatki tych pięciu nowych aut robi `narzedzia/auta_sdf.py` (zapis w `js/auta/`), a koła, światła i lakier są w `js/nowe-auta.js`. Te same modele jeżdżą po ulicach. Radiowóz, czołg, helikopter, auto MGS, auto Johnny'ego Englisha, auto Mr. Beana i niebieskie auto na trzech kołach widać tylko po zalogowaniu administratora.

Każde auto, do którego wsiądziesz, trafia do kolekcji (najwyżej 30 aut, zapis w przeglądarce). Wybiera się je w ustawieniach w części „Twoje auta” albo w pauzie przyciskiem „Zmień auto”. Auta różnią się przyspieszeniem, przyczepnością i jazdą po trawie. Na egzaminie, na placu i w lekcjach manewrów wraca elka. Kod: `js/kolekcja.js`, `js/drzwi.js`, a stroje robi `narzedzia/postac_garnitur.py`.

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

## Uderzenie w budynek

Budynki reagują na uderzenie. Mocne uderzenie wybija w ścianie dziurę: w kamienicy widać cegły, w bloku beton ze zbrojeniem. Odpada tynk, sypie się gruz, robią się pęknięcia, a na ścianie zostaje ślad lakieru i brud. Ślady zostają do końca jazdy. Kod jest w `js/skutki.js`.

## Tryb sportowy

Tryb działa, gdy w ustawieniach wyłączysz „Przestrzegaj zasady”. Gdy jedziesz wtedy o ponad 12 km/h za szybko, elka zmienia się w płaskie sportowe auto: jest szybsze i lepiej trzyma się drogi. Po zwolnieniu do limitu wraca elka. Na placu i na egzaminie ten tryb nie działa, a na egzaminie prędkość jest oceniana.

## Zderzenia

Auta odbijają się, gną, a po mocnym uderzeniu w bok dachują. Znaki, pachołki, słupki i kosze da się przewrócić. W jeździe dowolnej gra toczy się dalej, a w lekcjach przyjeżdża patrol. Klawisz R stawia naprawione auto na drodze.

Potrącony pieszy albo rowerzysta upada jak prawdziwe ciało: nogi uginają się pod zderzakiem, człowiek kładzie się na masce, gubi drobne rzeczy, a szyba pęka. Chwilę leży, potem siada, wstaje, otrzepuje się i idzie dalej. Inni przechodnie stają, patrzą i odsuwają się. Nie ma krwi. Kod jest w `js/cialo.js` i `js/potracenia.js`.

## Auta i ulice

Po mieście jeździ kilkanaście różnych aut: hatchbacki, kombi, SUV-y, pickup, busy, taksówki i niskie sportowe coupé z silnikiem z tyłu. Modele są zrobione do tej gry i nie mają prawdziwych znaczków. Asfalt ma koleiny, łaty, pęknięcia i studzienki. Modele są w `js/auta.js`.

## Przestrzegaj zasady

Przełącznik jest w ustawieniach, przy jeździe dowolnej i w oknie pauzy. Włączony pilnuje wszystkich przepisów naraz: kierunkowskazów, znaków, świateł, pierwszeństwa, pieszych, prędkości i odstępu. Przed skrętem na trasie przypomina też o kierunkowskazie. Wyłączony daje jazdę na luzie, bez uwag, mandatów i oceny. Egzamin, plac i crazy lekcja są oceniane zawsze.

## Duża mapa

Kliknij małą mapę, ekran w aucie albo naciśnij N. Mapę przesuwasz myszą lub palcem, a przybliżasz kółkiem, dwoma palcami albo przyciskami. W jeździe dowolnej kliknij ulicę i wybierz „Prowadź tutaj” albo „Zacznij stąd”. Na czas oglądania mapy jazda się zatrzymuje.

## Własna rejestracja

„Ustawienia”, pole „Rejestracja”: dowolny napis do 10 znaków. Jest na każdym aucie i w każdym trybie, a online widzą go inni.

## Multiplayer mode

Włącznik jest w „Ustawieniach”. Nie ma pokoi ani startu: jest jedno wspólne miasto i widać w nim każdego, kto ma ten tryb włączony i akurat jedzie. Działa w jeździe dowolnej i w lekcjach, a na egzaminie sam się wyłącza.

- Na mapce każdy gracz to pomarańczowa kropka z rejestracją. Tak samo w Łodzi (na małej i dużej mapie), na znanych ulicach i na drodze ekspresowej. Widać się tylko w tym samym miejscu: gdy ktoś jeździ gdzie indziej, pasek pod mapką pisze na przykład „Tu: 1 osoba, gdzie indziej: 1”. Kto jest dalej, ma kropkę na brzegu mapki, po swojej stronie, z odległością. Rejestrację widać też nad autem. Kto stoi na pauzie albo ćwiczy na placu, jest półprzezroczysty i nie da się w niego uderzyć.
- Światła na skrzyżowaniach są wspólne. Piesi, tramwaje i pogoda są u każdego własne.
- **Wspólny ruch:** w mieście z lekcji i w Łodzi wszyscy widzą te same auta sterowane przez komputer. Kiedy ktoś w takie auto wjedzie, zgniecie je albo je wysadzi, wrak stoi u wszystkich w tym samym miejscu. Gdy ta osoba wyjdzie, jej wraki znikają, a całe auta jadą dalej. Każde auto liczy przeglądarka jednego gracza, reszta dostaje jego położenie prosto od niej (`js/wspolny.js`), więc baza nie ma z tym nic wspólnego. Jeżeli dwóch graczy nie połączy się bezpośrednio, każdy ma swój ruch. Na drodze ekspresowej i na znanych ulicach ruch też jest własny.
- Stłuczka z innym graczem nie zabiera punktów.
- **Moce innych aut:** gdy ktoś w aucie Johnny'ego włączy stop-czas, każdy gracz do 600 m od niego też staje na 5 sekund. Obraz szarzeje, napis mówi, kto zatrzymał czas i ile to jeszcze potrwa, a potem auto rusza z tą samą prędkością. Nikt nie może trzymać innych dłużej niż 6 sekund z rzędu. Widać też tarczę, hologramy, giganta i całą salwę auta MGS oraz disco, ogień z turbo, olej i spadochron Johnny'ego. Od cudzej tarczy auto się odbija, a na cudzym oleju wpada w poślizg. Zieloną falę widzą gracze połączeni bezpośrednio. Kod: `js/moce-razem.js`.
- **Radiowóz:** widać jego światła, nitro, wsparcie i helikopter. Klawisz 2 zatrzymuje innego gracza na 4 sekundy, a pocisk (3) zabiera mu wszystkie moce na minutę. Kto nie ma mocy, temu na 5 sekund gaśnie silnik. Wsparcie (5) wysłane za innym graczem naprawdę uderza w jego auto, a po dziesiątym uderzeniu naprawa trwa 5 sekund. Inni gracze widzą też kolczatkę, mandaty i megafon.
- **Berek autami (tylko administratorzy):** klawisz T albo przycisk w pauzie, od dwóch administratorów w tym samym miejscu. Jedna osoba goni, a kogo dotknie autem, ten goni dalej. Po przekazaniu są 3 sekundy na ucieczkę. Gra trwa 5 minut, wygrywa ten, kto gonił najkrócej. Nad goniącym wisi czerwona strzałka, a na mapce ma czerwoną kropkę. Kto jest administratorem, sprawdza serwer, więc zwykły gracz nie widzi berka i nie dostaje o nim żadnych danych. Kod: `js/berek.js`.
- Naraz mieści się 150 osób, a każdy widzi 24 najbliższe. Położenia lecą prosto między graczami (WebRTC), więc ich przeglądarki poznają swoje adresy IP. Gdy bezpośrednie łącze się nie uda, idą przez serwer.

## Crash mode

Włącznik jest w „Ustawieniach” i w pauzie. Nie ma wtedy punktów karnych, mandatów, limitów ani czerwonych uwag, a na ulicach jest dużo więcej pieszych. Rozbite auta zostają na drodze, przy mocnym zderzeniu czas na chwilę zwalnia, a licznik na górze pokazuje koszt szkód. Działa w jeździe dowolnej i w lekcjach w mieście, na egzaminie i placu się wyłącza. Kod jest w `js/crash.js`.

## Czołg

Wybierasz go w „Twoje auta”, gdy na danym urządzeniu choć raz zalogował się administrator. W jeździe dowolnej, lekcjach w mieście, Łodzi i multiplayerze jedziesz czołgiem. Na egzaminie i na placu wraca elka.

- Czołg zgniata auta, ścina drzewa i latarnie, rozrywa płoty i żywopłoty, a w multiplayerze może zgnieść innego gracza. Zgniecione auto naprawia się samo po 5 sekundach.
- Spacja (na telefonie przycisk „Strzał”, na padzie A) odpala działo. Kółko pokazuje, gdzie trafi pocisk. Działo ładuje się około półtorej sekundy. Pocisk leci na tyle wolno, że go widać: świeci i ciągnie za sobą smugę dymu.
  - Każdy strzał kończy się wielką kulą ognia z czarnym dymem, błyskiem i falą uderzeniową. Na słabym sprzęcie (jakość „niska”) ognia jest o połowę mniej.
  - Trafiony budynek wylatuje w powietrze cały. Płonące kawałki spadają dookoła, a gruzy palą się jeszcze przez około minutę.
  - To, co stoi obok, dostaje słabiej: auta zapalają się i po chwili same wybuchają (mogą podpalić następne), drzewa płoną i padają, a sąsiednie domy mają wyrwę i ogień na ścianie, ale stoją.
  - Auto z miasta wyskakuje w górę, spada spalone i nie naprawia się już do końca jazdy. Wraków zostaje najwyżej 14, potem znikają te najdalsze.
  - Trafiony gracz, w czołgu albo w aucie, stoi 5 sekund, po czym jedzie dalej naprawiony. Przez następne 2,5 sekundy nie da się go trafić.
- Budynki się walą: ściany rozpadają się na kawałki, a zostaje gruz, po którym da się przejechać. Z długiego bloku pada tylko uderzona część.
- Przez rzekę czołg przepływa.
- W multiplayerze przyspiesza i jeździ tak szybko jak zwykłe auto.
- Zawalony budynek zostaje w gruzach także wtedy, gdy odjedziesz i wrócisz. Nowa jazda odbudowuje wszystko.
- W multiplayerze zawalone budynki są wspólne: leżą u każdego, także u kogoś, kto dołączy później. Kiedy ten, kto zburzył budynek, wyjdzie z tego świata, zacznie nową jazdę albo zniknie na 20 sekund, budynek odbudowuje się u wszystkich na ich oczach (chyba że ktoś stoi akurat na gruzach, wtedy dopiero, gdy odjedzie). To, co zburzyli inni obecni gracze, dalej leży. Miasto pamięta 60 ostatnich budynków, najdłużej 3 godziny. Drzewa, latarnie i płoty widzi przewrócone tylko ten, kto był w pobliżu. Wraki aut z miasta są wspólne, gdy gracze połączą się bezpośrednio.

Kod jest w `js/jazda-czolg.js`, `js/dzialo.js`, `js/ogien.js`, `js/burzenie.js` i `js/zawalenie.js`.

## Helikopter

Wybierasz go w „Twoje auta” po zalogowaniu jako administrator. Działa w jeździe dowolnej, w lekcjach w mieście, na znanych ulicach, w Łodzi i w multiplayerze. Na egzaminie, na placu, w crazy lekcjach i na drodze ekspresowej wraca elka.

| Klawisz | Działanie |
|---|---|
| W, S | lot do przodu i do tyłu |
| A, D | obrót |
| E, Q | w górę i w dół |
| Spacja | rakieta |
| B | bomba |
| C | kamera: za helikopterem, kabina, spod nosa, z góry |
| R | postaw helikopter na drodze |

- W powietrzu nie ma ulic, więc do celu prowadzi jedna prosta niebieska linia na niebie. Na dużej mapie (klawisz N) celem może być każdy punkt, także dach albo park. Pasek u góry pokazuje, w którą stronę się obrócić i ile zostało w linii prostej, a miejsce lądowania to zielone koło ze słupem światła. Cel zalicza lądowanie w kole, także w lekcjach.
- Wysokość trzyma się sama. Lądować można na jezdni, trawie, dachu i wiadukcie, a na wodzie nie.
- Rakieta leci w kółko na ekranie i sama wybiera najbliższe auto przed nosem. Trafione auto z miasta zostaje spalonym wrakiem, a gracz stoi 5 sekund, zanim jego auto będzie całe.
- Bomba spada tam, gdzie krzyżyk. Burzy trafiony dom i do dwóch sąsiednich oraz niszczy auta dookoła. Trzeba być co najmniej 7 metrów nad ziemią albo dachem.
- Mocne uderzenie w ścianę albo latarnię rozbija helikopter: spada i wybucha, a po 5 sekundach stoi cały.
- Gracze w multiplayerze widzą helikopter, rakiety i bomby. Można go też zestrzelić.

Kod jest w `js/helikopter.js` (model), `js/lot.js` (latanie i broń) i `js/kurs.js` (droga do celu).

## Porsche

W „Twoje auta” ma je każdy. Jedziesz tym samym srebrnym Porsche, które spotyka się na ulicach. Jest szybsze od sportowego auta, mocniej hamuje i lepiej trzyma się drogi oraz trawy. Kod jest w `js/porsche.js` i `js/suv.js`, a siatkę robi `narzedzia/auto_suv.py`.

## Auto Mr. Beana

Jest w „Twoje auta”, tylko dla administratora. Jedziesz małym zielonym autem z czarną maską. W środku jest brązowa skóra, miś na desce i zielony ekranik z radarem.

- Klawisz **1**: klosze reflektorów się unoszą i wylatują dwie rakiety w auto, na którym jest celownik.
- Klawisz **2**: otwiera się maska i wyskakuje wielka bomba, po której z auta nie zostaje wiele.
- Klawisz **3**: chmura dymu wypycha auto w górę i do przodu, więc przelatujesz nad autem, które jedzie przed Tobą. Po trzech sekundach można znowu.
- Auto, w które wjedziesz, robi salto i ląduje na dachu.
- Po 5 sekundach wszystkie auta są znowu całe i wracają na swój pas.

W Łodzi Mr. Bean jeździ też sam, ale nie za często: jest najwyżej jeden, zostaje około minuty i wraca po trzech, czterech minutach. Nadjeżdża z tyłu, jedzie szybciej od limitu, slalomem wyprzedza inne auta i gracza, a goniąc gracza może jechać dwa razy szybciej od niego. Na drodze ekspresowej z lekcji też przemyka slalomem między autami. Po ulicach jeździ też niebieskie auto na trzech kołach, które Mr. Bean lubi zahaczyć. Kod: `js/bean.js` (tryb i broń), `js/bean-ruch.js` (jazda w ruchu), `js/bean-auta.js` (oba auta).

## Pościg na autostradzie

Na drodze ekspresowej i na autostradach w Łodzi co jakiś czas z tyłu nadjeżdża wyścigówka, z której okna wylatują banknoty, a za nią trzy radiowozy na sygnale. Nie gonią gracza, ale jadą całą szerokością jezdni, więc trzeba zjechać na pobocze i je przepuścić. Inne auta też zjeżdżają na boki.

- Kto zjedzie, słyszy pochwałę i wraca na pas. W tym czasie nie ma kar za jazdę poboczem ani za brak kierunkowskazu.
- Kto zostanie na pasie, tego radiowóz uderza z tyłu. Auto wylatuje w powietrze, robi obrót, ląduje i po chwili jedzie dalej. Kosztuje to 25 punktów.
- Pod wiaduktem radiowóz czeka z uderzeniem, aż nad drogą będzie wolne niebo.
- Około kilometra dalej widać koniec pościgu: wyścigówka stoi na poboczu między radiowozami, a na drodze leżą banknoty.

Pościgu nie ma na egzaminie, w crazy lekcjach, w czołgu, w helikopterze, pieszo ani wtedy, gdy obok jeżdżą inni gracze. Droga ekspresowa ma ponad 9 km między wjazdem a zjazdem, więc cała lekcja trwa około sześciu minut. Kod: `js/poscig.js`, trasa: `js/ekspres.js`.

## Auto MGS

Auto z przyszłości, tylko dla administratora, w „Twoje auta”. Samo logowanie nie wystarcza: przy pierwszym wyborze pojawia się ekran z klawiaturą i trzeba podać kod. Po wylogowaniu administratora auto znowu się zamyka. Nie ma kierownicy ani pedałów: dłoń leży na świecącym padzie, a cała deska jest jednym ekranem. Po karoserii płynie świetlny wiatr, tym szybciej, im szybciej jedziesz. Z tyłu są 33 klapki, które podnoszą się przy hamowaniu i falują przy dużej prędkości.

- **Jazda bokiem**: na postoju przytrzymaj samo ← albo →. Koła stają w poprzek i auto przesuwa się w bok.
- **Gaz**: bez sprintu do około 330 km/h, setka w niecałe 2 sekundy.
- **Spacja**: ultra sprint, do około 475 km/h (setka w niecałą sekundę, 400 km/h w trzy i pół). Zużywa baterię. Przy 400 km/h auto z hukiem przebija ścianę powietrza.
- **Ładowanie**: gdy auto stoi, bateria się ładuje, a opony świecą na zielono i drżą. Trochę prądu wraca też przy hamowaniu.
- **Woda**: auto nie tonie, tylko sunie nad powierzchnią na poduszce powietrznej.
- Klawisz **1**: auto wyskakuje w górę i leci przez 5 sekund, także nad domami. Ląduje dopiero tam, gdzie jest wolne miejsce.
- Klawisz **2**: klapki się otwierają i wylatuje z nich osiem mini pocisków w auto, na którym jest celownik.
- Klawisz **3**: przez 5 sekund auto jest niewidzialne, także na mapach i u innych graczy.
- Klawisz **4**: antygrawitacja. Auta dookoła unoszą się na 5 sekund, więc można pod nimi przejechać, a potem łagodnie wracają na koła.
- Klawisz **5**: tarcza. Przez 8 sekund auta i pociski odbijają się od świecącej kopuły, a nasze auto się nie uszkadza.
- Klawisz **6**: zielona fala. Przez 12 sekund światła na trasie są zielone, a auta z przodu zjeżdżają do krawędzi.
- Klawisz **7**: autopilot. Auto samo jedzie przepisowo do celu z mapy, a bez celu wybiera przejażdżkę. Gaz, hamulec albo skręt oddaje sterowanie.
- Klawisz **8**: gigant. Przez 10 sekund auto jest dwa razy większe, a jedzie tak samo szybko jak zwykle: zgniata inne auta, przewraca drzewa, latarnie i płoty, a ściany burzy tak jak czołg. Zgniata też auto Mr. Beana, które czołgowi zawsze ucieka górą. Potem maleje.
- Mocne uderzenie w auto Mr. Beana w zwykłym rozmiarze też składa mu karoserię: wrak zostaje na drodze, a Mr. Bean wraca nowym autem dopiero po kilku minutach.
- Klawisz **9**: konwój. Przez 10 sekund jadą obok trzy hologramy auta, a klawisz 2 strzela wtedy także z nich.

Na telefonie moce są przyciskami, a strzałka przełącza między 1–5 i 6–9. W multiplayerze te moce widzą też inni gracze (`js/moce-razem.js`). Kod: `js/mgs-auto.js` (wygląd), `js/mgs.js` (jazda i moce 1–4), `js/mgs-moce.js` (moce 5–7 i 9, autopilot, woda), `js/mgs-gigant.js` (moc 8), `js/mgs-kod.js` (ekran z kodem; w pliku jest tylko skrót kodu), `js/mgs-kokpit.js` (wnętrze z miejsca kierowcy), a siatkę nadwozia robi `narzedzia/auto_mgs.py`.

## Radiowóz

Najszybsze auto w grze: 490 km/h, a z nitro ponad 570 km/h. Jest tylko dla administratora, w „Twoje auta”, i tak samo jak auto MGS otwiera się dopiero po podaniu kodu na ekranie z klawiaturą. Każde z tych aut ma swoją kłódkę, a po wylogowaniu administratora obie się zamykają. Kierowca ma granatowy mundur z czapką, a w kabinie jest policyjny ekran z nazwą i prędkością auta z celownika.

- **Spacja**: nitro, z rur lecą niebieskie płomienie.
- Klawisz **1**: światła i syrena. Wszystkie auta z przodu zjeżdżają na bok i czekają, aż przejedziesz. Drugie naciśnięcie wyłącza sygnały. Na sygnałach nie ma kar za prędkość i czerwone światło.
- Klawisz **2**: auto z celownika hamuje i staje przy krawędzi.
- Klawisz **3**: pocisk. Inny gracz traci na minutę wszystkie moce, Mr. Bean swoje sztuczki, a zwykłe auto gubi koła i po chwili dostaje nowe.
- Klawisz **4**: kolczatka na drodze za Tobą. Kto na nią wjedzie, łapie kapcia.
- Klawisz **5**: wsparcie, czyli dwa prawdziwe radiowozy z kierowcami. Wyjeżdżają z tyłu na sygnale, same szukają drogi, omijają auta i otwierają Ci drogę.
  - Gdy w celowniku jest auto, radiowozy je gonią i uderzają w nie na zmianę. Licznik nad autem pokazuje, ile było uderzeń. Po dziesiątym auto gubi koła i dymi, a radiowozy odjeżdżają. Kierowcy nic się nie dzieje, a przechodnie odsuwają się na bok.
  - Kiedy wsparcie już jest przy Tobie, ustaw nowe auto w celowniku i naciśnij 5 jeszcze raz.
- Klawisz **6**: fotoradar. Pokazuje prędkość aut z przodu i daje mandat tym, które jadą za szybko.
- Klawisz **7**: magnes. Auto z celownika przelatuje nad dachem i jedzie za Tobą. Drugie naciśnięcie je puszcza.
- Klawisz **8**: megafon. Przechodnie podnoszą ręce.
- Klawisz **9**: policyjny helikopter, który świeci reflektorem i sam zatrzymuje auta.

Na drodze ekspresowej radiowóz może złapać uciekającą wyścigówkę: wystarczy dogonić ją i użyć klawisza 2 albo 3. Na telefonie moce są przyciskami. Kod: `js/radiowoz.js`, jazda wsparcia: `js/wsparcie.js`, taranowanie: `js/taran.js`, malowanie radiowozu: `js/policja.js`, ekran z kodem: `js/mgs-kod.js`, siatkę nadwozia robi `narzedzia/auta_sdf.py`.

## Auto Johnny'ego Englisha

Klasyczne ciemnoszare coupé z lat 70., tylko dla administratora, w „Twoje auta”. Drugie po radiowozie najszybsze auto w grze: ponad 430 km/h, a z turbo 500 km/h. Kierowca ma ciemny garnitur, a w kabinie jest okrągły radar, który pokazuje auta dookoła.

- **Spacja**: turbo, z rur wydechowych lecą płomienie.
- Klawisz **1**: rakiety spod reflektorów w auto, na którym jest celownik.
- Klawisz **2**: olej na drodze. Auta, które na niego wjadą, wpadają w poślizg.
- Klawisz **3**: czas staje na 5 sekund, a Ty jedziesz dalej. W multiplayerze stają też inni gracze w pobliżu.
- Klawisz **4**: disco. Z dachu wysuwa się kula, a przechodnie tańczą.
- Klawisz **5**: katapulta. Wylatujesz przez dach i lądujesz na spadochronie, którym można kierować.
- **Tunel świetlny**: gdy na dużej mapie wybierzesz miejsce i „Zacznij stąd”, auto leci tam prosto przez ciemny tunel ze światłami. Działa w Łodzi i w zwykłym mieście.
- **Pistolet**: po wyjściu z auta (F) kierowca trzyma go w dłoni. **P** celuje w najbliższą osobę do 70 metrów, której nie zasłania budynek. Można przy tym chodzić. Drugie **P** to strzał: osoba przewraca się, leży i po chwili wstaje, a ludzie w pobliżu uciekają.

Na telefonie są do tego przyciski na ekranie. Kod: `js/johnny.js` (jazda, moce, spadochron), `js/tunel.js` (tunel), `js/pistolet.js` (pistolet), a siatkę nadwozia robi `narzedzia/auta_sdf.py`.

## Panel administratora

Logowanie jest na samym dole „Ustawień”. Panel pokazuje, ile osób jest teraz w grze, kto jeździ w multiplayerze (gdzie, czym i jak szybko) oraz listę wejść: godzinę, czas w grze, urządzenie i rejestrację, a gdy jej nie ma, adres IP. Lista odświeża się co 30 sekund. Działa tylko na stronie z serwerem i bazą. Na kopii bez serwera logowanie włącza same ukryte tryby.

**Własne hasło:** w projekcie na Vercelu otwórz „Settings”, „Environment Variables” i dodaj `AUTOSZKOLA_ADMIN_LOGIN` oraz `AUTOSZKOLA_ADMIN_HASLO`, a potem wdróż stronę jeszcze raz. Warto to zrobić, bo repozytorium jest publiczne, a krótkie hasło łatwo zgadnąć. Zmiana hasła wylogowuje wszystkich administratorów.

- W repozytorium jest tylko skrót hasła. Sprawdza je serwer, a po 8 złych próbach w ciągu kwadransa blokuje dany adres.
- Adres IP to dane osobowe. Wpisy kasują się same po 30 dniach, a pod logowaniem jest o tym informacja dla graczy.
- Jedna osoba w grze to około 60–120 poleceń do bazy na godzinę.

Kod jest w `api/admin.js` i `js/admin.js`.

## Racing mode

Wejście: „Ustawienia”, przycisk „Racing mode” na samej górze. Widać go, gdy na danym urządzeniu choć raz zalogował się administrator. Wybierasz jedno z pięciu superaut, lakier, skrzynię (automatyczna albo biegi 1–6 bez sprzęgła), tor, liczbę rywali i ich poziom. Klawisz R stawia auto z powrotem na torze.

Wyścigi online działają na Vercelu z podłączoną bazą Postgres. Bez bazy wszystko inne działa normalnie.

## Vercel i baza

1. Na vercel.com wybierz „Add New…”, „Project” i zaimportuj to repozytorium. Framework: „Other”. Niczego nie zmieniaj i kliknij „Deploy”.
2. W projekcie otwórz „Storage”, kliknij „Connect Database” i wybierz swoją bazę Upstash for Redis. Zostaw zaznaczone „Production”.
3. Otwórz „Deployments” i przy ostatnim wdrożeniu wybierz „Redeploy”.
4. Otwórz `/api/wyscig` na adresie strony. Napis `"baza":"działa"` oznacza, że online jest gotowe.

Baza może być wspólna z innymi projektami. Gra używa tylko kluczy, które zaczynają się od `autoszkola_` (`autoszkola_miasto`, `autoszkola_publiczne`, `autoszkola_pokoj:…`, `autoszkola_wejscia:…`, `autoszkola_proby:…`), a serwer odrzuca każde polecenie na innym kluczu.

Darmowy Upstash ma limit 500 tysięcy poleceń na miesiąc, wspólny dla całej bazy. Gra zużywa około 1200 poleceń na godzinę jazdy jednej osoby. Po 300 tysiącach w miesiącu multiplayer sam się wyłącza, żeby reszta została dla innych projektów. Tę liczbę zmienisz zmienną `AUTOSZKOLA_LIMIT`, a bieżące zużycie widać pod `/api/wyscig`.

## Testy

```bash
npm test
```

```bash
npm install && npx playwright install chromium && npm run test:gra
```

```bash
npm run test:lodz
```

Pierwsze sprawdza sieć dróg, lekcje, pytania, znaki, nazwy w bazie i serwer panelu administratora. Drugie uruchamia grę w przeglądarce, a automatyczny kierowca przejeżdża lekcje drogowe. Trzecie sprawdza Łódź: dane, ruch, światła, nawigację i przejazdy.

Oba zestawy można dzielić na części, na przykład `CZESC=0/3`. `NARAZ=1` otwiera w każdej części tylko jedną przeglądarkę.

## Uwagi

Pytania są ułożone do tej gry i nie pochodzą z urzędowej bazy. Stawki mandatów i przepisy sprawdź przed egzaminem w aktualnych źródłach.
