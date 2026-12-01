# Brandlarm CAD

Ritprogram för brandlarm i webbläsaren: serviceritningar och orienteringsritningar enligt SBF 110:8 (eller 110:7), för dator, iPad och telefon.

**Öppna programmet:** https://karlsvenniklas-dot.github.io/cad/

## Vad det gör

- Ritar sektioner, detektorer, larmknappar, larmdon och kabelvägar ovanpå en inlagd planritning (bild, foto eller PDF).
- Adresserbart eller konventionellt system, automatisk sektionering, adressering och kabelväg.
- Kontroll mot SBF 110:8 eller 110:7 med hänvisning till avsnitt.
- Försättsblad, funktionsbeskrivning, situationsplan och planblad i serviceritningens stil, export till PDF och DXF.
- Läser in en CAD-ritad serviceritning (PDF) och gör sektioner, symboler och adresser till ändringsbara objekt.
- Serviceläge med provningsprotokoll, BL 401, dB-mätpunkter och servicerapport.
- Underlag till anläggarintyg och jämförelse mot ett befintligt intyg (Word).

Allt sparas lokalt i webbläsaren. Spara en projektfil under Projekt för att flytta ett objekt mellan enheter.

## Fungerar bara inne i Claude

AI-tolkning av inskannade ritningar och molnsynk mellan enheter använder Claude och fungerar inte på den här webbsidan. Allt annat fungerar.

## Bygga

Källkoden ligger i `src/`. `index.html` byggs ihop av källfilerna, symbolerna och exemplet:

```
python3 build.py
```

## Observera

Programmets kontroll ersätter inte granskning av behörig projektör enligt SBF 110:8 avsnitt 6.16.1. Gränsvärden för centralapparater ska stämmas av mot tillverkarens datablad.
