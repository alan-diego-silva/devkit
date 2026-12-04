/** Translations for the file tools (test files, ZIP, Base64, photo metadata). Merged into UI_STRINGS. */
import type { TranslatedLocale } from './ui-strings';

type Row = Record<TranslatedLocale, string>;

export const FILE_STRINGS: Record<string, Row> = {
  // ---------- Shared ----------
  Download: { fr: 'Télécharger', de: 'Herunterladen', es: 'Descargar', pt: 'Baixar' },
  'File name': { fr: 'Nom du fichier', de: 'Dateiname', es: 'Nombre del archivo', pt: 'Nome do arquivo' },

  // ---------- Test file generator ----------
  'File of an exact size': { fr: 'Fichier d\'une taille exacte', de: 'Datei mit exakter Größe', es: 'Archivo de tamaño exacto', pt: 'Arquivo de tamanho exato' },
  Unit: { fr: 'Unité', de: 'Einheit', es: 'Unidad', pt: 'Unidade' },
  Content: { fr: 'Contenu', de: 'Inhalt', es: 'Contenido', pt: 'Conteúdo' },
  'Random bytes (does not compress)': { fr: 'Octets aléatoires (ne se compresse pas)', de: 'Zufällige Bytes (nicht komprimierbar)', es: 'Bytes aleatorios (no se comprime)', pt: 'Bytes aleatórios (não comprime)' },
  'Zeros (compresses very well)': { fr: 'Zéros (se compresse très bien)', de: 'Nullen (sehr gut komprimierbar)', es: 'Ceros (se comprime muy bien)', pt: 'Zeros (comprime muito bem)' },
  'Readable text': { fr: 'Texte lisible', de: 'Lesbarer Text', es: 'Texto legible', pt: 'Texto legível' },
  'Exactly {bytes} bytes ({readable}). 1 KB = 1,024 bytes.': {
    fr: 'Exactement {bytes} octets ({readable}). 1 Ko = 1 024 octets.',
    de: 'Genau {bytes} Bytes ({readable}). 1 KB = 1.024 Bytes.',
    es: 'Exactamente {bytes} bytes ({readable}). 1 KB = 1.024 bytes.',
    pt: 'Exatamente {bytes} bytes ({readable}). 1 KB = 1.024 bytes.',
  },
  'Maximum size is 500 MB.': { fr: 'La taille maximale est de 500 Mo.', de: 'Die Maximalgröße ist 500 MB.', es: 'El tamaño máximo es 500 MB.', pt: 'O tamanho máximo é 500 MB.' },
  'Small valid files': { fr: 'Petits fichiers valides', de: 'Kleine gültige Dateien', es: 'Archivos válidos pequeños', pt: 'Arquivos válidos pequenos' },
  'The smallest files each format accepts, for quick happy-path uploads.': {
    fr: 'Les plus petits fichiers acceptés par chaque format, pour tester rapidement le cas nominal.',
    de: 'Die kleinsten Dateien, die jedes Format akzeptiert, für schnelle Upload-Tests im Normalfall.',
    es: 'Los archivos más pequeños que acepta cada formato, para probar rápido el caso normal.',
    pt: 'Os menores arquivos que cada formato aceita, para testar rápido o caminho feliz.',
  },
  'Broken and tricky files': { fr: 'Fichiers cassés et piégeux', de: 'Kaputte und knifflige Dateien', es: 'Archivos rotos y complicados', pt: 'Arquivos quebrados e complicados' },
  'Based on': { fr: 'À partir de', de: 'Basierend auf', es: 'A partir de', pt: 'Com base em' },
  'Empty file (0 bytes)': { fr: 'Fichier vide (0 octet)', de: 'Leere Datei (0 Bytes)', es: 'Archivo vacío (0 bytes)', pt: 'Arquivo vazio (0 bytes)' },
  'Checks that empty uploads are rejected or handled.': {
    fr: 'Vérifie que les envois vides sont refusés ou gérés.',
    de: 'Prüft, ob leere Uploads abgelehnt oder sauber behandelt werden.',
    es: 'Comprueba que las subidas vacías se rechazan o se gestionan.',
    pt: 'Verifica se uploads vazios são recusados ou tratados.',
  },
  'Truncated file': { fr: 'Fichier tronqué', de: 'Abgeschnittene Datei', es: 'Archivo truncado', pt: 'Arquivo truncado' },
  'Only the first half of a valid file, like an interrupted upload.': {
    fr: 'Seulement la première moitié d\'un fichier valide, comme un envoi interrompu.',
    de: 'Nur die erste Hälfte einer gültigen Datei, wie bei einem abgebrochenen Upload.',
    es: 'Solo la primera mitad de un archivo válido, como una subida interrumpida.',
    pt: 'Só a primeira metade de um arquivo válido, como um upload interrompido.',
  },
  'Corrupted header': { fr: 'En-tête corrompu', de: 'Beschädigter Header', es: 'Cabecera dañada', pt: 'Cabeçalho corrompido' },
  'Right extension, but the first bytes are zeroed, so the content is not recognized.': {
    fr: 'Bonne extension, mais les premiers octets sont à zéro : le contenu n\'est pas reconnu.',
    de: 'Richtige Endung, aber die ersten Bytes sind genullt, daher wird der Inhalt nicht erkannt.',
    es: 'Extensión correcta, pero los primeros bytes están a cero, así que el contenido no se reconoce.',
    pt: 'Extensão certa, mas os primeiros bytes estão zerados, então o conteúdo não é reconhecido.',
  },
  'Extension does not match content': { fr: 'L\'extension ne correspond pas au contenu', de: 'Endung passt nicht zum Inhalt', es: 'La extensión no coincide con el contenido', pt: 'A extensão não bate com o conteúdo' },
  'Real content of another type behind this extension. Tests content sniffing.': {
    fr: 'Un vrai contenu d\'un autre type derrière cette extension. Teste la détection par contenu.',
    de: 'Echter Inhalt eines anderen Typs hinter dieser Endung. Testet die Inhaltserkennung.',
    es: 'Contenido real de otro tipo detrás de esta extensión. Prueba la detección por contenido.',
    pt: 'Conteúdo real de outro tipo por trás desta extensão. Testa a detecção pelo conteúdo.',
  },
  'Double extension (.exe)': { fr: 'Double extension (.exe)', de: 'Doppelte Endung (.exe)', es: 'Doble extensión (.exe)', pt: 'Extensão dupla (.exe)' },
  'A classic trick to hide executables, such as invoice.pdf.exe.': {
    fr: 'Une astuce classique pour cacher des exécutables, comme facture.pdf.exe.',
    de: 'Ein klassischer Trick, um ausführbare Dateien zu tarnen, etwa rechnung.pdf.exe.',
    es: 'Un truco clásico para ocultar ejecutables, como factura.pdf.exe.',
    pt: 'Um truque clássico para esconder executáveis, como fatura.pdf.exe.',
  },
  'Very long file name (250 characters)': { fr: 'Nom très long (250 caractères)', de: 'Sehr langer Dateiname (250 Zeichen)', es: 'Nombre muy largo (250 caracteres)', pt: 'Nome muito longo (250 caracteres)' },
  'Many systems cut or reject names longer than 255 bytes.': {
    fr: 'Beaucoup de systèmes coupent ou refusent les noms de plus de 255 octets.',
    de: 'Viele Systeme kürzen oder verweigern Namen über 255 Bytes.',
    es: 'Muchos sistemas cortan o rechazan nombres de más de 255 bytes.',
    pt: 'Muitos sistemas cortam ou recusam nomes com mais de 255 bytes.',
  },
  'Accented file name': { fr: 'Nom avec accents', de: 'Dateiname mit Umlauten und Akzenten', es: 'Nombre con acentos', pt: 'Nome com acentos' },
  'Accents and umlauts check name encoding end to end.': {
    fr: 'Accents et trémas vérifient l\'encodage du nom de bout en bout.',
    de: 'Umlaute und Akzente prüfen die Namenskodierung von Anfang bis Ende.',
    es: 'Acentos y diéresis comprueban la codificación del nombre de principio a fin.',
    pt: 'Acentos e tremas testam a codificação do nome de ponta a ponta.',
  },
  'Spaces and symbols in the name': { fr: 'Espaces et symboles dans le nom', de: 'Leerzeichen und Symbole im Namen', es: 'Espacios y símbolos en el nombre', pt: 'Espaços e símbolos no nome' },
  'Spaces, brackets, # and & often break URLs and paths.': {
    fr: 'Espaces, crochets, # et & cassent souvent les URL et les chemins.',
    de: 'Leerzeichen, Klammern, # und & machen oft URLs und Pfade kaputt.',
    es: 'Espacios, corchetes, # y & suelen romper URL y rutas.',
    pt: 'Espaços, colchetes, # e & costumam quebrar URLs e caminhos.',
  },
  'No extension': { fr: 'Sans extension', de: 'Ohne Endung', es: 'Sin extensión', pt: 'Sem extensão' },
  'Checks type detection when the name gives no hint.': {
    fr: 'Vérifie la détection du type quand le nom ne donne aucun indice.',
    de: 'Prüft die Typerkennung, wenn der Name keinen Hinweis gibt.',
    es: 'Comprueba la detección del tipo cuando el nombre no da pistas.',
    pt: 'Verifica a detecção do tipo quando o nome não dá pista.',
  },
  'EICAR antivirus test file': { fr: 'Fichier de test antivirus EICAR', de: 'EICAR-Antivirus-Testdatei', es: 'Archivo de prueba antivirus EICAR', pt: 'Arquivo de teste de antivírus EICAR' },
  'A harmless standard file that every antivirus flags. Your own antivirus will probably block this download.': {
    fr: 'Un fichier standard inoffensif que tous les antivirus signalent. Votre propre antivirus bloquera probablement ce téléchargement.',
    de: 'Eine harmlose Standarddatei, die jeder Virenscanner meldet. Dein eigener Virenscanner blockiert diesen Download wahrscheinlich.',
    es: 'Un archivo estándar inofensivo que todo antivirus detecta. Tu propio antivirus probablemente bloqueará esta descarga.',
    pt: 'Um arquivo padrão inofensivo que todo antivírus detecta. Seu próprio antivírus provavelmente vai bloquear este download.',
  },

  // ---------- ZIP ----------
  'Open a ZIP': { fr: 'Ouvrir un ZIP', de: 'ZIP öffnen', es: 'Abrir un ZIP', pt: 'Abrir um ZIP' },
  'Create a ZIP': { fr: 'Créer un ZIP', de: 'ZIP erstellen', es: 'Crear un ZIP', pt: 'Criar um ZIP' },
  'ZIP, JAR, APK, DOCX, XLSX, EPUB and other ZIP-based files': {
    fr: 'ZIP, JAR, APK, DOCX, XLSX, EPUB et autres fichiers basés sur ZIP',
    de: 'ZIP, JAR, APK, DOCX, XLSX, EPUB und andere ZIP-basierte Dateien',
    es: 'ZIP, JAR, APK, DOCX, XLSX, EPUB y otros archivos basados en ZIP',
    pt: 'ZIP, JAR, APK, DOCX, XLSX, EPUB e outros arquivos baseados em ZIP',
  },
  '{count} entry': { fr: '{count} élément', de: '{count} Eintrag', es: '{count} elemento', pt: '{count} item' },
  '{count} entries': { fr: '{count} éléments', de: '{count} Einträge', es: '{count} elementos', pt: '{count} itens' },
  unpacked: { fr: 'décompressé', de: 'entpackt', es: 'descomprimido', pt: 'descompactado' },
  packed: { fr: 'compressé', de: 'gepackt', es: 'comprimido', pt: 'compactado' },
  Packed: { fr: 'Compressé', de: 'Gepackt', es: 'Comprimido', pt: 'Compactado' },
  Date: { fr: 'Date', de: 'Datum', es: 'Fecha', pt: 'Data' },
  View: { fr: 'Voir', de: 'Ansehen', es: 'Ver', pt: 'Ver' },
  'Binary file: no text preview.': { fr: 'Fichier binaire : pas d\'aperçu texte.', de: 'Binärdatei: keine Textvorschau.', es: 'Archivo binario: sin vista previa de texto.', pt: 'Arquivo binário: sem prévia de texto.' },
  'Drop the files to put in the archive': { fr: 'Déposez les fichiers à mettre dans l\'archive', de: 'Dateien für das Archiv ablegen', es: 'Suelta los archivos que irán en el archivo comprimido', pt: 'Solte os arquivos que vão no arquivo compactado' },
  'Download ZIP': { fr: 'Télécharger le ZIP', de: 'ZIP herunterladen', es: 'Descargar ZIP', pt: 'Baixar ZIP' },
  'Path escapes the target folder (zip slip): "{name}"': {
    fr: 'Le chemin sort du dossier cible (zip slip) : « {name} »',
    de: 'Pfad verlässt den Zielordner (Zip Slip): „{name}“',
    es: 'La ruta se sale de la carpeta de destino (zip slip): "{name}"',
    pt: 'O caminho sai da pasta de destino (zip slip): "{name}"',
  },
  'Suspicious compression ratio, possible zip bomb: "{name}"': {
    fr: 'Taux de compression suspect, possible bombe ZIP : « {name} »',
    de: 'Verdächtige Kompressionsrate, mögliche Zip-Bombe: „{name}“',
    es: 'Tasa de compresión sospechosa, posible bomba ZIP: "{name}"',
    pt: 'Taxa de compressão suspeita, possível bomba ZIP: "{name}"',
  },
  'Encrypted entry, cannot be extracted here: "{name}"': {
    fr: 'Élément chiffré, impossible à extraire ici : « {name} »',
    de: 'Verschlüsselter Eintrag, kann hier nicht entpackt werden: „{name}“',
    es: 'Elemento cifrado, no se puede extraer aquí: "{name}"',
    pt: 'Item criptografado, não pode ser extraído aqui: "{name}"',
  },
  'Unsupported compression method: "{name}"': {
    fr: 'Méthode de compression non prise en charge : « {name} »',
    de: 'Nicht unterstützte Kompressionsmethode: „{name}“',
    es: 'Método de compresión no compatible: "{name}"',
    pt: 'Método de compressão não suportado: "{name}"',
  },
  'Unpacked size is over 2 GB': { fr: 'La taille décompressée dépasse 2 Go', de: 'Entpackte Größe über 2 GB', es: 'El tamaño descomprimido supera 2 GB', pt: 'O tamanho descompactado passa de 2 GB' },

  // ---------- File ↔ Base64 ----------
  'File → Base64': { fr: 'Fichier → Base64', de: 'Datei → Base64', es: 'Archivo → Base64', pt: 'Arquivo → Base64' },
  'Base64 → file': { fr: 'Base64 → fichier', de: 'Base64 → Datei', es: 'Base64 → archivo', pt: 'Base64 → arquivo' },
  'JSON fixture (name, type, size, base64)': {
    fr: 'Jeu de données JSON (name, type, size, base64)',
    de: 'JSON-Fixture (name, type, size, base64)',
    es: 'Fixture JSON (name, type, size, base64)',
    pt: 'Fixture JSON (name, type, size, base64)',
  },
  'The result is too long to show here. Copy or download it instead.': {
    fr: 'Le résultat est trop long pour être affiché. Copiez-le ou téléchargez-le.',
    de: 'Das Ergebnis ist zu lang für die Anzeige. Kopieren oder herunterladen.',
    es: 'El resultado es demasiado largo para mostrarlo. Cópialo o descárgalo.',
    pt: 'O resultado é longo demais para mostrar aqui. Copie ou baixe.',
  },
  'Base64 or data URL': { fr: 'Base64 ou data URL', de: 'Base64 oder Data-URL', es: 'Base64 o data URL', pt: 'Base64 ou data URL' },
  'Unknown type': { fr: 'Type inconnu', de: 'Unbekannter Typ', es: 'Tipo desconocido', pt: 'Tipo desconhecido' },

  // ---------- Photo metadata ----------
  'JPEG, PNG, HEIC, WebP or TIFF. The photo is read only in your browser.': {
    fr: 'JPEG, PNG, HEIC, WebP ou TIFF. La photo est lue uniquement dans votre navigateur.',
    de: 'JPEG, PNG, HEIC, WebP oder TIFF. Das Foto wird nur in deinem Browser gelesen.',
    es: 'JPEG, PNG, HEIC, WebP o TIFF. La foto solo se lee en tu navegador.',
    pt: 'JPEG, PNG, HEIC, WebP ou TIFF. A foto é lida só no seu navegador.',
  },
  'This photo contains the location where it was taken.': {
    fr: 'Cette photo contient l\'endroit où elle a été prise.',
    de: 'Dieses Foto enthält den Ort, an dem es aufgenommen wurde.',
    es: 'Esta foto contiene el lugar donde se tomó.',
    pt: 'Esta foto contém o local onde foi tirada.',
  },
  'Open in OpenStreetMap': { fr: 'Ouvrir dans OpenStreetMap', de: 'In OpenStreetMap öffnen', es: 'Abrir en OpenStreetMap', pt: 'Abrir no OpenStreetMap' },
  'No metadata found.': { fr: 'Aucune métadonnée trouvée.', de: 'Keine Metadaten gefunden.', es: 'No se encontraron metadatos.', pt: 'Nenhum metadado encontrado.' },
  'Download a copy without metadata': { fr: 'Télécharger une copie sans métadonnées', de: 'Kopie ohne Metadaten herunterladen', es: 'Descargar una copia sin metadatos', pt: 'Baixar uma cópia sem metadados' },
  'JPEG and PNG only. The image itself is not re-encoded, so quality stays the same.': {
    fr: 'JPEG et PNG uniquement. L\'image n\'est pas réencodée : la qualité reste identique.',
    de: 'Nur JPEG und PNG. Das Bild wird nicht neu kodiert, die Qualität bleibt gleich.',
    es: 'Solo JPEG y PNG. La imagen no se recodifica, así que la calidad no cambia.',
    pt: 'Só JPEG e PNG. A imagem não é recodificada, então a qualidade continua a mesma.',
  },
  'Removed {count} block ({size}).': { fr: '{count} bloc supprimé ({size}).', de: '{count} Block entfernt ({size}).', es: '{count} bloque eliminado ({size}).', pt: '{count} bloco removido ({size}).' },
  'Removed {count} blocks ({size}).': { fr: '{count} blocs supprimés ({size}).', de: '{count} Blöcke entfernt ({size}).', es: '{count} bloques eliminados ({size}).', pt: '{count} blocos removidos ({size}).' },
  'Some metadata is still present.': { fr: 'Il reste encore des métadonnées.', de: 'Es sind noch Metadaten vorhanden.', es: 'Todavía quedan metadatos.', pt: 'Ainda há alguns metadados.' },
  'The clean copy has no metadata left.': { fr: 'La copie nettoyée n\'a plus aucune métadonnée.', de: 'Die bereinigte Kopie enthält keine Metadaten mehr.', es: 'La copia limpia ya no tiene metadatos.', pt: 'A cópia limpa não tem mais metadados.' },
};
