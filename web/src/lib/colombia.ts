/** Departamentos de Colombia con sus municipios principales (para el buscador de ciudad del pedido) */
export const DEPARTAMENTOS: Record<string, string[]> = {
  "Atlántico": ["Barranquilla", "Soledad", "Malambo", "Puerto Colombia", "Galapa", "Sabanalarga", "Baranoa", "Sabanagrande", "Santo Tomás", "Palmar de Varela", "Ponedera", "Polonuevo", "Luruaco", "Repelón", "Juan de Acosta", "Tubará", "Usiacurí", "Campo de la Cruz", "Candelaria", "Manatí", "Santa Lucía", "Suan", "Piojó"],
  "Bogotá D.C.": ["Bogotá"],
  "Antioquia": ["Medellín", "Bello", "Itagüí", "Envigado", "Sabaneta", "La Estrella", "Caldas", "Copacabana", "Girardota", "Barbosa", "Rionegro", "Marinilla", "El Carmen de Viboral", "La Ceja", "El Retiro", "Guarne", "Apartadó", "Turbo", "Carepa", "Chigorodó", "Necoclí", "Caucasia", "Santa Fe de Antioquia", "Puerto Berrío", "Yarumal", "Andes", "Sonsón", "Santa Rosa de Osos", "Segovia", "El Bagre", "Jericó", "Guatapé"],
  "Valle del Cauca": ["Cali", "Palmira", "Buenaventura", "Tuluá", "Cartago", "Buga", "Jamundí", "Yumbo", "Candelaria", "Florida", "Pradera", "El Cerrito", "Ginebra", "Sevilla", "Zarzal", "Roldanillo", "La Unión", "Caicedonia", "Dagua", "Guacarí"],
  "Bolívar": ["Cartagena", "Magangué", "Turbaco", "Arjona", "El Carmen de Bolívar", "Mompox", "San Juan Nepomuceno", "María La Baja", "Santa Rosa", "Turbaná", "Clemencia", "Santa Catalina", "Mahates", "San Jacinto", "Simití", "Achí"],
  "Magdalena": ["Santa Marta", "Ciénaga", "Fundación", "Aracataca", "El Banco", "Zona Bananera", "Plato", "Pivijay", "El Retén", "Sitionuevo", "Puebloviejo", "Ariguaní", "Santa Ana"],
  "Cesar": ["Valledupar", "Aguachica", "Agustín Codazzi", "Bosconia", "Curumaní", "El Copey", "La Jagua de Ibirico", "Chimichagua", "San Alberto", "La Paz", "Pailitas", "Becerril", "Chiriguaná"],
  "La Guajira": ["Riohacha", "Maicao", "Uribia", "Manaure", "San Juan del Cesar", "Fonseca", "Villanueva", "Barrancas", "Albania", "Dibulla", "Hatonuevo"],
  "Córdoba": ["Montería", "Lorica", "Cereté", "Sahagún", "Montelíbano", "Planeta Rica", "Tierralta", "Ciénaga de Oro", "Chinú", "Ayapel", "San Pelayo", "Puerto Libertador", "Moñitos", "San Antero", "Tuchín"],
  "Sucre": ["Sincelejo", "Corozal", "Sampués", "San Marcos", "Tolú", "Coveñas", "San Onofre", "Majagual", "Los Palmitos", "Ovejas", "Since", "Morroa"],
  "Santander": ["Bucaramanga", "Floridablanca", "Girón", "Piedecuesta", "Barrancabermeja", "San Gil", "Socorro", "Málaga", "Barbosa", "Vélez", "Lebrija", "Rionegro", "Sabana de Torres", "Puerto Wilches", "Cimitarra", "Zapatoca"],
  "Norte de Santander": ["Cúcuta", "Villa del Rosario", "Los Patios", "Ocaña", "Pamplona", "Tibú", "El Zulia", "Sardinata", "Ábrego", "Chinácota"],
  "Cundinamarca": ["Soacha", "Fusagasugá", "Facatativá", "Zipaquirá", "Chía", "Mosquera", "Madrid", "Funza", "Girardot", "Cajicá", "Cota", "Tocancipá", "Sopó", "La Calera", "Tabio", "Tenjo", "Sibaté", "Villeta", "La Mesa", "Ubaté", "Gachancipá", "Chocontá", "Pacho", "Anapoima", "Ricaurte", "Silvania", "Guaduas"],
  "Boyacá": ["Tunja", "Duitama", "Sogamoso", "Chiquinquirá", "Paipa", "Puerto Boyacá", "Villa de Leyva", "Moniquirá", "Garagoa", "Samacá", "Nobsa", "Tibasosa", "Soatá", "Aquitania", "Ventaquemada"],
  "Tolima": ["Ibagué", "Espinal", "Melgar", "Honda", "Chaparral", "Líbano", "Mariquita", "Flandes", "Guamo", "Lérida", "Fresno", "Purificación", "Saldaña", "Natagaima", "Cajamarca"],
  "Huila": ["Neiva", "Pitalito", "Garzón", "La Plata", "Campoalegre", "Palermo", "Rivera", "Aipe", "San Agustín", "Gigante", "Isnos", "Timaná", "Algeciras"],
  "Caldas": ["Manizales", "Villamaría", "Chinchiná", "La Dorada", "Riosucio", "Anserma", "Supía", "Aguadas", "Salamina", "Neira", "Palestina", "Viterbo"],
  "Risaralda": ["Pereira", "Dosquebradas", "Santa Rosa de Cabal", "La Virginia", "Belén de Umbría", "Quinchía", "Marsella", "Apía", "Santuario"],
  "Quindío": ["Armenia", "Calarcá", "La Tebaida", "Montenegro", "Quimbaya", "Circasia", "Filandia", "Salento", "Génova"],
  "Cauca": ["Popayán", "Santander de Quilichao", "Puerto Tejada", "Patía", "Piendamó", "El Tambo", "Timbío", "Cajibío", "Silvia", "Guapi", "Miranda", "Corinto", "Caloto", "Bolívar", "Inzá", "Morales", "Totoró", "Villa Rica"],
  "Nariño": ["Pasto", "Tumaco", "Ipiales", "Túquerres", "La Unión", "Samaniego", "Barbacoas", "Sandoná", "La Cruz", "Buesaco", "Chachagüí"],
  "Meta": ["Villavicencio", "Acacías", "Granada", "Puerto López", "Puerto Gaitán", "San Martín", "Cumaral", "Restrepo", "Puerto Lleras", "La Macarena"],
  "Casanare": ["Yopal", "Aguazul", "Villanueva", "Tauramena", "Paz de Ariporo", "Monterrey", "Orocué", "Maní", "Trinidad"],
  "Arauca": ["Arauca", "Saravena", "Tame", "Arauquita", "Fortul", "Puerto Rondón", "Cravo Norte"],
  "Chocó": ["Quibdó", "Istmina", "Tadó", "Condoto", "Acandí", "Bahía Solano", "Nuquí", "Riosucio", "Unguía"],
  "Caquetá": ["Florencia", "San Vicente del Caguán", "Puerto Rico", "El Doncello", "Belén de los Andaquíes", "Cartagena del Chairá"],
  "Putumayo": ["Mocoa", "Puerto Asís", "Orito", "Valle del Guamuez", "Sibundoy", "Puerto Leguízamo", "Villagarzón"],
  "Amazonas": ["Leticia", "Puerto Nariño"],
  "Guaviare": ["San José del Guaviare", "El Retorno", "Calamar"],
  "Guainía": ["Inírida"],
  "Vaupés": ["Mitú"],
  "Vichada": ["Puerto Carreño", "La Primavera", "Cumaribo"],
  "San Andrés y Providencia": ["San Andrés", "Providencia"],
};

