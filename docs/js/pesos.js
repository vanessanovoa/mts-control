// Pesos de cada paso y de cada ítem fijo (configuración, no lógica).
// Origen: hoja "puntaje" de la planilla de visitas (Alto = 3, Moderado = 2, Bajo = 1).
// Los totales por método son: 28, 29, 28, 28, 26, 28, 28, 27, 27 y 26; los rubros fijos
// suman EPP oficial 39, EPP ayudante 15, herramientas 42 y vehículo 30.

/** Peso de cada uno de los 10 pasos de cada método MTS (en el orden del formulario). */
export const PESOS_METODO = {
  "MTS-01": [3, 3, 3, 3, 2, 3, 3, 3, 3, 2],
  "MTS-02": [3, 3, 3, 3, 2, 3, 3, 3, 3, 3],
  "MTS-03": [3, 3, 3, 3, 2, 3, 3, 3, 2, 3],
  "MTS-04": [3, 3, 3, 3, 2, 3, 3, 3, 2, 3],
  "MTS-05": [3, 3, 3, 2, 2, 3, 2, 3, 2, 3],
  "MTS-06": [3, 3, 3, 2, 3, 3, 3, 3, 2, 3],
  "MTS-07": [3, 3, 3, 2, 3, 3, 3, 2, 3, 3],
  "MTS-08": [3, 3, 3, 3, 3, 3, 2, 2, 3, 2],
  "MTS-09": [3, 3, 3, 3, 2, 3, 3, 2, 2, 3],
  "MTS-10": [3, 2, 3, 3, 2, 3, 2, 2, 3, 3],
};

/** Ítems de los rubros fijos con su peso: [nombre del ítem, peso]. */
export const PESOS_RUBRO = {
  oficial: [
    ["Casco", 3],
    ["Protección facial (mascara)", 3],
    ["Protección ocular (lentes)", 3],
    ["Camisa grafa", 2],
    ["Pantalón grafa", 2],
    ["Guantes de vaqueta", 2],
    ["Guantes dieléctricos Clase 2", 3],
    ["Botín de seguridad", 3],
    ["Arnés anticaída", 3],
    ["Cabo de vida con amortiguador", 3],
    ["Cabo de amarre (corbatín)", 3],
    ["Cabo de posicionamiento", 3],
    ["Protector de brazos (cuero)", 3],
    ["Protector de piernas (cuero)", 3],
  ],
  ayudante: [
    ["Casco", 3],
    ["Protección ocular (lentes)", 3],
    ["Camisa de grafa", 2],
    ["Pantalón de grafa", 2],
    ["Guantes de vaqueta", 2],
    ["Botín de seguridad", 3],
  ],
  herramientas: [
    ["Escalera simple", 3],
    ["Escalera doble", 2],
    ["Pinza universal", 3],
    ["Pinza alicate", 3],
    ["Destornillador Philip largo", 3],
    ["Destornillador plano largo", 3],
    ["Masa con mango de madera", 2],
    ["Llave francesa", 2],
    ["Motosierra", 3],
    ["Pértiga acoplable (aislada 100 kV).", 3],
    ["Pertiga extensible (aislada 100 kV).", 3],
    ["Detector de tesnión MT", 3],
    ["Equipos de PAT N°1", 3],
    ["Equipos de PAT N°2", 3],
    ["Estrella colocación PAT", 3],
  ],
  vehiculo: [
    ["Posee VTV al dia", 3],
    ["Posee póliza de seguro", 3],
    ["Posee cedula", 3],
    ["Las luces funcionan todas", 3],
    ["Posee matafuego vigente", 3],
    ["Posee conos para la señalización", 3],
    ["Posee sirena de retroceso", 2],
    ["Los neumaticos estan en buen estado", 2],
    ["Los limpiaparabrisas funcionan adecuadamente", 3],
    ["Posee cinturón de seguridad", 3],
    ["Está ordenado y limpio", 2],
  ],
};
