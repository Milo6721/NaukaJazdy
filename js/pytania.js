/* ============================================================
   PYTANIA — własny zestaw ćwiczeniowy (nie jest to baza urzędowa).
   Wiersz: P|S (podstawowe / specjalistyczne) ; punkty ; treść ;
   odpowiedzi rozdzielone ukośnikami ; poprawna ; wyjaśnienie ; obraz
   Obraz: z:kod znaku albo s:scena 3D z miasta gry.
   ============================================================ */
'use strict';
const SCENY = {
  czerwone: { m: ['A', 'B', 118], sw: 'czerwone' }, zielone: { m: ['A', 'B', 118], sw: 'zielone' }, zolte: { m: ['A', 'B', 100], sw: 'zolte' }, czzolte: { m: ['A', 'B', 118], sw: 'czerwonezolte' },
  pieszy: { m: ['B', 'M', 180], piesi: [[0, 6]] }, pieszyCzeka: { m: ['H', 'J', 134], piesi: [[4.6, 6]] }, stop: { m: ['H', 'A', 146] }, a7: { m: ['J', 'G', 140], auta: [['N', 'G', 128]] }, rondo: { m: ['P', 'R', 180], rondo: 1.0 }, tory: { m: ['A', 'W', 78], rogatki: 1 }, toryL: { m: ['L', 'W', 218] }, karetka: { m: ['B', 'C', 70], karetka: 1 }, snieg: { m: ['N', 'L', 120], pog: 'snieg' }, plug: { m: ['D', 'E', 60], pog: 'snieg', plug: 26 }, noc: { m: ['O', 'N', 120], noc: 1 }, deszcz: { m: ['C', 'D', 60], pog: 'deszcz', auta: [['C', 'D', 86]] }, las: { m: ['N', 'L', 232] }, zwez: { m: ['U', 'S', 160], auta: [['S', 'U', 46]] }, strefa: { m: ['A', 'K', 24] }, lewo: { m: ['A', 'B', 122], sw: 'zielone', auta: [['C', 'B', 100]] }, zakret: { m: ['L', 'W', 90] }, szkola: { m: ['J', 'G', 30] }, polna: { m: ['O', 'E', 60] }, zamieszkania: { m: ['J', 'X', 24] }, przystanek: { m: ['A', 'B', 40], tram: 22 }
};
const PYTANIA = `P;3;Czy w tej sytuacji wolno Ci wjechać na skrzyżowanie?;;N;Sygnał czerwony oznacza zakaz wjazdu za sygnalizator.;s:czerwone
P;3;Czy przy tym sygnale wolno Ci już wjechać na skrzyżowanie?;;N;Czerwone z żółtym zapowiada zielone, ale nadal zabrania wjazdu.;s:czzolte
P;3;Widzisz zielone światło. Czy przed wjazdem trzeba się upewnić, że auto zmieści się za skrzyżowaniem?;;T;Nie wolno wjechać na skrzyżowanie, jeśli nie ma na nim lub za nim miejsca do kontynuowania jazdy — także na zielonym.;s:zielone
P;3;Zapaliło się żółte światło, a Ty możesz zatrzymać się bez gwałtownego hamowania. Czy musisz się zatrzymać?;;T;Żółte zabrania wjazdu, chyba że zatrzymanie wymagałoby gwałtownego hamowania.;s:zolte
P;3;Czy musisz ustąpić pierwszeństwa pieszemu znajdującemu się na tym przejściu?;;T;Pieszy na przejściu ma pierwszeństwo przed pojazdem.;s:pieszy
P;3;Pieszy właśnie wchodzi na przejście. Czy masz obowiązek ustąpić mu pierwszeństwa?;;T;Pierwszeństwo ma także pieszy wchodzący na przejście (wyjątek dotyczy tramwaju).;s:pieszyCzeka
P;3;Czy przed tym znakiem wystarczy zwolnić do prędkości pieszego, jeśli nic nie jedzie?;;N;Znak B-20 wymaga całkowitego zatrzymania, nawet na pustej drodze.;s:stop
P;3;Czy w tej sytuacji musisz ustąpić pojazdowi nadjeżdżającemu z lewej strony?;;T;Znak A-7 nakazuje ustąpić pojazdom na drodze z pierwszeństwem, z obu stron.;s:a7
P;3;Wjeżdżasz na to rondo. Czy musisz ustąpić pojazdom, które już po nim jadą?;;T;Znak A-7 razem z C-12 daje pierwszeństwo jadącym po rondzie.;s:rondo
P;3;Czy wolno Ci wjechać na ten przejazd kolejowy?;;N;Migające czerwone światło lub opuszczane zapory oznaczają zakaz wjazdu.;s:tory
P;3;Czy przed tym przejazdem kolejowym musisz się zatrzymać, nawet gdy nie widać pociągu?;;T;Przy przejeździe stoi znak B-20, więc zatrzymanie jest obowiązkowe.;s:toryL
P;3;Za Tobą jedzie karetka z włączonymi sygnałami. Czy masz obowiązek ułatwić jej przejazd?;;T;Trzeba niezwłocznie usunąć się z drogi, a w razie potrzeby zatrzymać.;s:karetka
P;3;Czy na tak ośnieżonej jezdni droga hamowania jest wyraźnie dłuższa niż na suchej?;;T;Na śniegu przyczepność jest kilka razy mniejsza niż na suchym asfalcie.;s:snieg
P;2;Jedziesz za pługopiaskarką. Czy należy utrzymywać za nią większy odstęp?;;T;Spod pługu i rozsypywarki lecą śnieg, sól i piasek, a pług jedzie wolno i może się zatrzymać.;s:plug
P;3;Skręcasz tu w lewo na zielonym świetle bez strzałki. Czy musisz ustąpić pojazdowi jadącemu z przeciwka na wprost?;;T;Przy skręcie w lewo ustępujesz jadącym z przeciwka na wprost i skręcającym w prawo.;s:lewo
P;3;Czy w tym miejscu wolno Ci jechać z prędkością 50 km/h?;;N;Znak B-43 wyznacza strefę, w której wolno jechać najwyżej 30 km/h.;s:strefa
P;3;Czy w tę ulicę, przy znaku B-2, wolno Ci wjechać?;;N;Znak B-2 zabrania wjazdu od tej strony.;z:B2
P;2;Zbliżasz się do ostrego zakrętu. Czy najbezpieczniej jest zwolnić jeszcze przed łukiem?;;T;Hamowanie w łuku zabiera oponom przyczepność potrzebną do skrętu.;s:zakret
P;2;Czy na zakręcie z linią podwójną ciągłą wolno wjechać na pas przeznaczony dla przeciwnego kierunku, żeby wyprzedzić?;;N;Linii P-4 nie wolno przekraczać ani na nią najeżdżać.;s:las
P;3;Czy na tym odcinku masz obowiązek ustąpić pojazdowi nadjeżdżającemu z przeciwka?;;T;Znak B-31 daje pierwszeństwo jadącym z przeciwka.;s:zwez
P;2;Czy w pobliżu szkoły należy liczyć się z nagłym wbiegnięciem dziecka na jezdnię?;;T;Znak A-17 ostrzega przed takim właśnie zachowaniem dzieci.;s:szkola
P;2;Jedziesz nocą na światłach mijania. Czy prędkość trzeba dobrać tak, aby zatrzymać auto w zasięgu świateł?;;T;Światła mijania oświetlają około 40–60 m. Przeszkodę dalej zobaczysz za późno.;s:noc
P;2;Pada deszcz. Czy należy zwiększyć odstęp od auta jadącego przed Tobą?;;T;Na mokrej jezdni droga hamowania rośnie, a widoczność spada.;s:deszcz
P;3;Znajdujesz się w strefie zamieszkania. Czy pieszy może korzystać z całej szerokości drogi i ma pierwszeństwo?;;T;W strefie zamieszkania pieszy ma pierwszeństwo na całej drodze, a limit to 20 km/h.;s:zamieszkania
P;2;Tramwaj stoi na przystanku bez wysepki, a pasażerowie idą do niego przez jezdnię. Czy musisz się zatrzymać?;;T;Trzeba zatrzymać się i przepuścić pasażerów, jeśli przystanek nie ma wysepki.;s:przystanek
P;2;Czy na tej drodze, poza obszarem zabudowanym, samochodem osobowym wolno jechać 110 km/h?;;N;Na zwykłej drodze jednojezdniowej poza obszarem zabudowanym limit wynosi 90 km/h.;s:polna
P;3;Czy ten znak nakazuje zatrzymać się zawsze, nawet gdy nikt nie nadjeżdża?;;N;Znak A-7 wymaga ustąpienia. Zatrzymanie jest konieczne tylko wtedy, gdy trzeba kogoś przepuścić.;z:A7
P;3;Czy ten znak wymaga całkowitego zatrzymania pojazdu?;;T;B-20 „stop” zawsze oznacza zatrzymanie.;z:B20
P;2;Czy ten znak zabrania również zawracania?;;T;Zakaz skrętu w lewo B-21 obejmuje też zawracanie.;z:B21
P;2;Czy za tym znakiem wolno skręcić w lewo?;;T;Znak B-23 zabrania tylko zawracania. Skręt w lewo jest dozwolony.;z:B23
P;2;Czy za tym znakiem wolno zatrzymać się na mniej niż minutę, żeby wysadzić pasażera?;;T;Znak B-35 zabrania postoju, czyli unieruchomienia na dłużej niż minutę. Krótkie zatrzymanie jest dozwolone.;z:B35
P;2;Czy przy tym znaku wolno zatrzymać się na chwilę, aby pasażer wysiadł?;;N;Znak B-36 zabrania każdego zatrzymania niewynikającego z warunków ruchu.;z:B36
P;2;Czy ten znak odwołuje ograniczenie prędkości i zakaz wyprzedzania?;;T;B-42 „koniec zakazów” odwołuje te zakazy.;z:B42
P;2;Czy ten znak oznacza, że masz pierwszeństwo na zwężonym odcinku drogi?;;T;D-5 daje pierwszeństwo przed jadącymi z przeciwka.;z:D5
P;2;Czy ten znak oznacza, że masz pierwszeństwo na skrzyżowaniach?;;T;D-1 oznacza drogę z pierwszeństwem.;z:D1
P;2;Czy ten znak uprzedza o przejeździe kolejowym, na którym nie ma zapór?;;T;A-10 oznacza przejazd bez zapór, a A-9 przejazd z zaporami.;z:A10
P;2;Czy sam ten znak, bez znaku A-7, daje pierwszeństwo jadącym po rondzie?;;N;Bez A-7 na skrzyżowaniu o ruchu okrężnym obowiązuje reguła prawej ręki.;z:C12
P;1;Czy na tej drodze wolno jechać tylko w kierunku wskazanym strzałką?;;T;D-3 oznacza drogę jednokierunkową.;z:D3
P;1;Czy ten znak wskazuje, że droga kończy się bez przejazdu?;;T;D-4a oznacza drogę bez przejazdu.;z:D4a
P;1;Czy ten znak nakazuje jazdę tylko na wprost?;;T;C-5 pozwala jechać wyłącznie prosto.;z:C5
P;1;Czy ten znak ostrzega przed zwierzętami dzikimi?;;T;A-18b ostrzega przed zwierzętami dzikimi, a A-18a przed gospodarskimi.;z:A18b
P;1;Czy znak ten oznacza początek obszaru zabudowanego?;;T;D-42 wyznacza obszar zabudowany, w którym obowiązuje 50 km/h.;z:D42
P;1;Czy za tym znakiem nadal obowiązuje strefa z ograniczoną prędkością?;;N;B-44 kończy strefę ograniczonej prędkości.;z:B44
P;1;Czy ten znak informuje o drodze dla rowerów?;;T;C-13 oznacza drogę dla rowerów.;z:C13
P;3;Czy kierującemu wolno podczas jazdy trzymać w ręku telefon i rozmawiać?;;N;Rozmowa jest dozwolona tylko przez zestaw, który nie wymaga trzymania telefonu w ręku.;
P;3;Czy wolno wyprzedzać inny pojazd na przejściu dla pieszych bez sygnalizacji i bezpośrednio przed nim?;;N;Na przejściu i bezpośrednio przed nim obowiązuje zakaz wyprzedzania, z wyjątkiem przejść o ruchu kierowanym.;
P;3;Czy wolno ominąć pojazd, który zatrzymał się, aby ustąpić pierwszeństwa pieszemu?;;N;Za takim autem może właśnie przechodzić pieszy, którego nie widzisz.;
P;3;Czy pasażer na tylnym siedzeniu musi mieć zapięty pas bezpieczeństwa?;;T;Pasy są obowiązkowe na każdym miejscu, które jest w nie wyposażone.;
P;3;Czy kierowca, u którego stężenie alkoholu we krwi wynosi 0,3 promila, może legalnie prowadzić?;;N;Stan po użyciu alkoholu zaczyna się od 0,2 promila.;
P;3;Czy w Polsce trzeba przez całą dobę jeździć z włączonymi światłami?;;T;W dzień przy dobrej widoczności można używać świateł do jazdy dziennej, a w pozostałych przypadkach świateł mijania.;
P;2;Czy przy włączaniu się do ruchu musisz ustąpić pierwszeństwa innym uczestnikom ruchu?;;T;Włączający się do ruchu ustępuje wszystkim, także pieszym.;
P;2;Czy wolno cofać na autostradzie, po minięciu swojego zjazdu?;;N;Cofanie i zawracanie na autostradzie jest zabronione. Jedź do następnego węzła.;
P;2;Czy w tunelu wolno zawracać?;;N;W tunelu nie wolno zawracać ani cofać.;
P;2;Czy sygnały osoby kierującej ruchem mają pierwszeństwo przed światłami i znakami?;;T;Najpierw osoba kierująca ruchem, potem sygnalizacja, a na końcu znaki.;
P;2;Czy na skrzyżowaniu równorzędnym tramwaj ma pierwszeństwo przed samochodem bez względu na stronę, z której jedzie?;;T;Na skrzyżowaniu równorzędnym tramwaj ma pierwszeństwo przed innymi pojazdami.;
P;1;Czy zimą wolno jechać autem, którego dach i szyby są zasypane śniegiem?;;N;Auto trzeba odśnieżyć: śnieg ogranicza widoczność i może spaść na innych.;
P;1;Czy po zmroku pieszy idący drogą poza obszarem zabudowanym musi mieć element odblaskowy?;;T;Wyjątkiem jest droga dla pieszych lub chodnik.;
P;1;Czy na kołach jednej osi wolno założyć opony o różnej rzeźbie bieżnika?;;N;Na kołach jednej osi muszą być opony tej samej konstrukcji i z taką samą rzeźbą bieżnika.;
S;3;Z jaką prędkością wolno jechać samochodem osobowym w obszarze zabudowanym, jeśli znaki nie mówią inaczej?;50 km/h/60 km/h w godzinach 23–5/40 km/h;A;W obszarze zabudowanym przez całą dobę obowiązuje 50 km/h.;z:D42
S;3;Jaka jest największa dozwolona prędkość samochodu osobowego na autostradzie w Polsce?;120 km/h/140 km/h/130 km/h;B;Na autostradzie limit dla auta osobowego to 140 km/h.;z:D9
S;3;Z jaką prędkością wolno jechać w strefie zamieszkania?;Do 20 km/h/Do 30 km/h/Do 40 km/h;A;W strefie zamieszkania limit to 20 km/h.;z:D40
S;3;Jaka prędkość obowiązuje auto osobowe na dwujezdniowej drodze ekspresowej?;100 km/h/120 km/h/140 km/h;B;Na dwujezdniowej ekspresówce limit to 120 km/h, a na jednojezdniowej 100 km/h.;z:D7
S;3;Dojeżdżasz do skrzyżowania równorzędnego i chcesz jechać prosto. Komu ustępujesz?;Pojazdom z lewej strony/Pojazdom z prawej strony/Nikomu, bo jedziesz prosto;B;Obowiązuje reguła prawej ręki.;z:A5
S;3;Prędkość rośnie dwukrotnie. Jak zmienia się droga hamowania?;Rośnie około dwa razy/Rośnie około cztery razy/Nie zmienia się;B;Droga hamowania zależy od kwadratu prędkości.;
S;3;Co oznacza migające czerwone światło na przejeździe kolejowym?;Zwolnij i jedź ostrożnie/Zakaz wjazdu na przejazd/Przejazd jest nieczynny;B;Migające czerwone światło zabrania wjazdu, także gdy zapory są jeszcze podniesione.;s:tory
S;3;Auto wpada w poślizg przednich kół i jedzie prosto mimo skręconej kierownicy. Co robisz?;Skręcasz kierownicę jeszcze mocniej/Zdejmujesz nogę z gazu i lekko zmniejszasz skręt/Dodajesz gazu;B;Koła odzyskają przyczepność, gdy auto zwolni, a skręt będzie mniejszy.;s:snieg
S;3;Jaka jest minimalna odległość od auta z przodu na autostradzie przy 120 km/h, gdy nie wyprzedzasz?;30 m/60 m/100 m;B;Odstęp w metrach musi być nie mniejszy niż połowa prędkości w km/h.;z:D9
S;3;Jak zachowasz się, gdy z tyłu, w korku na autostradzie, zbliża się pojazd uprzywilejowany?;Zostajesz na środku pasa/Lewy pas zjeżdża do lewej, pozostałe do prawej/Wszyscy zjeżdżają na pas awaryjny;B;Tak powstaje korytarz życia między skrajnym lewym pasem a pasem obok.;
S;3;Docierasz na miejsce wypadku przed innymi. Od czego zaczynasz?;Od przesunięcia pojazdów/Od zabezpieczenia miejsca i własnego bezpieczeństwa/Od zrobienia zdjęć;B;Najpierw bezpieczeństwo: światła awaryjne, kamizelka, trójkąt. Potem pomoc i telefon 112.;
S;3;Osoba nieprzytomna oddycha prawidłowo. Co robisz?;Zaczynasz uciskać klatkę piersiową/Układasz ją w pozycji bezpiecznej i kontrolujesz oddech/Podajesz jej wodę;B;Gdy oddech jest prawidłowy i nie podejrzewasz urazu kręgosłupa, układasz osobę w pozycji bezpiecznej.;
S;3;W jakim rytmie prowadzi się resuscytację dorosłego?;15 uciśnięć i 2 oddechy/30 uciśnięć i 2 oddechy/30 uciśnięć i 5 oddechów;B;U dorosłego stosuje się 30 uciśnięć na 2 oddechy, w tempie 100–120 na minutę.;
S;3;Jedziesz po rondzie i chcesz z niego zjechać. Kiedy włączasz prawy kierunkowskaz?;Przy wjeździe na rondo/Po minięciu zjazdu poprzedzającego Twój/Nie trzeba go włączać;B;Sygnalizujesz zamiar opuszczenia ronda, czyli zmianę kierunku jazdy.;s:rondo
S;3;Dziecko o wzroście 140 cm jedzie z tyłu samochodem. Jak należy je przewozić?;W foteliku lub na siedzisku dopasowanym do wzrostu i wagi/Wystarczą same pasy/Na kolanach dorosłego;A;Fotelik lub inne urządzenie przytrzymujące jest wymagane do 150 cm wzrostu, z kilkoma wyjątkami.;
S;3;Co zrobisz, gdy zapory na przejeździe zaczną się opuszczać?;Przyspieszysz, by zdążyć/Zatrzymasz się przed przejazdem/Ominiesz zapory slalomem;B;Wjazd za opuszczające się zapory jest zabroniony.;s:tory
S;3;Czym skutkuje jazda ze zbyt niskim ciśnieniem w oponach?;Krótszą drogą hamowania/Gorszym prowadzeniem i szybszym zużyciem opon/Mniejszym zużyciem paliwa;B;Opona się przegrzewa, zużywa na krawędziach, a auto gorzej reaguje na kierownicę.;
S;3;Na mokrej drodze czujesz, że kierownica stawia nagle mały opór, a auto płynie. Co robisz?;Gwałtownie hamujesz/Zdejmujesz nogę z gazu i trzymasz prosto kierownicę/Przyspieszasz;B;To aquaplaning. Auto odzyska przyczepność, gdy zwolni.;s:deszcz
S;2;W jakiej odległości od przejścia dla pieszych nie wolno się zatrzymać?;Mniejszej niż 5 m/Mniejszej niż 10 m/Mniejszej niż 20 m;B;Zakaz obowiązuje na przejściu i w odległości mniejszej niż 10 m przed nim, a na drodze dwukierunkowej także za nim.;z:D6
S;2;W jakiej odległości od skrzyżowania nie wolno się zatrzymać?;Mniejszej niż 5 m/Mniejszej niż 10 m/Mniejszej niż 25 m;B;Zakaz obejmuje skrzyżowanie i 10 m od niego.;
S;2;W jakiej odległości od słupka przystanku nie wolno się zatrzymywać?;Mniejszej niż 10 m/Mniejszej niż 15 m/Mniejszej niż 30 m;B;Zakaz wynosi 15 m od słupka lub tablicy, a na przystanku z zatoką — na całej jej długości.;z:D15
S;2;Jaką szerokość chodnika trzeba zostawić pieszym, parkując na nim auto osobowe?;Co najmniej 1 m/Co najmniej 1,5 m/Co najmniej 2 m;B;Pieszym musi zostać co najmniej 1,5 m.;
S;2;Kiedy wolno używać tylnych świateł przeciwmgłowych?;Zawsze w deszczu/Gdy widoczność spada poniżej 50 m/Każdej nocy;B;Przy lepszej widoczności oślepiają jadących z tyłu.;
S;2;Jaka jest najmniejsza dozwolona głębokość bieżnika opon samochodu osobowego?;1 mm/1,6 mm/3 mm;B;Minimum prawne to 1,6 mm. Opony zimowe najlepiej wymienić przy około 4 mm.;
S;2;Na jaką odległość od pojazdu ustawisz trójkąt na zwykłej drodze poza obszarem zabudowanym?;1 m/30–50 m/100 m;B;W obszarze zabudowanym najdalej 1 m za autem, poza nim 30–50 m, a na autostradzie i ekspresówce 100 m.;
S;2;Jaki minimalny odstęp trzeba zachować, wyprzedzając rowerzystę?;0,5 m/1 m/2 m;B;Przepisy wymagają co najmniej 1 m. Przy większej prędkości zostaw więcej.;z:A24
S;2;Tylne koła zaczynają uciekać w lewo. W którą stronę skręcisz kierownicę?;W prawo/W lewo/Trzymasz prosto i hamujesz;B;Kierownicę kontruje się w stronę, w którą ucieka tył auta.;s:snieg
S;2;Co oznacza ten znak?;Zakaz wjazdu/Zakaz ruchu w obu kierunkach/Koniec zakazów;B;B-1 zabrania ruchu w obu kierunkach.;z:B1
S;2;Gdzie obowiązuje to ograniczenie prędkości?;Tylko do najbliższego skrzyżowania/W całej strefie, aż do znaku końca strefy/Przez 500 metrów;B;Znak B-43 obowiązuje do znaku B-44, także za skrzyżowaniami.;z:B43
S;2;Do którego miejsca obowiązuje ten znak?;Do najbliższego skrzyżowania lub znaku odwołującego/Przez 100 metrów/Do końca miejscowości;A;Ograniczenie B-33 odwołuje skrzyżowanie, znak B-34 lub B-42 oraz inny znak zmieniający limit.;z:B33
S;2;Co oznacza ten znak?;Ruch jednokierunkowy/Początek ruchu dwukierunkowego/Zakaz wyprzedzania;B;A-20 ostrzega, że zaczyna się odcinek o ruchu dwukierunkowym.;z:A20
S;2;Co oznacza ten znak?;Skrzyżowanie z drogą podporządkowaną po prawej stronie/Skrzyżowanie równorzędne/Wjazd na drogę ekspresową;A;A-6b ostrzega o drodze podporządkowanej z prawej strony.;z:A6b
S;2;Pojazd przed Tobą wyrzuca śnieg i sól, a pas za nim jest odśnieżony. Jak jedziesz?;Wyprzedzasz jak najszybciej/Trzymasz duży odstęp i jedziesz za nim/Jedziesz tuż za nim;B;Odśnieżony pas jest najbezpieczniejszy, a odstęp chroni przed solą i nagłym hamowaniem.;s:plug
S;1;Gdy zimą na jezdni leży śnieg, jak najlepiej ruszać?;Z wysokimi obrotami/Delikatnie, z małym gazem/Z zaciągniętym hamulcem ręcznym;B;Mocny gaz zrywa przyczepność i koła się ślizgają.;s:snieg
S;1;Co oznacza czerwona kontrolka ciśnienia oleju podczas jazdy?;Można dojechać do domu/Trzeba zatrzymać się i wyłączyć silnik/Trzeba uzupełnić płyn do spryskiwaczy;B;Brak ciśnienia oleju szybko niszczy silnik.;
S;1;Jak jeździć, aby zużywać mniej paliwa?;Na wysokich obrotach/Płynnie, przewidując sytuację na drodze/Często hamując i przyspieszając;B;Płynna jazda i hamowanie silnikiem zmniejszają zużycie paliwa.;
S;1;Jakie światła włączysz, gdy auto zepsuje się na jezdni?;Drogowe/Awaryjne/Przeciwmgłowe tylne;B;Światła awaryjne ostrzegają innych, a potem ustawiasz trójkąt.;
S;1;Co sprawdzisz przed ruszeniem w drogę?;Ustawienie fotela, lusterek i pasy/Tylko poziom paliwa/Tylko radio;A;Dobre ustawienie fotela i lusterek daje kontrolę nad autem i widoczność.;
S;1;Jak ustawisz zagłówek?;Tak, by jego środek był na wysokości karku/Tak, by górna krawędź była na wysokości czubka głowy/Jak najniżej;B;Zbyt niski zagłówek nie ochroni szyi przy uderzeniu z tyłu.;
S;1;Co oznacza ten znak?;Parking/Pierwszeństwo przejazdu/Przystanek;A;D-18 wskazuje parking.;z:D18`.split('\n').map((w, i) => { const [t, p, tresc, odp, ok, opis, ob] = w.split(';'); return { id: i, typ: t, pkt: +p, tresc, odp: t === 'P' ? ['Tak', 'Nie'] : odp.split(/\/(?!h)/), ok: t === 'P' ? (ok === 'T' ? 0 : 1) : 'ABC'.indexOf(ok), opis, znak: ob && ob.startsWith('z:') ? ob.slice(2) : null, scena: ob && ob.startsWith('s:') ? ob.slice(2) : null }; });
/* zestaw egzaminacyjny: 20 podstawowych (10×3, 6×2, 4×1) i 12 specjalistycznych (6×3, 4×2, 2×1) = 74 pkt */
const UKLAD_EGZ = { P: [[3, 10], [2, 6], [1, 4]], S: [[3, 6], [2, 4], [1, 2]] };
function losujEgzamin() { const tas = t => { t = t.slice(); for (let i = t.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [t[i], t[j]] = [t[j], t[i]]; } return t; }; return ['P', 'S'].flatMap(k => tas(UKLAD_EGZ[k].flatMap(([p, n]) => tas(PYTANIA.filter(q => q.typ === k && q.pkt === p)).slice(0, n)))); }
if (typeof module !== 'undefined') module.exports = { PYTANIA, SCENY, losujEgzamin };
