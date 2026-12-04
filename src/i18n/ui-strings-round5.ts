/** Translations for the log viewer, .env comparer, certificate decoder and CSV analyzer. */
import type { TranslatedLocale } from './ui-strings';

type Row = Record<TranslatedLocale, string>;

export const ROUND5_STRINGS: Record<string, Row> = {
  // ---------- CSV analyzer ----------
  integer: { fr: 'entier', de: 'Ganzzahl', es: 'entero', pt: 'inteiro' },
  decimal: { fr: 'décimal', de: 'Dezimalzahl', es: 'decimal', pt: 'decimal' },
  'true/false': { fr: 'vrai/faux', de: 'wahr/falsch', es: 'verdadero/falso', pt: 'verdadeiro/falso' },
  date: { fr: 'date', de: 'Datum', es: 'fecha', pt: 'data' },
  email: { fr: 'e-mail', de: 'E-Mail', es: 'correo', pt: 'e-mail' },
  text: { fr: 'texte', de: 'Text', es: 'texto', pt: 'texto' },
  'Or drop a .csv or .tsv file': { fr: 'Ou déposez un fichier .csv ou .tsv', de: 'Oder eine .csv- oder .tsv-Datei ablegen', es: 'O suelta un archivo .csv o .tsv', pt: 'Ou solte um arquivo .csv ou .tsv' },
  Delimiter: { fr: 'Séparateur', de: 'Trennzeichen', es: 'Separador', pt: 'Separador' },
  'Detect automatically': { fr: 'Détection automatique', de: 'Automatisch erkennen', es: 'Detectar automáticamente', pt: 'Detectar automaticamente' },
  '{rows} rows · {columns} columns · delimiter "{delimiter}"': {
    fr: '{rows} lignes · {columns} colonnes · séparateur « {delimiter} »',
    de: '{rows} Zeilen · {columns} Spalten · Trennzeichen „{delimiter}“',
    es: '{rows} filas · {columns} columnas · separador "{delimiter}"',
    pt: '{rows} linhas · {columns} colunas · separador "{delimiter}"',
  },
  'Row {row} is a duplicate of row {first}': {
    fr: 'La ligne {row} est un doublon de la ligne {first}',
    de: 'Zeile {row} ist ein Duplikat von Zeile {first}',
    es: 'La fila {row} es un duplicado de la fila {first}',
    pt: 'A linha {row} é uma cópia da linha {first}',
  },
  'Row {row} has {cells} cells instead of {expected}': {
    fr: 'La ligne {row} a {cells} cellules au lieu de {expected}',
    de: 'Zeile {row} hat {cells} Zellen statt {expected}',
    es: 'La fila {row} tiene {cells} celdas en lugar de {expected}',
    pt: 'A linha {row} tem {cells} células em vez de {expected}',
  },
  'Download problem rows': { fr: 'Télécharger les lignes à problème', de: 'Problemzeilen herunterladen', es: 'Descargar filas con problemas', pt: 'Baixar linhas com problema' },
  Column: { fr: 'Colonne', de: 'Spalte', es: 'Columna', pt: 'Coluna' },
  Empty: { fr: 'Vides', de: 'Leer', es: 'Vacíos', pt: 'Vazios' },
  Distinct: { fr: 'Distincts', de: 'Eindeutig', es: 'Distintos', pt: 'Distintos' },
  Mean: { fr: 'Moyenne', de: 'Mittelwert', es: 'Media', pt: 'Média' },
  mixed: { fr: 'mélangé', de: 'gemischt', es: 'mezclado', pt: 'misturado' },

  // ---------- .env comparer ----------
  missing: { fr: 'manquante', de: 'fehlt', es: 'falta', pt: 'faltando' },
  'not in example': { fr: 'absente de l\'exemple', de: 'nicht im Beispiel', es: 'no está en el ejemplo', pt: 'não está no exemplo' },
  different: { fr: 'différente', de: 'abweichend', es: 'distinta', pt: 'diferente' },
  ok: { fr: 'ok', de: 'ok', es: 'ok', pt: 'ok' },
  'Defined more than once: {keys}': { fr: 'Définies plusieurs fois : {keys}', de: 'Mehrfach definiert: {keys}', es: 'Definidas más de una vez: {keys}', pt: 'Definidas mais de uma vez: {keys}' },
  'Your .env stays in this browser: it is not saved, shared or put in links.': {
    fr: 'Votre .env reste dans ce navigateur : il n\'est ni enregistré, ni partagé, ni mis dans un lien.',
    de: 'Deine .env bleibt in diesem Browser: Sie wird weder gespeichert noch geteilt noch in Links gepackt.',
    es: 'Tu .env se queda en este navegador: no se guarda, no se comparte ni se pone en enlaces.',
    pt: 'Seu .env fica neste navegador: não é salvo, compartilhado nem colocado em links.',
  },
  'Show values': { fr: 'Afficher les valeurs', de: 'Werte anzeigen', es: 'Mostrar valores', pt: 'Mostrar valores' },
  'Copy missing keys': { fr: 'Copier les clés manquantes', de: 'Fehlende Schlüssel kopieren', es: 'Copiar claves que faltan', pt: 'Copiar chaves faltando' },
  Key: { fr: 'Clé', de: 'Schlüssel', es: 'Clave', pt: 'Chave' },

  // ---------- Certificate decoder ----------
  'Not valid yet': { fr: 'Pas encore valide', de: 'Noch nicht gültig', es: 'Aún no es válido', pt: 'Ainda não é válido' },
  'Certificate (PEM)': { fr: 'Certificat (PEM)', de: 'Zertifikat (PEM)', es: 'Certificado (PEM)', pt: 'Certificado (PEM)' },
  'Paste one certificate or a whole chain. Tip: openssl s_client -connect example.com:443 -showcerts': {
    fr: 'Collez un certificat ou toute une chaîne. Astuce : openssl s_client -connect example.com:443 -showcerts',
    de: 'Ein Zertifikat oder eine ganze Kette einfügen. Tipp: openssl s_client -connect example.com:443 -showcerts',
    es: 'Pega un certificado o una cadena completa. Consejo: openssl s_client -connect example.com:443 -showcerts',
    pt: 'Cole um certificado ou a cadeia inteira. Dica: openssl s_client -connect example.com:443 -showcerts',
  },
  'Or drop a .pem, .crt, .cer or .der file': { fr: 'Ou déposez un fichier .pem, .crt, .cer ou .der', de: 'Oder eine .pem-, .crt-, .cer- oder .der-Datei ablegen', es: 'O suelta un archivo .pem, .crt, .cer o .der', pt: 'Ou solte um arquivo .pem, .crt, .cer ou .der' },
  'The chain is not in order: each certificate should be followed by its issuer.': {
    fr: 'La chaîne n\'est pas dans l\'ordre : chaque certificat doit être suivi de son émetteur.',
    de: 'Die Kette ist nicht sortiert: Auf jedes Zertifikat sollte sein Aussteller folgen.',
    es: 'La cadena no está en orden: cada certificado debe ir seguido de su emisor.',
    pt: 'A cadeia não está em ordem: cada certificado deve vir seguido do seu emissor.',
  },
  'The chain is in the right order.': { fr: 'La chaîne est dans le bon ordre.', de: 'Die Kette ist richtig sortiert.', es: 'La cadena está en el orden correcto.', pt: 'A cadeia está na ordem certa.' },
  Issuer: { fr: 'Émetteur', de: 'Aussteller', es: 'Emisor', pt: 'Emissor' },
  'self-signed': { fr: 'auto-signé', de: 'selbstsigniert', es: 'autofirmado', pt: 'autoassinado' },
  'Valid from': { fr: 'Valide à partir du', de: 'Gültig ab', es: 'Válido desde', pt: 'Válido a partir de' },
  'Valid until': { fr: 'Valide jusqu\'au', de: 'Gültig bis', es: 'Válido hasta', pt: 'Válido até' },
  'Names (SAN)': { fr: 'Noms (SAN)', de: 'Namen (SAN)', es: 'Nombres (SAN)', pt: 'Nomes (SAN)' },
  'Public key': { fr: 'Clé publique', de: 'Öffentlicher Schlüssel', es: 'Clave pública', pt: 'Chave pública' },
  'Serial number': { fr: 'Numéro de série', de: 'Seriennummer', es: 'Número de serie', pt: 'Número de série' },
  'Certificate authority': { fr: 'Autorité de certification', de: 'Zertifizierungsstelle', es: 'Autoridad de certificación', pt: 'Autoridade certificadora' },
  Yes: { fr: 'Oui', de: 'Ja', es: 'Sí', pt: 'Sim' },
  No: { fr: 'Non', de: 'Nein', es: 'No', pt: 'Não' },
  'The next certificate is not the issuer of this one.': {
    fr: 'Le certificat suivant n\'est pas l\'émetteur de celui-ci.',
    de: 'Das nächste Zertifikat ist nicht der Aussteller dieses Zertifikats.',
    es: 'El siguiente certificado no es el emisor de este.',
    pt: 'O próximo certificado não é o emissor deste.',
  },
  'Expired {count} day ago': { fr: 'Expiré depuis {count} jour', de: 'Seit {count} Tag abgelaufen', es: 'Caducó hace {count} día', pt: 'Expirou há {count} dia' },
  'Expired {count} days ago': { fr: 'Expiré depuis {count} jours', de: 'Seit {count} Tagen abgelaufen', es: 'Caducó hace {count} días', pt: 'Expirou há {count} dias' },
  'Valid for {count} more day': { fr: 'Valide encore {count} jour', de: 'Noch {count} Tag gültig', es: 'Válido {count} día más', pt: 'Válido por mais {count} dia' },
  'Valid for {count} more days': { fr: 'Valide encore {count} jours', de: 'Noch {count} Tage gültig', es: 'Válido {count} días más', pt: 'Válido por mais {count} dias' },

  // ---------- Log viewer ----------
  Log: { fr: 'Log', de: 'Log', es: 'Log', pt: 'Log' },
  'Or drop a .log, .txt or .jsonl file': { fr: 'Ou déposez un fichier .log, .txt ou .jsonl', de: 'Oder eine .log-, .txt- oder .jsonl-Datei ablegen', es: 'O suelta un archivo .log, .txt o .jsonl', pt: 'Ou solte um arquivo .log, .txt ou .jsonl' },
  'Only the first 500,000 lines were read.': {
    fr: 'Seules les 500 000 premières lignes ont été lues.',
    de: 'Nur die ersten 500.000 Zeilen wurden gelesen.',
    es: 'Solo se leyeron las primeras 500.000 líneas.',
    pt: 'Só as primeiras 500.000 linhas foram lidas.',
  },
  Levels: { fr: 'Niveaux', de: 'Level', es: 'Niveles', pt: 'Níveis' },
  Search: { fr: 'Rechercher', de: 'Suchen', es: 'Buscar', pt: 'Buscar' },
  'Regular expression': { fr: 'Expression régulière', de: 'Regulärer Ausdruck', es: 'Expresión regular', pt: 'Expressão regular' },
  'Most frequent errors': { fr: 'Erreurs les plus fréquentes', de: 'Häufigste Fehler', es: 'Errores más frecuentes', pt: 'Erros mais frequentes' },
  'Showing {shown} of {total} entries': { fr: '{shown} entrées affichées sur {total}', de: '{shown} von {total} Einträgen angezeigt', es: 'Mostrando {shown} de {total} entradas', pt: 'Mostrando {shown} de {total} entradas' },
};
