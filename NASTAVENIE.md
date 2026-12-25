# Nastavenie portfólia a adminu

Stránka funguje na GitHub Pages. Na spoločné uloženie projektov a bezpečné
prihlásenie potrebuje vlastný Supabase projekt. Kým nie je nakonfigurovaný,
zobrazujú sa pôvodné projekty a administrácia neukladá zmeny.

1. Vytvor projekt na [Supabase](https://supabase.com/). V jeho SQL Editore
   **raz** spusti celý obsah súboru `supabase-setup.sql`. Vytvoria sa tabuľky,
   pravidlá prístupu, verejný bucket pre obrázky a štyri pôvodné projekty.
2. V Authentication vypni verejnú registráciu používateľov. V časti Users
   vytvor účet správcu s vlastným silným heslom; zapni viacfaktorové overenie
   pre účet Supabase Dashboard. Používaj dôveryhodný počítač a odhlasuj sa.
3. V Authentication → Users skopíruj UUID vytvoreného účtu. V Table Editor
   vlož tento UUID do stĺpca `user_id` tabuľky `portfolio_admins`. Samotné
   prihlásenie bez tohto záznamu nezakladá oprávnenie na úpravy.
4. V Project Settings → API nájdi Project URL a **publishable key** (prípadne
   starší verejný `anon` kľúč). Zapíš ich do `portfolio-config.js`. Tento súbor
   je verejný: nikdy doň nevkladaj heslo, `service_role` ani secret kľúč.
5. Nahraj všetky súbory stránky do GitHub repozitára a zapni GitHub Pages cez
   Settings → Pages. Otvor stránku cez HTTPS a prihlás sa tlačidlom **Admin**
   vo footeri alebo cez `#admin`.
6. Over, že neprihlásený používateľ a iný prihlásený účet nedokážu meniť
   projekty ani nahrávať súbory. Over aj prihlásenie správcu, uloženie projektu,
   galériu a zobrazenie zmien v inom prehliadači. Práva vynucuje databáza a
   Storage cez RLS, nie skrytie tlačidla v stránke.

Fotky sú verejné. Do portfólia preto nahrávaj iba obsah určený na zverejnenie.
Odstránením fotky z projektu sa odstráni jej odkaz; súbor môže zostať v
Storage a v prípade potreby ho môžeš zmazať v Supabase Dashboard. URL a fotky
ostatných pôvodných projektov doplň cez admin, ak ich chceš zobrazovať.
Počiatočné ilustrácie sú existujúce HTML náhľady, nie skutočné screenshoty.

Kontaktný formulár je naďalej pôvodné demo a správy neodosiela.
