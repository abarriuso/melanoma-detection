// Textos de la interfaz en inglés (idioma principal) y español. Las entradas
// que dependen de datos son funciones; el resto, cadenas.
//
// Las cifras de los modelos no se escriben aquí: llegan como argumentos desde
// constants.js, para que texto y tabla no puedan contradecirse.
export const STRINGS = {
  en: {
    docTitle: 'Melanoma detection: try the model in your browser',
    skipLink: 'Skip to main content',
    navLabel: 'Links to the code',
    navCode: 'Code',
    navNotebook: 'Notebook',
    switchTo: 'Español',
    switchToLabel: 'Ver en español',

    title: 'Melanoma detection',
    intro:
      'A neural network says whether a mole looks benign or malignant. It runs in your browser: the photo never leaves your device.',
    upload: 'Upload a photo',
    uploadHint: 'Only for photos taken with a dermatoscope.',
    dropHere: 'Drop the photo to analyse it',

    notice: (model, missed, total, pct) =>
      `This is an academic project, not a medical device. On the test set, ${model} missed ${missed} of ${total} melanomas (${pct}%). If a mole worries you, see a dermatologist.`,

    examplesTitle: 'Or try an example',
    examplesSub: 'Real photos from the test set. The true label appears with the result.',
    examplesMore: 'Show others',
    examplesGroup: 'Example photos from the test set',
    exampleName: (n) => `Analyse example photo ${n}`,

    resultRegion: 'Result',
    malignant: 'Malignant',
    benign: 'Benign',
    verdict: (score, isMal) =>
      isMal
        ? `The model scores this photo ${score} out of 100. From 50 up, it answers “malignant”.`
        : `The model scores this photo ${score} out of 100. Below 50, it answers “benign”.`,
    scaleAria: (score) => `Score: ${score} out of 100. The threshold is 50.`,
    scaleBenign: 'Benign',
    scaleMalignant: 'Malignant',
    truthLabel: (isMal) => `True label: ${isMal ? 'malignant' : 'benign'}.`,
    truthHit: 'The model got it right.',
    truthMissed: 'The model got it wrong and missed a melanoma.',
    truthFalseAlarm: 'The model got it wrong: this was a false alarm.',
    analysedIn: (model, time) => `${model}, ${time}`,
    removePhoto: 'Remove photo',
    examplePhotoAlt: 'Example photo being analysed',
    ownPhotoAlt: 'Your photo',

    analysing: 'Analysing…',
    waitingTitle: 'Photo ready',
    waitingText: 'It will be analysed as soon as the model has loaded.',
    stalledText: 'It will be analysed when a model loads.',

    modelLegend: 'Model',
    modelLoading: (model, pct) => `Downloading ${model}: ${pct}%`,
    modelPreparing: (model) => `Preparing ${model}. The first time can take a while.`,
    modelReady: (model) => `${model} is ready.`,
    modelError: (model) =>
      `${model} could not be downloaded. Check your connection and retry, or choose another model.`,
    retry: 'Retry',
    retryAnalysis: 'Analyse again',

    slow:
      'This browser has WebAssembly turned off, so each analysis can take several minutes.',

    compareTitle: 'How the three models compare',
    compareSub: (total) =>
      `Results on ${total} test photos, after removing those that also appeared, or nearly, in the training data.`,
    colModel: 'Model',
    colMissed: 'Melanomas missed',
    colFalseAlarms: 'False alarms',
    colAuc: 'AUC',
    colSize: 'Download',
    ofTotal: (n, total) => `${n} of ${total}`,
    compareNote:
      'Half of these photos are melanomas; in a real clinic only a few would be. That is why the score describes how sure the model is, not your risk of having melanoma.',

    ebTitle: 'Something went wrong in this section',
    ebUnknown: 'Unknown error',

    sourceCode: 'Source code',
    trainingDataset: 'Training photos',
    dataset: 'Photos',
    datasetName: 'Melanoma Skin Cancer Dataset (10,000 images)',
    examplesAlso: 'Some examples from',

    errFormat: 'Unsupported format. Use a JPEG, PNG or WebP photo.',
    errTooBigMB: (mb) => `The file is too large (${mb} MB). The maximum is 30 MB.`,
    errTooSmallPx: (w, h) => `The photo is too small (${w}×${h}). The minimum is 16×16 pixels.`,
    errTooBigPx: (w, h) => `The photo is too large to open (${w}×${h}). The maximum is 120 megapixels.`,
    errDecode: 'The photo could not be opened. Try a JPEG, PNG or WebP file.',
    errTimeout: 'The analysis is taking too long.',
    errAnalyze: 'The photo could not be analysed.',
  },

  es: {
    docTitle: 'Detección de melanoma: prueba el modelo en tu navegador',
    skipLink: 'Saltar al contenido principal',
    navLabel: 'Enlaces al código',
    navCode: 'Código',
    navNotebook: 'Cuaderno',
    switchTo: 'English',
    switchToLabel: 'Read in English',

    title: 'Detección de melanoma',
    intro:
      'Una red neuronal dice si un lunar parece benigno o maligno. Funciona en tu navegador: la foto no sale de tu dispositivo.',
    upload: 'Subir una foto',
    uploadHint: 'Solo para fotos hechas con dermatoscopio.',
    dropHere: 'Suelta la foto para analizarla',

    notice: (model, missed, total, pct) =>
      `Es un proyecto académico, no un dispositivo médico. En el test, ${model} no detectó ${missed} de ${total} melanomas (${pct} %). Si te preocupa un lunar, consulta a un dermatólogo.`,

    examplesTitle: 'O prueba un ejemplo',
    examplesSub: 'Fotos reales del conjunto de test. La etiqueta real sale con el resultado.',
    examplesMore: 'Ver otras',
    examplesGroup: 'Fotos de ejemplo del conjunto de test',
    exampleName: (n) => `Analizar la foto de ejemplo ${n}`,

    resultRegion: 'Resultado',
    malignant: 'Maligno',
    benign: 'Benigno',
    verdict: (score, isMal) =>
      isMal
        ? `El modelo le da a esta foto ${score} puntos de 100. A partir de 50, responde «maligno».`
        : `El modelo le da a esta foto ${score} puntos de 100. Por debajo de 50, responde «benigno».`,
    scaleAria: (score) => `Puntuación: ${score} de 100. El umbral es 50.`,
    scaleBenign: 'Benigno',
    scaleMalignant: 'Maligno',
    truthLabel: (isMal) => `Etiqueta real: ${isMal ? 'maligno' : 'benigno'}.`,
    truthHit: 'El modelo acierta.',
    truthMissed: 'El modelo falla: se le escapa un melanoma.',
    truthFalseAlarm: 'El modelo falla: es una falsa alarma.',
    analysedIn: (model, time) => `${model}, ${time}`,
    removePhoto: 'Quitar foto',
    examplePhotoAlt: 'Foto de ejemplo que se analiza',
    ownPhotoAlt: 'Tu foto',

    analysing: 'Analizando…',
    waitingTitle: 'Foto lista',
    waitingText: 'Se analizará en cuanto cargue el modelo.',
    stalledText: 'Se analizará cuando cargue un modelo.',

    modelLegend: 'Modelo',
    modelLoading: (model, pct) => `Descargando ${model}: ${pct} %`,
    modelPreparing: (model) => `Preparando ${model}. La primera vez puede tardar un poco.`,
    modelReady: (model) => `${model} está listo.`,
    modelError: (model) =>
      `No se pudo descargar ${model}. Revisa la conexión y reintenta, o elige otro modelo.`,
    retry: 'Reintentar',
    retryAnalysis: 'Analizar de nuevo',

    slow:
      'Este navegador tiene WebAssembly desactivado, así que cada análisis puede tardar varios minutos.',

    compareTitle: 'Comparación de los tres modelos',
    compareSub: (total) =>
      `Resultados con ${total} fotos de test, tras quitar las que también estaban, o casi, en el entrenamiento.`,
    colModel: 'Modelo',
    colMissed: 'Melanomas sin detectar',
    colFalseAlarms: 'Falsas alarmas',
    colAuc: 'AUC',
    colSize: 'Descarga',
    ofTotal: (n, total) => `${n} de ${total}`,
    compareNote:
      'La mitad de estas fotos son melanomas; en una consulta real serían muy pocas. Por eso la puntuación indica lo seguro que está el modelo, no tu riesgo de tener un melanoma.',

    ebTitle: 'Algo ha fallado en esta sección',
    ebUnknown: 'Error desconocido',

    sourceCode: 'Código fuente',
    trainingDataset: 'Fotos de entrenamiento',
    dataset: 'Fotos',
    datasetName: 'Melanoma Skin Cancer Dataset (10 000 imágenes)',
    examplesAlso: 'Algunos ejemplos de',

    errFormat: 'Formato no admitido. Usa una foto JPEG, PNG o WebP.',
    errTooBigMB: (mb) => `El archivo pesa demasiado (${mb} MB). El máximo es 30 MB.`,
    errTooSmallPx: (w, h) => `La foto es demasiado pequeña (${w}×${h}). El mínimo es 16×16 píxeles.`,
    errTooBigPx: (w, h) => `La foto es demasiado grande para abrirla (${w}×${h}). El máximo son 120 megapíxeles.`,
    errDecode: 'No se pudo abrir la foto. Prueba con un archivo JPEG, PNG o WebP.',
    errTimeout: 'El análisis está tardando demasiado.',
    errAnalyze: 'No se pudo analizar la foto.',
  },
};
