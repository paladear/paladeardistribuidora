/* ════════════════════════════════════════════════════════════════════
   ¿A qué zona de envío va cada localidad?
   ────────────────────────────────────────────────────────────────────
   Lo usan la tienda y la lista de precios. El MISMO archivo está en los
   dos repos (minorista y Distribuidora): si se toca uno, va también en
   el otro.

     zonaEnvio(localidad, provincia) devuelve
       'z1'     Ciudad, Godoy Cruz y Guaymallén
       'z2'     Luján de Cuyo, Maipú y Las Heras
       'lejos'  fuera del Gran Mendoza: se coordina y viaja por Vía Cargo
       ''       todavía no se sabe (vacío o a medio escribir)

   Se compara por nombre entero. Antes alcanzaba con que coincidiera un
   pedazo: "San Rafael, Mendoza" pasaba por Ciudad por decir "Mendoza", y
   "Capital Federal" por decir "Capital". Los montos NO están acá.
   Lo que no se reconoce va a 'lejos', que es el lado seguro.
   ════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  // Mandan sobre todo lo demás, aunque también se nombre el departamento:
  // son de Luján o de Las Heras, pero quedan en la montaña o muy afuera.
  var SIEMPRE_LEJOS = [
    'capital federal', 'caba', 'buenos aires',
    'uspallata', 'penitentes', 'las cuevas', 'polvaredas', 'punta de vacas', 'puente del inca',
    'villavicencio', 'potrerillos', 'cacheuta', 'las vegas', 'el carrizal', 'carrizal'
  ];

  // El departamento escrito por su nombre.
  var DEPTOS = {
    z2: ['lujan de cuyo', 'lujan', 'maipu', 'las heras'],
    z1: ['godoy cruz', 'godoicruz', 'guaymallen', 'guaymalen', 'guaymayen', 'guaimallen', 'guaimayen']
  };

  // Los otros departamentos de la provincia y sus pueblos más nombrados.
  var INTERIOR = [
    'san rafael', 'san martin', 'rivadavia', 'junin', 'tunuyan', 'tupungato', 'san carlos',
    'general alvear', 'alvear', 'malargue', 'lavalle', 'santa rosa', 'la paz',
    'palmira', 'eugenio bustos', 'la consulta', 'vista flores', 'costa de araujo', 'villa tulumaya',
    'monte coman', 'las lenas', 'rosario'
  ];

  // Distritos y barrios que la gente escribe en vez del departamento.
  var DISTRITOS = {
    z2: [
      'chacras de coria', 'chacras', 'carrodilla', 'vistalba', 'perdriel', 'mayor drummond', 'drummond',
      'la puntilla', 'agrelo', 'ugarteche', 'las compuertas', 'vertientes del pedemonte',
      'coquimbito', 'general gutierrez', 'gutierrez', 'luzuriaga', 'russell', 'russel',
      'rodeo del medio', 'fray luis beltran', 'beltran', 'cruz de piedra', 'lunlunta',
      'barrancas', 'general ortega', 'san roque',
      'el challao', 'challao', 'panquehua', 'el plumerillo', 'plumerillo', 'el borbollon', 'borbollon',
      'el resguardo', 'la cieneguita', 'cieneguita', 'el algarrobal', 'algarrobal', 'el zapallar', 'capdeville', 'capdevila'
    ],
    z1: [
      'nueva ciudad', 'seccion',
      'villa hipodromo', 'gobernador benegas', 'benegas', 'san francisco del monte', 'la estanzuela',
      'presidente sarmiento', 'villa marini', 'trapiche', 'villa del parque', 'las tortugas',
      'dorrego', 'villa nueva', 'san jose', 'el bermejo', 'bermejo', 'el sauce', 'rodeo de la cruz',
      'pedro molina', 'buena nueva', 'capilla del rosario', 'jesus nazareno', 'las canas',
      'los corralitos', 'corralitos', 'colonia segovia', 'colonia molina', 'puente de hierro',
      'la primavera', 'km 8', 'km 11', 'kilometro 8', 'kilometro 11'
    ]
  };

  // Nombres demasiado comunes: solo valen si son TODO lo que se escribió.
  var EXACTOS = { z1: ['belgrano', 'general belgrano'], z2: ['industrial', 'distrito industrial'] };

  // Palabras con las que se nombra a la Ciudad de Mendoza ("Mendoza Capital", "5500 Ciudad").
  var CIUDAD = ['ciudad', 'capital', 'mendoza'];
  var RELLENO = CIUDAD.concat(['de', 'la', 'del', 'provincia', 'pcia', 'prov', 'gran', 'centro', 'argentina', 'arg']);

  function limpio(s) {
    return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
      .replace(/[^a-z0-9 ]/g, ' ')
      .replace(/\bkm(\d)/g, 'km $1')
      .replace(/\bgdor?\b|\bgob\b/g, 'gobernador').replace(/\bgral\b/g, 'general').replace(/\bpte\b/g, 'presidente')
      .replace(/\bm?\d{4}[a-z]{0,3}\b/g, ' ')          // código postal
      .replace(/\s+/g, ' ').trim();
  }
  function nombra(l, lista) {                          // el nombre entero, no un pedazo de palabra
    return lista.some(function (x) { return (' ' + l + ' ').indexOf(' ' + x + ' ') >= 0; });
  }
  function esCiudad(l) {
    var p = l.split(' ');
    return p.some(function (w) { return CIUDAD.indexOf(w) >= 0; }) &&
           p.every(function (w) { return RELLENO.indexOf(w) >= 0; });
  }

  var TODOS = [];
  function sumar(lista, z) { lista.forEach(function (n) { TODOS.push([n, z]); }); }
  sumar(SIEMPRE_LEJOS.concat(INTERIOR), 'lejos');
  sumar(DEPTOS.z2.concat(DISTRITOS.z2, EXACTOS.z2), 'z2');
  sumar(DEPTOS.z1.concat(DISTRITOS.z1, EXACTOS.z1, ['ciudad', 'capital', 'mendoza']), 'z1');

  // Mientras se escribe: "guaym" ya es Guaymallén; "san" todavía puede ser cualquiera.
  function aMedioEscribir(l) {
    var z = {};
    TODOS.forEach(function (t) { if (t[0].indexOf(l) === 0) z[t[1]] = 1; });
    var k = Object.keys(z);
    if (!k.length) return 'lejos';
    return k.length === 1 && l.length >= 3 ? k[0] : '';
  }

  window.zonaEnvio = function (loc, prov) {
    var p = limpio(prov);
    if (p && p.indexOf('mendoza') < 0) return 'lejos';
    var l = limpio(loc);
    if (!l) return '';
    var partes = String(loc).split(/[,;\/()\-–—]+/).map(limpio).filter(Boolean);
    var alguna = function (lista) { return partes.some(function (x) { return lista.indexOf(x) >= 0; }); };

    if (nombra(l, SIEMPRE_LEJOS)) return 'lejos';
    if (nombra(l, DEPTOS.z2)) return 'z2';             // "Barrio San Martín, Las Heras" es Las Heras
    if (nombra(l, DEPTOS.z1)) return 'z1';
    if (alguna(INTERIOR)) return 'lejos';              // "San Rafael, Mendoza"
    if (partes.some(function (x) { return x !== 'mendoza' && esCiudad(x); })) return 'z1';   // "Barrio San Martín, Ciudad"
    if (nombra(l, DISTRITOS.z2)) return 'z2';          // antes que INTERIOR: "Capilla del Rosario" no es Rosario
    if (nombra(l, DISTRITOS.z1)) return 'z1';
    if (nombra(l, INTERIOR)) return 'lejos';           // "Ciudad de San Martín"
    if (alguna(EXACTOS.z2)) return 'z2';
    if (alguna(EXACTOS.z1)) return 'z1';
    if (esCiudad(l)) return 'z1';
    return aMedioEscribir(l);
  };
})();
