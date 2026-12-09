KUCHTÍK 1.2.1 – SEPARATE WEB-VERSION (TESTPAKET)

Diese Version basiert auf der bereitgestellten HTML-Datei 1.2. Die bestehende
Apps-Script-Bereitstellung und die Drive-Dateien bleiben unverändert.

1. Hosting: Neues GitHub-Repository für die Weboberfläche erstellen und die Dateien
   dieses Pakets in das Hauptverzeichnis hochladen. Unter Settings > Pages den
   gewünschten Branch und / (root) als Quelle einstellen. Die Webadresse notieren.
   Nur diese Dateien veröffentlichen, keine Rezept-JSON, Rezeptbilder, privaten
   Ordner-IDs oder Apps-Script-Dateien. Der Oberfläche-Code ist öffentlich sichtbar.
2. Google Cloud Console: eigenes Projekt wählen/erstellen; Google Drive API aktivieren.
   Unter Google Auth Platform die App konfigurieren, bei privatem Test "External"
   und Testing wählen, das eigene Google-Konto als Testnutzer hinzufügen.
   OAuth-Client vom Typ Web application erstellen. Als Authorized JavaScript origin
   den Ursprung der GitHub-Pages-Webadresse (https://<konto>.github.io, OHNE Pfad)
   eintragen. Keine Client-Secrets kopieren. Die Client-ID wird benötigt.
3. Die neue HTTPS-Webadresse in Safari oder Edge öffnen. "Google Drive einrichten"
   wählen, Client-ID und die zwei vorhandenen Ordner-IDs (Bibliothek und Bilder)
   eingeben und speichern. Die IDs sind im ursprünglichen Code.gs als libraryFolder
   und imageFolder hinterlegt. Danach "Mit Google Drive verbinden" wählen.
4. Berechtigungen prüfen: Der OAuth-Scope drive.readonly erlaubt dem Access-Token
   technisch Lesezugriff auf alle Drive-Dateien, die das angemeldete Konto lesen darf.
   Diese Implementierung fragt nur die beiden konfigurierten Ordner und passenden
   Dateinamen ab. Google kann bei einer nicht verifizierten Test-App Warnungen im
   Anmeldevorgang zeigen. Die Rezeptdateien bleiben privat. Für minimale Reichweite
   eignet sich ein separates Google-Konto mit Zugriff nur auf die Kuchtík-Ordner.
   Keine öffentlichen Freigaben anlegen. Zugriff kann über das Google-Konto widerrufen werden.
5. Vor einem Wechsel: Rezeptanzahl, deutsche/tschechische Kategorien, Rezeptbilder,
   Mengenrechner und Synchronisation auf dem Gerät überprüfen. Bei Fehlern die alte
   Apps-Script-Adresse verwenden. Auf iPhone anschließend die neue HTTPS-Webadresse
   in Safari öffnen > Teilen > Zum Home-Bildschirm > Hinzufügen.

Technische Unterschiede: Kein HtmlService-Wrapper, daher kein Apps-Script-Hinweis
in der neuen Oberfläche. App-Icon/Favicon und Manifest direkt im Hauptdokument.
Drive-Token nur im Arbeitsspeicher; nach Ablauf oder Neustart neu verbinden.
Die Konfiguration (keine Zugangsdaten/Token) wird lokal pro Browser gespeichert.
Rezept- und Bilddaten werden nur im Arbeitsspeicher zwischengespeichert, nicht mehr
im dauerhaften Browser-Cache. Manuelle JSON-Einfuhr bleibt ohne Drive-Konfiguration möglich.
Keine Offline-PWA zugesichert; kein Service Worker enthalten.

Prüfung: JS-Syntax, Bildabmessungen, unveränderte eingebettete Originalgrafiken,
Manifest-Dateipfade sowie simulierte Drive-API (Anmeldung, Bibliothek, Bild,
ungültige Namen und doppelte Dateien) erfolgreich. Browser-End-to-End-Test durch
Umgebungsbeschränkung blockiert; echte Google-Anmeldung, Safari und Bereitstellung
noch nicht getestet. Daher nur parallel zur funktionierenden Original-App einsetzen.
