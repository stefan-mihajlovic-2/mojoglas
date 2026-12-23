# Oglas na klik — Android aplikacija

Mobilna aplikacija je napravljena u Expo + React Native + TypeScript (TSX). Koristi postojeći API sajta i postojeću Turso bazu; ne pravi novu bazu.

## Pokretanje

Iz foldera `mobile`:

```bash
npm install
npx expo start
```

Skeniraj QR kod aplikacijom Expo Go ili pokreni Android emulator.

## Pravljenje APK-a

Potrebni su Node.js, EAS CLI i Expo nalog:

```bash
npm install -g eas-cli
eas login
eas build -p android --profile preview
```

Profil `preview` pravi APK za direktnu instalaciju. Profil `production` pravi Android App Bundle za Play Store.

## API

API adresa je podešena u `src/api.ts` na:

`https://www.oglasnaklik.iz.rs`

Trenutno su povezani učitavanje oglasa, prijava i registracija. Sledeći korak je izrada kompletnog toka naloga i mobilnih ekrana.

**Bezbednosna napomena:** postojeći API trenutno prima ID korisnika u pojedinim zahtevima umesto da svuda proverava serversku sesiju/token. Pre javnog objavljivanja aplikacije treba dodati bezbednu autentifikaciju i proveru vlasništva na serveru.