export type CiudadCO = { ciudad: string; departamento: string; texto: string };

/** minúsculas y sin tildes, para comparar */
export const plano = (s: string) => (s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();

/** "Soledad, Atlántico" (Bogotá va sola) */
export const textoCiudad = (ciudad: string, departamento: string) => (departamento.startsWith("Bogotá") ? ciudad : `${ciudad}, ${departamento}`);

export const CIUDADES: CiudadCO[] = Object.entries(DEPARTAMENTOS).flatMap(([departamento, l]) =>
  l.map((ciudad) => ({ ciudad, departamento, texto: textoCiudad(ciudad, departamento) })));

/** Busca por ciudad o por departamento; primero las que empiezan con lo escrito */
export function buscarCiudades(q: string, max = 40): CiudadCO[] {
  const t = plano(q);
  if (!t) return [];
  const pal = t.split(" ");
  const puntaje = (c: CiudadCO) => {
    const ci = plano(c.ciudad), de = plano(c.departamento), todo = `${ci} ${de}`;
    if (!pal.every((p) => todo.includes(p))) return -1;
    if (ci === t) return 0;
    if (ci.startsWith(t)) return 1;
    if (ci.split(" ").some((w) => w.startsWith(pal[0]))) return 2;
    if (de.startsWith(t)) return 3;
    return 4;
  };
  return CIUDADES.map((c) => [puntaje(c), c] as const).filter(([p]) => p >= 0)
    .sort((a, b) => a[0] - b[0] || a[1].ciudad.localeCompare(b[1].ciudad)).slice(0, max).map(([, c]) => c);
}

/** La ciudad de la lista que corresponde a un nombre (y departamento, si se sabe) */
export function encontrarCiudad(ciudad: string, departamento = ""): CiudadCO | null {
  const c = plano(ciudad).replace(/^(distrito|municipio) (de )?/, ""), d = plano(departamento);
  if (!c) return null;
  const mismas = CIUDADES.filter((x) => plano(x.ciudad) === c);
  return mismas.find((x) => d && (d.includes(plano(x.departamento)) || plano(x.departamento).includes(d))) || mismas[0] || null;
}
