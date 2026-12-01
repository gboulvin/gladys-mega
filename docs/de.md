# Mega

Berechnet in Gladys die Kosten Ihrer variablen und dynamischen Mega-Stromverträge (Belgien).

## Installation

Öffnen Sie in Gladys **Integrationen** und den Store für externe Integrationen, suchen Sie **Mega** und klicken Sie auf **Installieren**. Warten Sie, bis der Container gestartet ist.

## Konfiguration

Öffnen Sie den Reiter **Konfiguration**.

- **ENTSO-E-Sicherheitstoken** (nur dynamische Verträge): Erstellen Sie ein kostenloses Konto auf der [ENTSO-E-Transparenzplattform](https://transparency.entsoe.eu/) und fordern Sie ein Token an. Es dient zum Lesen des belgischen Day-Ahead-Strompreises.
- **Aktualisierungsintervall**: wie oft die Preise abgerufen werden (mindestens 15 Minuten, standardmäßig 60).

Die Schaltfläche **Spotpreise aktualisieren** ruft sie sofort ab.

## Verwendung

Wählen Sie im Gladys-Assistenten für Energieverträge eine Mega-Vorlage:

- **Mega variabel**: Geben Sie den Energiepreis des Monats (€/kWh) und Ihre MwSt. ein. Aktualisieren Sie den Vertrag, wenn Mega den Monatstarif ändert.
- **Mega dynamisch**: Der Preis folgt dem Spotpreis: `Koeffizient × Spotpreis + Marge` (€/kWh), zuzüglich MwSt. Tragen Sie Koeffizient und Marge aus Ihrem Mega-Vertrag ein. Die Integration füllt den Kalender `spot-be` mit den belgischen Day-Ahead-Preisen; ein Intervall ohne veröffentlichten Preis wird später bewertet, nie mit null. Ein negativer Spotpreis wird mit null bewertet, da Gladys keine negativen Kosten akzeptiert.

Die Formeln sind allgemein gehalten: Prüfen Sie sie anhand Ihres Vertrags und Ihrer Rechnungen.

## Szenen und Dashboards

- **Auslöser** _Spotpreise aktualisiert_: wird ausgelöst, wenn neue Preise veröffentlicht werden. Filter nach negativen Preisen; Variablen: Anzahl Intervalle, niedrigster und höchster Preis, negative Preise.
- **Aktion** _Spotpreise aktualisieren_: ruft die Preise sofort ab (Ausgaben: Intervalle, niedrigster und höchster Preis).
- **Widget** _Spotpreise_: aktueller Spotpreis, Token-Status, letzte Aktualisierung und eine Aktualisieren-Schaltfläche.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-mega/issues).
