// WUU.DESIGN – dane do uzupełnienia (powierzchnie, lata, zakresy, terminy, opinia).
//
// Jak uzupełnić: wpisz wartość między cudzysłowy, np.  pow: "120"  albo  rok: "2025".
// Puste pole ("") znaczy: tego fragmentu nie pokazujemy na stronie (razem z kropkami
// i separatorami wokół niego). Gdy wpiszesz wartość, pojawia się sama, na wszystkich
// podstronach, na których występuje.
//
// Powierzchnie: same liczby (strona dopisze "m²"), np. "95".
// Czasy: same liczby tygodni lub zakres (strona dopisze "tygodni"), np. "12" albo "10–14".
window.WUU_DANE = {
  // Klinika medyczna, Brzeg (strona główna, Realizacje, Pod klucz)
  klinika:    { pow: "", rok: "" },
  // Dom jednorodzinny, Lędziny (strona główna): metraż i zakres prac, np. "projekt i meble"
  ledziny:    { pow: "", zakres: "" },
  // Dom jednorodzinny, Jabłonica (Realizacje)
  jablonica:  { pow: "" },
  // Apartament na wynajem, ul. Targowa (Realizacje, Wnętrza)
  apartament: { pow: "" },
  // Mieszkanie, Warszawa (Realizacje)
  warszawa:   { pow: "", rok: "" },
  // Siłownia (Realizacje): miasto, powierzchnia, rok
  silownia:   { miasto: "", pow: "", rok: "" },
  // Kuchnia, Nowy Targ (Realizacje)
  nowytarg:   { rok: "" },
  // Dom jednorodzinny, Turawa (Wnętrza)
  turawa:     { pow: "" },
  // Mieszkanie, Kraków (Wnętrza)
  krakow:     { pow: "" },
  // Orientacyjny czas realizacji (Pod klucz, Proces)
  czas:       { mieszkanie: "", dom: "" },
  // Czas produkcji mebli (Meble)
  meble:      { czas: "" },
  // Opinia klienta (Realizacje): sam cytat; blok pojawia się dopiero po wpisaniu
  opinia:     { tekst: "" }
};
