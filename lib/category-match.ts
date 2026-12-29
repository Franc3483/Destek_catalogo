/**
 * Relaciona la categoria que devuelve la API de Mercado Libre con las
 * categorias del catalogo, usando palabras clave.
 */

const CATEGORY_KEYWORDS: Record<string, string[]> = {
  "hogar-muebles-y-jardin": [
    "espejo", "espejos", "mueble", "muebles", "hogar", "cocina", "jardin",
    "decoracion", "lampara", "iluminacion", "cortina", "alfombra", "organizacion",
  ],
  "ropa-bolsas-y-calzado": [
    "ropa", "vestido", "camisa", "pantalon", "zapato", "calzado", "bolsa",
    "mochila", "tenis", "playera", "suéter", "chamarra",
  ],
  "belleza-y-cuidado-personal": [
    "perfume", "cosmetico", "belleza", "cuidado", "maquillaje", "shampoo",
    "crema", "skincare",
  ],
  "deportes-y-fitness": [
    "deporte", "fitness", "gimnasio", "ejercicio", "yoga", "ciclismo", "camping",
    "futbol", "basquetbol",
  ],
  "salud-y-equipamiento-medico": [
    "salud", "medico", "medicamento", "equipo medico", "farmacia", "dental",
  ],
  "camaras-y-accesorios": ["camara", "camaras", "lente", "tripie", "flash"],
  "recuerdos-cotillon-y-fiestas": [
    "recuerdo", "fiesta", "cotillon", "decoracion fiesta", "regalo",
  ],
  "electrodomesticos": [
    "electrodomestico", "lavadora", "refrigerador", "microondas", "aspiradora",
    "licuadora", "horno",
  ],
  "herramientas": ["herramienta", "herramientas", "taladro", "pintura", "jardin"],
  "arte-papeleria-y-merceria": [
    "papeleria", "merceria", "arte", "manualidades", "pintura", "cuaderno",
  ],
  "joyas-y-relojes": ["joya", "joyas", "reloj", "relojes", "anillo", "cadena"],
  "celulares-y-telefonia": ["celular", "celulares", "telefono", "smartphone", "tablet"],
  "juegos-y-juguetes": ["juego", "juegos", "juguete", "juguetes", "carta"],
  "computacion": [
    "computacion", "computadora", "laptop", "notebook", "pc", "monitor",
    "impresora", "servidor", "hardware",
  ],
  "accesorios-para-vehiculos": [
    "vehiculo", "auto", "automotriz", "accesorio para vehiculo", "cambios",
  ],
  "consolas-y-videojuegos": ["consola", "videojuego", "videojuegos", "gaming", "nintendo"],
  "agro": ["agro", "agricola", "agricultura", "jardin exterior", "plantas"],
  "instrumentos-musicales": ["instrumento", "instrumentos", "musica", "guitarra", "piano"],
  "libros-revistas-y-comics": ["libro", "libros", "revista", "comic", "comics", "novelas"],
  "electronica-audio-y-video": [
    "electronica", "audio", "video", "television", "smart tv", "audifono",
    "audifonos", "parlante", "microfono", "camara de video",
  ],
  "industrias-y-oficinas": ["industria", "oficina", "maquina industrial", "equipo industrial"],
  "bebes": ["bebe", "bebes", "infantil", "cochecito"],
  "mascotas": ["mascota", "mascotas", "perro", "gato", "pet"],
  "construccion": ["construccion", "obra", "cemento", "herramientas de construccion"],
  "alimentos-y-bebidas": ["alimento", "alimentos", "bebida", "bebidas", "despensa", "abarrotes"],
  "antiguedades-y-colecciones": ["antiguedad", "antiguedades", "coleccion", "moneda", "arte antiguo"],
  "servicios": [
    "servicio", "servicios", "instalacion", "mantenimiento", "reparacion",
    "soporte", "asesoria", "consultoria", "configuracion", "limpieza",
  ],
};

function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

/**
 * Devuelve el slug de la categoria del catalogo que mejor corresponde a la
 * categoria de Mercado Libre, o null si no hay una coincidencia clara.
 */
export function matchCategorySlug(
  mercadoLibreCategory: string | null | undefined
): string | null {
  if (!mercadoLibreCategory) return null;

  const source = normalize(mercadoLibreCategory);
  let best: { slug: string; score: number } | null = null;

  for (const [slug, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    for (const keyword of keywords) {
      if (!source.includes(keyword)) continue;
      // Las palabras mas largas son mas especificas.
      const score = keyword.length;
      if (!best || score > best.score) {
        best = { slug, score };
      }
    }
  }

  return best ? best.slug : null;
}