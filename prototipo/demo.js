/* Datos de EJEMPLO de la maqueta. Todo es inventado: empresas, personas, DNI y dominios no existen.
   En el sistema real salen de la nómina que carga y valida cada empresa. */
window.DEMO = {
  sectores: [
    { id: "MANT", nombre: "Mantenimiento" },
    { id: "PNT", nombre: "Pérdidas No Técnicas" },
    { id: "PODA", nombre: "Poda" },
  ],
  tiposVehiculo: ["Hidrogrúa", "Hidroelevador", "Automóvil", "Utilitario", "Camioneta", "Camión"],
  cargos: ["Oficial", "Ayudante", "Chofer"],
  ciudades: ["Villa Alta", "Puerto Claro", "Las Acacias", "San Telmo del Valle", "Monte Verde", "Costa Dorada"],
  empresas: [
    {
      id: "A",
      nombre: "Empresa Demo Norte S.R.L.",
      cuit: "30-00000001-1",
      codigo: "DNOR", ultimo: { MANT: 5, PNT: 2, PODA: 0 },
      sucursalesEmpresa: [ /* las sucursales de la empresa; cada una indica a qué sucursal/localidad y zona de DESA corresponde (se carga en el alta) */
        { nombre: "Base Norte", distri: "EDEN", sucursalDesa: "Sucursal Norte", zona: "Zona A" }, { nombre: "Base Centro", distri: "EDEN", sucursalDesa: "Sucursal Centro", zona: "Zona A" },
        { nombre: "Base Este", distri: "EDEN", sucursalDesa: "Sucursal Este", zona: "Zona B" }, { nombre: "Base Costa", distri: "EDEA", sucursalDesa: "Sucursal Costa", zona: "Zona C" },
        { nombre: "Base Sierras", distri: "EDEA", sucursalDesa: "Sucursal Sierras", zona: "Zona C" } ],
      personas: [
        { id: "a1", nombre: "Juan Pérez", dni: "10000001", cargo: "Oficial", estado: "validado" },
        { id: "a2", nombre: "Carlos Romero", dni: "10000002", cargo: "Oficial", estado: "validado" },
        { id: "a3", nombre: "Luis Fernández", dni: "10000003", cargo: "Ayudante", estado: "validado" },
        { id: "a4", nombre: "Diego Álvarez", dni: "10000004", cargo: "Ayudante", estado: "validado" },
        { id: "a5", nombre: "Marcos Díaz", dni: "10000005", cargo: "Chofer", estado: "validado" },
        { id: "a9", nombre: "Mario Gómez", dni: "10000099", cargo: "Ayudante", estado: "pendiente" },
      ],
      vehiculos: [
        { id: "va1", dominio: "AA111AA", marca: "Marca X", modelo: "Modelo 1", tipo: "Hidrogrúa", estado: "validado" },
        { id: "va2", dominio: "AB222BB", marca: "Marca Y", modelo: "Modelo 2", tipo: "Utilitario", estado: "validado" },
        { id: "va3", dominio: "AC333CC", marca: "Marca Z", modelo: "Modelo 3", tipo: "Hidroelevador", estado: "validado" },
        { id: "va9", dominio: "AD999DD", marca: "Marca Y", modelo: "Modelo 4", tipo: "Camioneta", estado: "pendiente" },
      ],
    },
    {
      id: "B",
      nombre: "Empresa Demo Sur S.A.",
      cuit: "30-00000002-2",
      codigo: "DSUR", ultimo: { MANT: 4, PNT: 0, PODA: 2 },
      sucursalesEmpresa: [
        { nombre: "Base Puerto", distri: "EDES", sucursalDesa: "Sucursal Puerto", zona: "Zona A" }, { nombre: "Base Valle", distri: "EDES", sucursalDesa: "Sucursal Valle", zona: "Zona B" },
        { nombre: "Base Sierras", distri: "EDEA", sucursalDesa: "Sucursal Sierras", zona: "Zona C" } ],
      personas: [
        { id: "b1", nombre: "Pablo Suárez", dni: "20000001", cargo: "Oficial", estado: "validado" },
        { id: "b2", nombre: "Hugo Molina", dni: "20000002", cargo: "Ayudante", estado: "validado" },
        { id: "b3", nombre: "Raúl Ortega", dni: "20000003", cargo: "Chofer", estado: "validado" },
      ],
      vehiculos: [
        { id: "vb1", dominio: "BA101AB", marca: "Marca X", modelo: "Modelo 5", tipo: "Camión", estado: "validado" },
        { id: "vb2", dominio: "BB202BC", marca: "Marca Z", modelo: "Modelo 6", tipo: "Automóvil", estado: "validado" },
      ],
    },
  ],
};
window.DEMO.empresas.forEach((e) => { e.sucursales = e.sucursalesEmpresa.map((u) => u.nombre); }); /* lista simple de nombres */
window.DEMO.distribuidoras = ["EDEN", "EDEA", "EDELAP", "EDES"];
window.DEMO.zonas = ["Zona A", "Zona B", "Zona C", "Zona D"];
