/* Katalog znaków: kod | nazwa | znaczenie. Grafika urzędowa jest w pliku znaki-grafika.js. */
'use strict';
const KATEGORIE = { A: 'Ostrzegawcze', B: 'Zakazu', C: 'Nakazu', D: 'Informacyjne', T: 'Tabliczki' };
const ZNAKI = {};
`A1|Niebezpieczny zakręt w prawo|Uprzedza o zakręcie, którego nie da się przejechać bez zwolnienia. Hamuj przed łukiem, nie w łuku.
A2|Niebezpieczny zakręt w lewo|Uprzedza o ostrym łuku w lewo. Zwolnij wcześniej i trzymaj się prawej strony.
A3|Niebezpieczne zakręty, pierwszy w prawo|Seria co najmniej dwóch zakrętów. Nie przyspieszaj po pierwszym.
A4|Niebezpieczne zakręty, pierwszy w lewo|Seria co najmniej dwóch zakrętów, z których pierwszy prowadzi w lewo.
A5|Skrzyżowanie dróg|Skrzyżowanie, na którym pierwszeństwa nie określają znaki. Obowiązuje reguła prawej ręki.
A6a|Skrzyżowanie z drogą podporządkowaną po obu stronach|Jedziesz drogą z pierwszeństwem, ale z obu stron mogą wyjechać pojazdy.
A6b|Skrzyżowanie z drogą podporządkowaną po prawej stronie|Masz pierwszeństwo przed wyjeżdżającymi z prawej. Mimo to obserwuj wlot.
A6c|Skrzyżowanie z drogą podporządkowaną po lewej stronie|Masz pierwszeństwo przed wyjeżdżającymi z lewej.
A6d|Wlot drogi jednokierunkowej z prawej strony|Z prawej strony włącza się ruch z drogi jednokierunkowej, zwykle z łącznicy.
A6e|Wlot drogi jednokierunkowej z lewej strony|Z lewej strony włącza się ruch z drogi jednokierunkowej.
A7|Ustąp pierwszeństwa|Ustępujesz pojazdom na drodze, do której dojeżdżasz. Zatrzymanie jest konieczne tylko wtedy, gdy ktoś jedzie.
A8|Skrzyżowanie o ruchu okrężnym|Uprzedza o rondzie. Zwolnij i przygotuj się do ustąpienia pierwszeństwa.
A9|Przejazd kolejowy z zaporami|Uprzedza o przejeździe z zaporami lub półzaporami.
A10|Przejazd kolejowy bez zapór|Uprzedza o przejeździe bez zapór. Sam musisz się upewnić, że nic nie jedzie.
A11|Nierówna droga|Poprzeczne nierówności, przełomy lub wyboje. Zwolnij i trzymaj mocno kierownicę.
A11a|Próg zwalniający|Wypukłość jezdni wymuszająca wolną jazdę.
A12a|Zwężenie jezdni dwustronne|Jezdnia zwęża się z obu stron.
A12b|Zwężenie jezdni prawostronne|Jezdnia zwęża się z prawej strony.
A12c|Zwężenie jezdni lewostronne|Jezdnia zwęża się z lewej strony.
A13|Ruchomy most|Most zwodzony lub obrotowy. Bądź gotów się zatrzymać.
A14|Roboty na drodze|Na jezdni mogą być ludzie, maszyny i zwężenia.
A15|Śliska jezdnia|Jezdnia może być śliska, zwłaszcza gdy jest mokra. Unikaj gwałtownych ruchów.
A16|Przejście dla pieszych|Uprzedza o przejściu dla pieszych. Zwolnij i obserwuj pobocza.
A17|Dzieci|Miejsce szczególnie uczęszczane przez dzieci, na przykład szkoła.
A18a|Zwierzęta gospodarskie|Na drodze mogą pojawić się krowy, konie lub owce.
A18b|Zwierzęta dzikie|Możliwe nagłe wtargnięcie sarny, dzika lub łosia. Najgorzej o świcie i o zmierzchu.
A19|Boczny wiatr|Silne podmuchy z boku. Trzymaj kierownicę obiema rękami.
A20|Odcinek jezdni o ruchu dwukierunkowym|Kończy się ruch jednokierunkowy — zaraz pojawią się pojazdy z naprzeciwka.
A21|Tramwaj|Miejsce, w którym tory przecinają jezdnię lub tramwaj włącza się do ruchu.
A22|Niebezpieczny zjazd|Stromy zjazd. Hamuj silnikiem, na niższym biegu.
A23|Stromy podjazd|Stromy podjazd. Uważaj na wolno jadące pojazdy.
A24|Rowerzyści|Na jezdnię mogą wyjechać rowerzyści z drogi dla rowerów.
A25|Spadające odłamki skalne|Na jezdni mogą leżeć kamienie.
A27|Nabrzeże lub brzeg rzeki|Droga kończy się lub biegnie przy wodzie.
A28|Sypki żwir|Spod kół mogą odpryskiwać kamienie. Zwolnij i zwiększ odstęp.
A29|Sygnały świetlne|Uprzedza o sygnalizacji świetlnej.
A30|Inne niebezpieczeństwo|Niebezpieczeństwo opisane na tabliczce lub widoczne na miejscu.
A31|Niebezpieczne pobocze|Pobocze jest miękkie, wysokie lub obniżone. Nie zjeżdżaj na nie kołami.
A32|Oszronienie jezdni|Możliwa gołoledź lub szron, zwłaszcza na mostach.
A33|Zator drogowy|Na drodze tworzą się korki. Uważaj na koniec kolejki.
A34|Wypadek drogowy|Miejsce wypadku. Zwolnij i jedź według poleceń służb.
B1|Zakaz ruchu w obu kierunkach|Nie wolno wjeżdżać z żadnej strony. Wyjątki podaje tabliczka.
B2|Zakaz wjazdu|Nie wolno wjechać od tej strony. Stoi zwykle na końcu ulicy jednokierunkowej.
B3|Zakaz wjazdu pojazdów silnikowych|Nie dotyczy motocykli jednośladowych.
B3a|Zakaz wjazdu autobusów|Dotyczy autobusów.
B4|Zakaz wjazdu motocykli|Dotyczy motocykli.
B5|Zakaz wjazdu samochodów ciężarowych|Dotyczy ciężarówek. Znak z masą dotyczy pojazdów o większej dopuszczalnej masie całkowitej.
B9|Zakaz wjazdu rowerów|Zakaz ruchu rowerów na jezdni i poboczu.
B15|Zakaz wjazdu pojazdów o szerokości ponad … m|Liczy się szerokość pojazdu razem z ładunkiem.
B16|Zakaz wjazdu pojazdów o wysokości ponad … m|Liczy się wysokość razem z ładunkiem, na przykład z rowerem na dachu.
B18|Zakaz wjazdu pojazdów o rzeczywistej masie całkowitej ponad … t|Liczy się faktyczna masa w tej chwili, a nie ta z dowodu.
B20|Stop|Zatrzymaj się całkowicie przed linią, a gdy jej nie ma — tam, gdzie dobrze widzisz drogę. Potem ustąp pierwszeństwa.
B21|Zakaz skręcania w lewo|Obowiązuje na najbliższym skrzyżowaniu. Zabrania też zawracania.
B22|Zakaz skręcania w prawo|Obowiązuje na najbliższym skrzyżowaniu.
B23|Zakaz zawracania|Zabrania zawracania do najbliższego skrzyżowania włącznie. Skręt w lewo jest dozwolony.
B24|Koniec zakazu zawracania|Odwołuje znak B-23.
B25|Zakaz wyprzedzania|Zabrania wyprzedzania pojazdów silnikowych wielośladowych.
B26|Zakaz wyprzedzania przez samochody ciężarowe|Dotyczy ciężarówek o masie ponad 3,5 t.
B27|Koniec zakazu wyprzedzania|Odwołuje zakaz B-25.
B29|Zakaz używania sygnałów dźwiękowych|Klaksonu wolno użyć tylko w razie bezpośredniego niebezpieczeństwa.
B31|Pierwszeństwo dla nadjeżdżających z przeciwka|Nie wjeżdżaj na zwężenie, jeśli zmusiłbyś jadących z przeciwka do zatrzymania.
B33|Ograniczenie prędkości|Obowiązuje do najbliższego skrzyżowania albo do znaku odwołującego.
B34|Koniec ograniczenia prędkości|Odwołuje znak B-33.
B35|Zakaz postoju|Zabrania postoju, czyli unieruchomienia na dłużej niż minutę. Zatrzymać się wolno.
B36|Zakaz zatrzymywania się|Zabrania zatrzymywania się i postoju po tej stronie drogi, po której stoi.
B37|Zakaz postoju w dni nieparzyste|Dotyczy strony drogi, po której znak stoi.
B38|Zakaz postoju w dni parzyste|Dotyczy strony drogi, po której znak stoi.
B39|Strefa ograniczonego postoju|Zakaz postoju w całej strefie, aż do znaku B-40.
B40|Koniec strefy ograniczonego postoju|Odwołuje znak B-39.
B41|Zakaz ruchu pieszych|Piesi nie mogą iść po tej stronie drogi.
B42|Koniec zakazów|Odwołuje zakaz wyprzedzania i ograniczenia prędkości ustalone wcześniejszymi znakami.
B43|Strefa ograniczonej prędkości|Limit obowiązuje w całej strefie, także za skrzyżowaniami, aż do znaku B-44.
B44|Koniec strefy ograniczonej prędkości|Odwołuje znak B-43.
C1|Nakaz jazdy w prawo przed znakiem|Skręć w prawo jeszcze przed znakiem.
C2|Nakaz jazdy w prawo za znakiem|Skręć w prawo za znakiem.
C3|Nakaz jazdy w lewo przed znakiem|Skręć w lewo jeszcze przed znakiem.
C4|Nakaz jazdy w lewo za znakiem|Skręć w lewo za znakiem.
C5|Nakaz jazdy prosto|Na skrzyżowaniu wolno jechać tylko prosto.
C6|Nakaz jazdy prosto lub w prawo|Nie wolno skręcić w lewo ani zawrócić.
C7|Nakaz jazdy prosto lub w lewo|Nie wolno skręcić w prawo.
C8|Nakaz jazdy w prawo lub w lewo|Nie wolno jechać prosto.
C9|Nakaz jazdy z prawej strony znaku|Omiń wysepkę lub przeszkodę z prawej strony.
C10|Nakaz jazdy z lewej strony znaku|Omiń przeszkodę z lewej strony.
C11|Nakaz jazdy z prawej lub z lewej strony znaku|Przeszkodę wolno ominąć z obu stron.
C12|Ruch okrężny|Wyspę objeżdżasz zgodnie ze strzałkami. Sam znak nie daje pierwszeństwa na rondzie — daje je dopiero razem z A-7.
C13|Droga dla rowerów|Rowerzysta jedzie tą drogą, jeśli prowadzi ona w kierunku, w którym jedzie.
C13a|Koniec drogi dla rowerów|Kończy się droga dla rowerów.
C14|Prędkość minimalna|Jedź co najmniej z podaną prędkością, o ile pozwalają na to warunki.
C15|Koniec prędkości minimalnej|Odwołuje znak C-14.
C16|Droga dla pieszych|Piesi mają obowiązek korzystać z tej drogi.
C13_16|Droga dla pieszych i rowerów|Wspólna droga. Rowerzysta ustępuje pieszym.
C18|Nakaz używania łańcuchów przeciwpoślizgowych|Łańcuchy na co najmniej dwóch kołach napędowych.
D1|Droga z pierwszeństwem|Masz pierwszeństwo na skrzyżowaniach. Tabliczka T-6a pokazuje, gdy droga skręca.
D2|Koniec drogi z pierwszeństwem|Od tego miejsca pierwszeństwo wynika z innych znaków albo z reguły prawej ręki.
D3|Droga jednokierunkowa|Ruch odbywa się tylko w kierunku strzałki.
D4a|Droga bez przejazdu|Droga nie ma wyjazdu na drugim końcu.
D4b|Wjazd na drogę bez przejazdu|Pokazuje, która z ulic przy skrzyżowaniu jest ślepa.
D5|Pierwszeństwo na zwężonym odcinku jezdni|Masz pierwszeństwo przed jadącymi z przeciwka.
D6|Przejście dla pieszych|Wskazuje miejsce przechodzenia. Pieszy na przejściu i wchodzący na nie ma pierwszeństwo.
D6a|Przejazd dla rowerzystów|Wskazuje miejsce przejazdu rowerzystów przez jezdnię.
D6b|Przejście dla pieszych i przejazd dla rowerzystów|Połączone przejście i przejazd.
D7|Droga ekspresowa|Auto osobowe: do 100 km/h na jednojezdniowej i do 120 km/h na dwujezdniowej.
D8|Koniec drogi ekspresowej|Wracają ogólne zasady i limity.
D9|Autostrada|Auto osobowe do 140 km/h. Zakaz zawracania, cofania i zatrzymywania poza wyznaczonymi miejscami.
D10|Koniec autostrady|Wracają ogólne zasady i limity.
D11|Pas ruchu dla autobusów|Pas dla autobusów i innych pojazdów wskazanych na znaku.
D13|Początek pasa ruchu powolnego|Wolniejsze pojazdy zjeżdżają na dodatkowy pas.
D14|Koniec pasa ruchu|Twój pas się kończy. Przy zmniejszonej prędkości pojazdy wjeżdżają naprzemiennie, na suwak.
D15|Przystanek autobusowy|Zakaz zatrzymywania się bliżej niż 15 m od słupka, z krótkim wyjątkiem dla wsiadających i wysiadających.
D17|Przystanek tramwajowy|Gdy nie ma wysepki, zatrzymaj się i przepuść pasażerów idących do tramwaju lub z niego.
D18|Parking|Miejsce przeznaczone na postój pojazdów.
D18b|Parking zadaszony|Parking pod dachem lub w garażu.
D19|Postój taksówek|Miejsce tylko dla taksówek.
D21|Szpital|W pobliżu jest szpital. Nie hałasuj bez potrzeby.
D23|Stacja paliwowa|W pobliżu zatankujesz auto.
D34|Punkt informacji turystycznej|Miejsce z informacją dla podróżnych.
D37|Tunel|W tunelu włącz światła. Nie zawracaj, nie cofaj i nie zatrzymuj się bez potrzeby.
D40|Strefa zamieszkania|Do 20 km/h. Pieszy ma pierwszeństwo na całej szerokości drogi, a parkować wolno tylko w wyznaczonych miejscach.
D41|Koniec strefy zamieszkania|Wyjeżdżając, włączasz się do ruchu — ustąp wszystkim.
D42|Obszar zabudowany|Obowiązuje 50 km/h, chyba że znak mówi inaczej.
D43|Koniec obszaru zabudowanego|Na zwykłej drodze jednojezdniowej wolno jechać do 90 km/h.
D44|Strefa płatnego parkowania|Za postój trzeba zapłacić w podanych godzinach.
D45|Koniec strefy płatnego parkowania|Dalej opłata nie obowiązuje.
D46|Droga wewnętrzna|Zasady ruchu ustala zarządca terenu.
D51|Automatyczna kontrola prędkości|W pobliżu stoi fotoradar.
D52|Strefa ruchu|Obowiązują przepisy drogowe, choć to nie jest droga publiczna.
D53|Koniec strefy ruchu|Wyjeżdżając, włączasz się do ruchu.
D54|Strefa czystego transportu|Wjazd tylko dla pojazdów spełniających wymagania strefy.
T5|Tabliczka początku drogi krętej|Umieszczana pod A-3 lub A-4, wskazuje początek odcinka z wieloma zakrętami.
T22|Tabliczka „nie dotyczy rowerów”|Znak nad tabliczką nie obowiązuje rowerzystów.`.split('\n').forEach(w => { const [id, nazwa, opis] = w.split('|'); ZNAKI[id] = { id, nazwa, opis, kat: id[0], kod: id.replace(/^([A-Z])(\d+)([a-z]?)/, '$1-$2$3').replace('_16', '/C-16') }; });
if (typeof module !== 'undefined') module.exports = { ZNAKI };
