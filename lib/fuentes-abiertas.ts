/**
 * Fuentes abiertas (OSINT) para buscar información de personas, empresas y
 * bienes en registros públicos, indexadas por código ISO-alpha2.
 *
 * Fuente única para:
 * - la publicación de CyberAcademy «Búsqueda en fuentes abiertas»
 *   (content/cyberacademy/adr/investigaciones-tecnologicas/modulo-3-rastreo-informatico/busqueda-en-fuentes-abiertas.mdx,
 *   generada con scripts/generar-fuentes-abiertas-mdx.mjs);
 * - la pestaña «Fuentes abiertas» del diálogo de país en CyberMap.
 *
 * Colombia parte del inventario «LINK BASES DE DATOS» (enlaces actualizados a
 * los dominios vigentes de cada entidad).
 */

export type FuenteAbiertaCategoria =
  | 'Identidad y electoral'
  | 'Antecedentes y sanciones'
  | 'Procesos judiciales'
  | 'Empresas y tributario'
  | 'Vehículos y bienes'
  | 'Seguridad social'
  | 'Telecomunicaciones'
  | 'Desaparecidos y fallecidos'
  | 'Publicaciones oficiales';

export type FuenteAbierta = {
  name: string;
  url: string;
  categoria: FuenteAbiertaCategoria;
  /** Qué información entrega. */
  description: string;
  /** Datos con los que se consulta. */
  consulta: string;
};

export type FuentesAbiertasPais = {
  pais: string;
  fuentes: FuenteAbierta[];
};

export const categoriasFuentesAbiertas: FuenteAbiertaCategoria[] = [
  'Identidad y electoral',
  'Antecedentes y sanciones',
  'Procesos judiciales',
  'Empresas y tributario',
  'Vehículos y bienes',
  'Seguridad social',
  'Telecomunicaciones',
  'Desaparecidos y fallecidos',
  'Publicaciones oficiales',
];

export const fuentesAbiertas: Record<string, FuentesAbiertasPais> = {
  AR: {
    pais: 'Argentina',
    fuentes: [
      { name: 'Padrón electoral nacional', url: 'https://www.padron.gob.ar/', categoria: 'Identidad y electoral', description: 'Datos del elector y lugar de votación.', consulta: 'DNI, sexo y distrito' },
      { name: 'BCRA – Central de Deudores', url: 'https://www.bcra.gob.ar/situacion-crediticia/', categoria: 'Antecedentes y sanciones', description: 'Situación crediticia de personas y empresas en el sistema financiero, y cheques rechazados.', consulta: 'CUIT, CUIL o CDI' },
      { name: 'Poder Judicial de la Nación – Consulta de causas', url: 'https://scw.pjn.gov.ar/scw/home.seam', categoria: 'Procesos judiciales', description: 'Expedientes de los fueros nacionales y federales.', consulta: 'Número de expediente o nombre de la parte' },
      { name: 'ARCA (ex AFIP) – Constancia de inscripción', url: 'https://seti.afip.gob.ar/padron-puc-constancia-internet/ConsultaConstanciaAction.do', categoria: 'Empresas y tributario', description: 'Nombre o razón social, domicilio fiscal, actividades e impuestos inscritos.', consulta: 'CUIT' },
      { name: 'DNRPA – Radicación de dominio', url: 'https://www.dnrpa.gov.ar/portal_dnrpa/radicacion2.php', categoria: 'Vehículos y bienes', description: 'Registro seccional donde está radicado un vehículo.', consulta: 'Dominio (placa)' },
      { name: 'SIFEBU – Personas extraviadas', url: 'https://www.argentina.gob.ar/seguridad/personasextraviadas', categoria: 'Desaparecidos y fallecidos', description: 'Búsquedas activas del Sistema Federal de Búsqueda de Personas.', consulta: 'Listado y nombre' },
      { name: 'Boletín Oficial', url: 'https://www.boletinoficial.gob.ar/', categoria: 'Publicaciones oficiales', description: 'Designaciones, constituciones de sociedades y edictos.', consulta: 'Texto libre, nombre o razón social' },
    ],
  },
  BO: {
    pais: 'Bolivia',
    fuentes: [
      { name: 'OEP – Yo Participo', url: 'https://yoparticipo.oep.org.bo/', categoria: 'Identidad y electoral', description: 'Habilitación y recinto de votación del ciudadano.', consulta: 'Cédula de identidad y fecha de nacimiento' },
      { name: 'Órgano Judicial', url: 'https://www.organojudicial.gob.bo/', categoria: 'Procesos judiciales', description: 'Portal con acceso a consulta de causas y jurisprudencia.', consulta: 'Número de causa o partes' },
      { name: 'SEPREC – Registro de Comercio', url: 'https://www.seprec.gob.bo/', categoria: 'Empresas y tributario', description: 'Matrícula de comercio, socios y representantes legales.', consulta: 'Razón social o matrícula' },
      { name: 'Impuestos Nacionales – SIAT', url: 'https://siat.impuestos.gob.bo/', categoria: 'Empresas y tributario', description: 'Sistema SIAT: consulta de padrón y validación de NIT.', consulta: 'NIT' },
      { name: 'RUAT – Vehículos e inmuebles', url: 'https://www.ruat.gob.bo/', categoria: 'Vehículos y bienes', description: 'Datos técnicos e impuestos de vehículos e inmuebles por municipio.', consulta: 'Placa, PTA o número de inmueble' },
      { name: 'Gaceta Oficial de Bolivia', url: 'https://www.gacetaoficialdebolivia.gob.bo/', categoria: 'Publicaciones oficiales', description: 'Normas y disposiciones publicadas.', consulta: 'Texto libre' },
    ],
  },
  BR: {
    pais: 'Brasil',
    fuentes: [
      { name: 'Receita Federal – Situação cadastral do CPF', url: 'https://servicos.receita.fazenda.gov.br/servicos/cpf/consultasituacao/consultapublica.asp', categoria: 'Identidad y electoral', description: 'Nombre y situación del CPF.', consulta: 'CPF y fecha de nacimiento' },
      { name: 'TSE – DivulgaCandContas', url: 'https://divulgacandcontas.tse.jus.br/', categoria: 'Identidad y electoral', description: 'Candidatos, bienes declarados y financiación de campañas.', consulta: 'Nombre del candidato, elección y municipio' },
      { name: 'CNJ – Banco Nacional de Medidas Penais e Prisões (BNMP)', url: 'https://portalbnmp.cnj.jus.br/', categoria: 'Antecedentes y sanciones', description: 'Órdenes de captura vigentes.', consulta: 'Nombre, CPF o nombre de la madre' },
      { name: 'Portal da Transparência', url: 'https://portaldatransparencia.gov.br/', categoria: 'Antecedentes y sanciones', description: 'Servidores públicos, beneficios sociales y empresas sancionadas (CEIS/CNEP).', consulta: 'Nombre, CPF o CNPJ' },
      { name: 'JusBrasil', url: 'https://www.jusbrasil.com.br/', categoria: 'Procesos judiciales', description: 'Buscador privado de procesos y diarios de justicia.', consulta: 'Nombre o número de proceso' },
      { name: 'Receita Federal – Comprovante de CNPJ', url: 'https://solucoes.receita.fazenda.gov.br/servicos/cnpjreva/cnpjreva_solicitacao.asp', categoria: 'Empresas y tributario', description: 'Razón social, socios, dirección y actividad de la empresa.', consulta: 'CNPJ' },
      { name: 'Diário Oficial da União', url: 'https://www.in.gov.br/', categoria: 'Publicaciones oficiales', description: 'Nombramientos, contratos y actos oficiales.', consulta: 'Texto libre o nombre' },
    ],
  },
  CL: {
    pais: 'Chile',
    fuentes: [
      { name: 'Registro Civil – Vigencia de documento', url: 'https://portal.nuevosidiv.registrocivil.cl/document-validity', categoria: 'Identidad y electoral', description: 'Indica si una cédula o pasaporte está vigente.', consulta: 'RUN, tipo y número de documento' },
      { name: 'Servel – Consulta de datos electorales', url: 'https://www.servel.cl/', categoria: 'Identidad y electoral', description: 'Inscripción electoral, circunscripción y local de votación.', consulta: 'RUN' },
      { name: 'Nombre, RUT y Firma', url: 'https://www.nombrerutyfirma.com/', categoria: 'Identidad y electoral', description: 'Buscador privado que relaciona nombre, RUT y dirección electoral.', consulta: 'Nombre o RUT' },
      { name: 'Registro de inhabilidades para trabajar con menores', url: 'https://inhabilidades.srcei.cl/ConsInhab/consultaInhabilidad.do', categoria: 'Antecedentes y sanciones', description: 'Personas condenadas por delitos sexuales contra menores.', consulta: 'RUN' },
      { name: 'Poder Judicial – Oficina Judicial Virtual', url: 'https://oficinajudicialvirtual.pjud.cl/', categoria: 'Procesos judiciales', description: 'Consulta unificada de causas por competencia.', consulta: 'RIT, RUC, RUT o nombre' },
      { name: 'SII – Situación tributaria de terceros', url: 'https://www2.sii.cl/stc/noauthz', categoria: 'Empresas y tributario', description: 'Razón social, actividades económicas e inicio de actividades.', consulta: 'RUT' },
      { name: 'Registro de Empresas y Sociedades', url: 'https://www.registrodeempresasysociedades.cl/', categoria: 'Empresas y tributario', description: 'Empresas constituidas por «Tu empresa en un día», socios y anotaciones.', consulta: 'RUT o razón social' },
      { name: 'Diario Oficial', url: 'https://www.diariooficial.interior.gob.cl/', categoria: 'Publicaciones oficiales', description: 'Constituciones de sociedades, normas y notificaciones.', consulta: 'Texto libre o RUT' },
    ],
  },
  CO: {
    pais: 'Colombia',
    fuentes: [
      { name: 'Registraduría – Estado de la cédula', url: 'https://certvigenciacedula.registraduria.gov.co/Datos.aspx', categoria: 'Identidad y electoral', description: 'Vigencia de la cédula de ciudadanía.', consulta: 'Número de cédula y fecha de expedición' },
      { name: 'Registraduría – Lugar de votación', url: 'https://wsp.registraduria.gov.co/censo/consultar/', categoria: 'Identidad y electoral', description: 'Departamento, municipio, puesto y mesa de votación.', consulta: 'Número de cédula' },
      { name: 'Policía Nacional – Antecedentes judiciales', url: 'https://antecedentes.policia.gov.co:7005/WebJudicial/', categoria: 'Antecedentes y sanciones', description: 'Antecedentes penales y requerimientos judiciales vigentes; devuelve el nombre del titular.', consulta: 'Cédula o cédula de extranjería, requiere captcha' },
      { name: 'Policía Nacional – Medidas correctivas (RNMC)', url: 'https://srvcnpc.policia.gov.co/PSC/frm_cnp_consulta.aspx', categoria: 'Antecedentes y sanciones', description: 'Medidas correctivas por infracciones al Código Nacional de Policía; muestra el nombre aunque no haya registros.', consulta: 'Número de identificación, comparendo o expediente' },
      { name: 'Procuraduría – Antecedentes disciplinarios', url: 'https://www.procuraduria.gov.co/Pages/Consulta-de-Antecedentes.aspx', categoria: 'Antecedentes y sanciones', description: 'Sanciones e inhabilidades disciplinarias; genera certificado en PDF.', consulta: 'Cédula, NIT o cédula de extranjería' },
      { name: 'Contraloría – Antecedentes fiscales', url: 'https://www.contraloria.gov.co/web/guest/persona-natural', categoria: 'Antecedentes y sanciones', description: 'Responsabilidad fiscal de personas naturales y jurídicas; permite verificar certificados.', consulta: 'Tipo y número de documento, requiere captcha' },
      { name: 'Rama Judicial – SIRNA', url: 'https://sirna.ramajudicial.gov.co/', categoria: 'Antecedentes y sanciones', description: 'Tarjeta profesional, licencia temporal y antecedentes disciplinarios de abogados.', consulta: 'Cédula o número de tarjeta profesional' },
      { name: 'Supervigilancia – Personal de vigilancia', url: 'https://www.supervigilancia.gov.co/', categoria: 'Antecedentes y sanciones', description: 'Empresas de vigilancia y personal acreditado.', consulta: 'Identificación, nombres o NIT de la empresa' },
      { name: 'INPEC – Población privada de la libertad', url: 'https://www.inpec.gov.co/', categoria: 'Antecedentes y sanciones', description: 'Ubicación de personas privadas de la libertad y establecimientos carcelarios.', consulta: 'Identificación y primer apellido, requiere captcha' },
      { name: 'Rama Judicial – Consulta de procesos', url: 'https://consultaprocesos.ramajudicial.gov.co/Procesos/Index', categoria: 'Procesos judiciales', description: 'Procesos judiciales, despacho y actuaciones.', consulta: 'Número de radicación o nombre / razón social de las partes' },
      { name: 'Fiscalía – Consulta de denuncias', url: 'https://www.fiscalia.gov.co/servicios-de-informacion-al-ciudadano/consultas/', categoria: 'Procesos judiciales', description: 'Estado de la denuncia, fiscalía asignada y datos de ubicación (Ley 906 y Ley 1098).', consulta: 'Número de noticia criminal, requiere captcha' },
      { name: 'DIAN – Estado del RUT', url: 'https://muisca.dian.gov.co/WebRutMuisca/DefConsultaEstadoRUT.faces', categoria: 'Empresas y tributario', description: 'Estado del registro y razón social o nombre del contribuyente.', consulta: 'NIT' },
      { name: 'RUES – Registro Único Empresarial', url: 'https://www.rues.org.co/', categoria: 'Empresas y tributario', description: 'Matrícula mercantil, establecimientos, representantes y estado de la empresa.', consulta: 'Razón social, NIT, cédula o matrícula' },
      { name: 'Supersociedades – Consulta de sociedades', url: 'https://siis.ia.supersociedades.gov.co/', categoria: 'Empresas y tributario', description: 'Datos básicos, actividad económica, direcciones y administradores de sociedades.', consulta: 'NIT o razón social' },
      { name: 'Páginas Amarillas', url: 'https://www.paginasamarillas.com.co/', categoria: 'Empresas y tributario', description: 'Dirección y teléfonos de empresas.', consulta: 'Nombre, ciudad o actividad' },
      { name: 'RUNT – Consulta de vehículos', url: 'https://portalpublico.runt.gov.co/#/consulta-vehiculo/consulta/consulta-ciudadana', categoria: 'Vehículos y bienes', description: 'Estado del vehículo, SOAT, revisión técnico-mecánica, gravámenes y licencias de conducción.', consulta: 'Placa o VIN y documento del propietario, requiere captcha' },
      { name: 'SIMIT – Multas y comparendos', url: 'https://www.fcm.org.co/simit/#/home-public', categoria: 'Vehículos y bienes', description: 'Comparendos y multas de tránsito a nivel nacional.', consulta: 'Documento o placa' },
      { name: 'Movilidad Bogotá – Vehículos inmovilizados', url: 'https://www.movilidadbogota.gov.co/', categoria: 'Vehículos y bienes', description: 'Vehículos inmovilizados en patios de Bogotá.', consulta: 'Placa' },
      { name: 'Supernotariado – Certificado de tradición', url: 'https://certificados.supernotariado.gov.co/', categoria: 'Vehículos y bienes', description: 'Titularidad, gravámenes y anotaciones de inmuebles.', consulta: 'Matrícula inmobiliaria' },
      { name: 'DIMAR – Consulta de naves', url: 'https://www.dimar.mil.co/', categoria: 'Vehículos y bienes', description: 'Información de naves y artefactos navales.', consulta: 'Nombre de la nave o matrícula' },
      { name: 'ADRES – Consulta de afiliados (BDUA)', url: 'https://www.adres.gov.co/consulte-su-eps', categoria: 'Seguridad social', description: 'EPS, régimen y estado de afiliación en salud (antes FOSYGA).', consulta: 'Tipo y número de documento, requiere captcha' },
      { name: 'RUAF – Registro Único de Afiliados', url: 'https://ruaf.sispro.gov.co/', categoria: 'Seguridad social', description: 'Afiliaciones a salud, pensiones, riesgos laborales, cajas de compensación y cesantías.', consulta: 'Tipo y número de documento' },
      { name: 'SISBÉN – Consulta de grupo', url: 'https://reportes.sisben.gov.co/dnp_sisbenconsulta', categoria: 'Seguridad social', description: 'Grupo Sisbén IV, municipio y fecha de la encuesta.', consulta: 'Tipo y número de documento' },
      { name: 'IMEI Colombia', url: 'https://www.imeicolombia.com.co/', categoria: 'Telecomunicaciones', description: 'Indica si un celular está reportado como hurtado o extraviado.', consulta: 'Número IMEI, requiere captcha' },
      { name: 'Portabilidad numérica', url: 'https://www.portabilidadcolombia.com.co/', categoria: 'Telecomunicaciones', description: 'Operador actual de una línea y su historial de portabilidad.', consulta: 'Número celular, requiere captcha' },
      { name: 'Policía Nacional – Cuadrantes', url: 'https://www.policia.gov.co/directorio/cuadrante', categoria: 'Telecomunicaciones', description: 'Cuadrante, funcionario y celular asignado por zona.', consulta: 'Ubicación en el mapa' },
      { name: 'Policía Nacional – Documentos extraviados', url: 'https://www.policia.gov.co/contenido/perdio-o-extravio-documentos-o-elementos', categoria: 'Desaparecidos y fallecidos', description: 'Documentos reportados como extraviados; permite generar la constancia.', consulta: 'Tipo y número de documento' },
      { name: 'Medicina Legal – Consultas públicas (SIRDEC)', url: 'https://www.medicinalegal.gov.co/', categoria: 'Desaparecidos y fallecidos', description: 'En «Consultas públicas SIRDEC»: cadáveres ingresados, no reclamados y personas desaparecidas reportadas.', consulta: 'Nombres, apellidos y documento, o rango de fechas' },
    ],
  },
  CR: {
    pais: 'Costa Rica',
    fuentes: [
      { name: 'TSE – Consulta de cédula', url: 'https://servicioselectorales.tse.go.cr/chc/consulta_cedula.aspx', categoria: 'Identidad y electoral', description: 'Nombre, fecha de nacimiento, padres y estado civil.', consulta: 'Número de cédula o nombre' },
      { name: 'Poder Judicial', url: 'https://pj.poder-judicial.go.cr/', categoria: 'Procesos judiciales', description: 'Gestión en línea de expedientes (requiere usuario o firma digital) y jurisprudencia (Nexus).', consulta: 'Número de expediente' },
      { name: 'Registro Nacional (RNP Digital)', url: 'https://www.rnpdigital.com/', categoria: 'Empresas y tributario', description: 'Personas jurídicas, bienes inmuebles y vehículos.', consulta: 'Cédula jurídica, placa o finca' },
      { name: 'Hacienda – Situación tributaria', url: 'https://www.hacienda.go.cr/ATV/frmConsultaSituTributaria.aspx', categoria: 'Empresas y tributario', description: 'Situación y actividades del contribuyente.', consulta: 'Cédula física o jurídica' },
      { name: 'Diario Oficial La Gaceta', url: 'https://www.imprentanacional.go.cr/gaceta/', categoria: 'Publicaciones oficiales', description: 'Edictos, avisos y publicaciones oficiales.', consulta: 'Texto libre' },
    ],
  },
  CU: {
    pais: 'Cuba',
    fuentes: [
      { name: 'Gaceta Oficial de la República de Cuba', url: 'https://www.gacetaoficial.gob.cu/', categoria: 'Publicaciones oficiales', description: 'Normas, nombramientos y disposiciones publicadas. Los registros de personas no ofrecen consulta pública en línea.', consulta: 'Texto libre' },
    ],
  },
  DO: {
    pais: 'República Dominicana',
    fuentes: [
      { name: 'Junta Central Electoral', url: 'https://jce.gob.do/', categoria: 'Identidad y electoral', description: 'Servicios de consulta de cédula y padrón.', consulta: 'Número de cédula' },
      { name: 'Poder Judicial', url: 'https://poderjudicial.gob.do/', categoria: 'Procesos judiciales', description: 'Consulta de expedientes y sentencias.', consulta: 'Número de expediente o partes' },
      { name: 'DGII – Consulta de RNC', url: 'https://dgii.gov.do/app/WebApps/ConsultasWeb2/ConsultasWeb/consultas/rnc.aspx', categoria: 'Empresas y tributario', description: 'Nombre o razón social, estado y actividad del contribuyente.', consulta: 'RNC, cédula o nombre' },
    ],
  },
  EC: {
    pais: 'Ecuador',
    fuentes: [
      { name: 'CNE – Lugar de votación', url: 'https://lugarvotacion.cne.gob.ec/', categoria: 'Identidad y electoral', description: 'Nombre, provincia, cantón y recinto electoral.', consulta: 'Número de cédula' },
      { name: 'Ministerio del Interior – Antecedentes penales', url: 'https://certificados.ministeriodelinterior.gob.ec/gestorcertificados/antecedentes/', categoria: 'Antecedentes y sanciones', description: 'Certificado de antecedentes penales.', consulta: 'Cédula o pasaporte' },
      { name: 'Función Judicial – Consulta de procesos (e-SATJE)', url: 'https://procesosjudiciales.funcionjudicial.gob.ec/', categoria: 'Procesos judiciales', description: 'Procesos en los que una persona es actor o demandado.', consulta: 'Cédula, nombre o número de proceso' },
      { name: 'SRI – Consulta de RUC', url: 'https://srienlinea.sri.gob.ec/sri-en-linea/SriRucWeb/ConsultaRuc/Consultas/consultaRuc', categoria: 'Empresas y tributario', description: 'Razón social, estado, actividad y establecimientos.', consulta: 'RUC o razón social' },
      { name: 'Superintendencia de Compañías', url: 'https://appscvsgen.supercias.gob.ec/consultaCompanias/societario/busquedaCompanias.jsf', categoria: 'Empresas y tributario', description: 'Accionistas, administradores y documentos de compañías.', consulta: 'RUC, expediente o nombre' },
      { name: 'Registro Oficial', url: 'https://www.registroficial.gob.ec/', categoria: 'Publicaciones oficiales', description: 'Normas y publicaciones oficiales.', consulta: 'Texto libre' },
    ],
  },
  ES: {
    pais: 'España',
    fuentes: [
      { name: 'Censo de letrados – Abogacía Española', url: 'https://www.abogacia.es/servicios-abogacia/censo-de-letrados/', categoria: 'Identidad y electoral', description: 'Comprueba si una persona está colegiada como abogado y en qué colegio.', consulta: 'Nombre y apellidos' },
      { name: 'AEAT – Listado de deudores', url: 'https://sede.agenciatributaria.gob.es/Sede/procedimientos/RA26.shtml', categoria: 'Antecedentes y sanciones', description: 'Personas y sociedades con deudas tributarias firmes superiores a 600.000 €; se publica cada año y está disponible durante tres meses.', consulta: 'Nombre, razón social o NIF' },
      { name: 'CENDOJ – Buscador de jurisprudencia', url: 'https://www.poderjudicial.es/search/indexAN.jsp', categoria: 'Procesos judiciales', description: 'Sentencias anonimizadas de todos los órganos judiciales.', consulta: 'Texto libre, órgano y fecha' },
      { name: 'BORME – Boletín Oficial del Registro Mercantil', url: 'https://www.boe.es/diario_borme/', categoria: 'Empresas y tributario', description: 'Constituciones, nombramientos y ceses de administradores.', consulta: 'Razón social o nombre del administrador' },
      { name: 'Registradores de España', url: 'https://www.registradores.org/', categoria: 'Empresas y tributario', description: 'Notas simples del Registro Mercantil y de la Propiedad (de pago).', consulta: 'Razón social, NIF o finca' },
      { name: 'DGT – Informe de vehículo', url: 'https://sede.dgt.gob.es/es/vehiculos/informacion-de-vehiculos/informe-de-un-vehiculo/', categoria: 'Vehículos y bienes', description: 'Titularidad, cargas, ITV e historial del vehículo.', consulta: 'Matrícula o bastidor' },
      { name: 'Sede Electrónica del Catastro', url: 'https://www.sedecatastro.gob.es/', categoria: 'Vehículos y bienes', description: 'Datos no protegidos de inmuebles: ubicación, superficie y uso.', consulta: 'Referencia catastral o dirección' },
      { name: 'Portal de Subastas del BOE', url: 'https://subastas.boe.es/', categoria: 'Vehículos y bienes', description: 'Bienes embargados en subasta judicial y administrativa.', consulta: 'Tipo de bien, provincia u órgano' },
      { name: 'BOE – Tablón Edictal Único', url: 'https://www.boe.es/buscar/notificaciones.php', categoria: 'Publicaciones oficiales', description: 'Notificaciones a personas no localizadas.', consulta: 'Nombre o NIF' },
    ],
  },
  GT: {
    pais: 'Guatemala',
    fuentes: [
      { name: 'RENAP', url: 'https://www.renap.gob.gt/', categoria: 'Identidad y electoral', description: 'Registro Nacional de las Personas y verificación de DPI.', consulta: 'CUI' },
      { name: 'TSE – Consulta de empadronamiento', url: 'https://www.tse.org.gt/', categoria: 'Identidad y electoral', description: 'Situación del ciudadano en el padrón electoral.', consulta: 'CUI / DPI' },
      { name: 'Organismo Judicial', url: 'https://www.oj.gob.gt/', categoria: 'Procesos judiciales', description: 'Consulta de expedientes y servicios judiciales.', consulta: 'Número de expediente' },
      { name: 'SAT – Consulta de NIT', url: 'https://portal.sat.gob.gt/portal/consulta-cui-nit/', categoria: 'Empresas y tributario', description: 'Nombre asociado a un NIT o CUI.', consulta: 'NIT o CUI' },
      { name: 'Registro Mercantil', url: 'https://www.registromercantil.gob.gt/', categoria: 'Empresas y tributario', description: 'Sociedades, empresas y representantes legales.', consulta: 'Nombre o número de registro' },
      { name: 'Diario de Centro América', url: 'https://dca.gob.gt/', categoria: 'Publicaciones oficiales', description: 'Diario oficial: edictos y publicaciones legales.', consulta: 'Texto libre' },
    ],
  },
  HN: {
    pais: 'Honduras',
    fuentes: [
      { name: 'Registro Nacional de las Personas (RNP)', url: 'https://www.rnp.hn/', categoria: 'Identidad y electoral', description: 'Servicios de identidad y registro civil.', consulta: 'Número de identidad' },
      { name: 'Consejo Nacional Electoral', url: 'https://www.cne.hn/', categoria: 'Identidad y electoral', description: 'Consulta del censo y centro de votación.', consulta: 'Número de identidad' },
      { name: 'Poder Judicial', url: 'https://www.poderjudicial.gob.hn/', categoria: 'Procesos judiciales', description: 'Servicios de consulta judicial y jurisprudencia.', consulta: 'Número de expediente' },
      { name: 'SAR – Servicio de Administración de Rentas', url: 'https://www.sar.gob.hn/', categoria: 'Empresas y tributario', description: 'Consulta de RTN y contribuyentes.', consulta: 'RTN' },
    ],
  },
  MX: {
    pais: 'México',
    fuentes: [
      { name: 'RENAPO – Consulta de CURP', url: 'https://www.gob.mx/curp/', categoria: 'Identidad y electoral', description: 'Nombre completo, fecha y entidad de nacimiento.', consulta: 'CURP o nombre, fecha y entidad de nacimiento' },
      { name: 'SEP – Registro Nacional de Profesionistas', url: 'https://www.cedulaprofesional.sep.gob.mx/', categoria: 'Identidad y electoral', description: 'Cédulas profesionales, título e institución.', consulta: 'Nombre o número de cédula' },
      { name: 'Plataforma Digital Nacional', url: 'https://www.plataformadigitalnacional.org/', categoria: 'Antecedentes y sanciones', description: 'Servidores públicos sancionados y declaraciones patrimoniales.', consulta: 'Nombre o institución' },
      { name: 'SAT – Listado 69-B (EFOS)', url: 'http://omawww.sat.gob.mx/cifras_sat/Paginas/datos/vinculo.html?page=ListCompleta69B.html', categoria: 'Antecedentes y sanciones', description: 'Contribuyentes con operaciones presuntamente inexistentes.', consulta: 'RFC o razón social' },
      { name: 'SAT – Validación de RFC', url: 'https://agsc.siat.sat.gob.mx/PTSC/ValidaRFC/index.jsf', categoria: 'Empresas y tributario', description: 'Indica si un RFC está registrado.', consulta: 'RFC' },
      { name: 'SIGER – Registro Público de Comercio', url: 'https://rpc.economia.gob.mx/siger2/xhtml/login/login.xhtml', categoria: 'Empresas y tributario', description: 'Actos mercantiles, socios y apoderados.', consulta: 'Razón social o folio mercantil' },
      { name: 'REPUVE – Registro Público Vehicular', url: 'https://www.repuve.gob.mx/', categoria: 'Vehículos y bienes', description: 'Datos del vehículo y reporte de robo.', consulta: 'Placa, NIV o folio' },
      { name: 'Registro Nacional de Personas Desaparecidas', url: 'https://versionpublicarnpdno.segob.gob.mx/', categoria: 'Desaparecidos y fallecidos', description: 'Versión pública del RNPDNO.', consulta: 'Filtros por entidad, fecha y características' },
      { name: 'Diario Oficial de la Federación', url: 'https://dof.gob.mx/', categoria: 'Publicaciones oficiales', description: 'Edictos, nombramientos y disposiciones.', consulta: 'Texto libre' },
    ],
  },
  NI: {
    pais: 'Nicaragua',
    fuentes: [
      { name: 'Poder Judicial', url: 'https://www.poderjudicial.gob.ni/', categoria: 'Procesos judiciales', description: 'Consulta de expedientes y servicios judiciales.', consulta: 'Número de expediente' },
      { name: 'Dirección General de Ingresos (DGI)', url: 'https://www.dgi.gob.ni/', categoria: 'Empresas y tributario', description: 'Consulta de contribuyentes y RUC.', consulta: 'RUC' },
    ],
  },
  PA: {
    pais: 'Panamá',
    fuentes: [
      { name: 'Tribunal Electoral', url: 'https://www.tribunal-electoral.gob.pa/', categoria: 'Identidad y electoral', description: 'Verificación de cédula y centro de votación.', consulta: 'Número de cédula' },
      { name: 'Órgano Judicial', url: 'https://www.organojudicial.gob.pa/', categoria: 'Procesos judiciales', description: 'Consulta de expedientes y fallos.', consulta: 'Número de expediente' },
      { name: 'Registro Público de Panamá', url: 'https://www.rp.gob.pa/', categoria: 'Empresas y tributario', description: 'Sociedades anónimas, directores, dignatarios y fincas.', consulta: 'Nombre de la sociedad, folio o finca' },
      { name: 'DGI – e-Tax', url: 'https://etax2.mef.gob.pa/', categoria: 'Empresas y tributario', description: 'Consulta de RUC y contribuyentes.', consulta: 'RUC' },
      { name: 'Gaceta Oficial', url: 'https://www.gacetaoficial.gob.pa/', categoria: 'Publicaciones oficiales', description: 'Normas, edictos y avisos oficiales.', consulta: 'Texto libre' },
    ],
  },
  PE: {
    pais: 'Perú',
    fuentes: [
      { name: 'JNE – Infogob', url: 'https://infogob.jne.gob.pe/', categoria: 'Identidad y electoral', description: 'Trayectoria de candidatos y autoridades electas.', consulta: 'Nombre o DNI' },
      { name: 'REDAM – Deudores alimentarios morosos', url: 'https://casillas.pj.gob.pe/redam/', categoria: 'Antecedentes y sanciones', description: 'Personas con deudas alimentarias declaradas por un juez.', consulta: 'Nombre o DNI' },
      { name: 'Registro Nacional de Sanciones contra Servidores Civiles', url: 'https://www.sanciones.gob.pe/', categoria: 'Antecedentes y sanciones', description: 'Servidores públicos destituidos, inhabilitados o suspendidos.', consulta: 'Nombre o DNI' },
      { name: 'Poder Judicial – Consulta de expedientes (CEJ)', url: 'https://cej.pj.gob.pe/cej/forms/busquedaform.html', categoria: 'Procesos judiciales', description: 'Expedientes judiciales y sus actuaciones.', consulta: 'Número de expediente o nombre de la parte' },
      { name: 'SUNAT – Consulta RUC', url: 'https://e-consultaruc.sunat.gob.pe/cl-ti-itmrconsruc/FrameCriterioBusquedaWeb.jsp', categoria: 'Empresas y tributario', description: 'Razón social, estado, domicilio fiscal y representantes legales.', consulta: 'RUC, DNI o nombre' },
      { name: 'SUNARP – Consulta vehicular', url: 'https://www.sunarp.gob.pe/consulta-vehicular.html', categoria: 'Vehículos y bienes', description: 'Características y propietarios de un vehículo.', consulta: 'Placa' },
      { name: 'Diario Oficial El Peruano', url: 'https://diariooficial.elperuano.pe/', categoria: 'Publicaciones oficiales', description: 'Normas legales, edictos y nombramientos.', consulta: 'Texto libre' },
    ],
  },
  PY: {
    pais: 'Paraguay',
    fuentes: [
      { name: 'TSJE – Consulta de padrón', url: 'https://www.tsje.gov.py/', categoria: 'Identidad y electoral', description: 'Datos del elector y local de votación.', consulta: 'Número de cédula' },
      { name: 'Poder Judicial – Consulta de casos', url: 'https://www.csj.gov.py/', categoria: 'Procesos judiciales', description: 'Expedientes y jurisprudencia.', consulta: 'Número de expediente o partes' },
      { name: 'DNIT – Consulta de RUC', url: 'https://www.dnit.gov.py/', categoria: 'Empresas y tributario', description: 'Nombre o razón social y estado del contribuyente.', consulta: 'RUC o cédula' },
    ],
  },
  SV: {
    pais: 'El Salvador',
    fuentes: [
      { name: 'Tribunal Supremo Electoral', url: 'https://www.tse.gob.sv/', categoria: 'Identidad y electoral', description: 'Consulta del registro electoral.', consulta: 'Número de DUI' },
      { name: 'Órgano Judicial', url: 'https://www.csj.gob.sv/', categoria: 'Procesos judiciales', description: 'Jurisprudencia y servicios judiciales.', consulta: 'Texto libre o expediente' },
      { name: 'Centro Nacional de Registros (CNR)', url: 'https://www.cnr.gob.sv/', categoria: 'Empresas y tributario', description: 'Registro de comercio y de la propiedad raíz.', consulta: 'Nombre, matrícula o NIT' },
      { name: 'Diario Oficial', url: 'https://www.diariooficial.gob.sv/', categoria: 'Publicaciones oficiales', description: 'Edictos, avisos y disposiciones.', consulta: 'Texto libre' },
    ],
  },
  US: {
    pais: 'Estados Unidos',
    fuentes: [
      { name: 'FEC – Contribuciones individuales', url: 'https://www.fec.gov/data/receipts/individual-contributions/', categoria: 'Identidad y electoral', description: 'Donaciones políticas con nombre, ciudad, empleador y ocupación.', consulta: 'Nombre, ciudad o empleador' },
      { name: 'OFAC – Sanctions List Search', url: 'https://sanctionssearch.ofac.treas.gov/', categoria: 'Antecedentes y sanciones', description: 'Personas y entidades sancionadas por EE. UU. (Lista Clinton / SDN).', consulta: 'Nombre, documento o país' },
      { name: 'NSOPW – Registro de agresores sexuales', url: 'https://www.nsopw.gov/', categoria: 'Antecedentes y sanciones', description: 'Registro nacional que agrega los registros estatales.', consulta: 'Nombre o dirección' },
      { name: 'Federal Bureau of Prisons – Inmate Locator', url: 'https://www.bop.gov/inmateloc/', categoria: 'Antecedentes y sanciones', description: 'Reclusos federales desde 1982 y su ubicación.', consulta: 'Nombre o número de registro' },
      { name: 'VINELink', url: 'https://www.vinelink.com/', categoria: 'Antecedentes y sanciones', description: 'Estado de custodia de reclusos en cárceles estatales y del condado.', consulta: 'Nombre o número de recluso' },
      { name: 'FBI Most Wanted', url: 'https://www.fbi.gov/wanted', categoria: 'Antecedentes y sanciones', description: 'Personas buscadas por el FBI.', consulta: 'Listado y nombre' },
      { name: 'PACER', url: 'https://pacer.uscourts.gov/', categoria: 'Procesos judiciales', description: 'Expedientes de tribunales federales (de pago por página).', consulta: 'Nombre de la parte o número de caso' },
      { name: 'CourtListener', url: 'https://www.courtlistener.com/', categoria: 'Procesos judiciales', description: 'Opiniones judiciales y espejo gratuito de expedientes de PACER.', consulta: 'Nombre, caso o texto libre' },
      { name: 'SEC EDGAR', url: 'https://www.sec.gov/edgar/search/', categoria: 'Empresas y tributario', description: 'Reportes de empresas cotizadas, directivos y accionistas.', consulta: 'Empresa, persona o CIK' },
      { name: 'NICB VINCheck', url: 'https://www.nicb.org/vincheck', categoria: 'Vehículos y bienes', description: 'Vehículos reportados como robados o pérdida total.', consulta: 'VIN' },
      { name: 'FAA Aircraft Registry', url: 'https://registry.faa.gov/aircraftinquiry/', categoria: 'Vehículos y bienes', description: 'Propietario y datos de aeronaves registradas.', consulta: 'Número N, nombre o serie' },
      { name: 'FCC ULS – Licencias de radio', url: 'https://wireless2.fcc.gov/UlsApp/UlsSearch/searchLicense.jsp', categoria: 'Telecomunicaciones', description: 'Titulares de licencias de radioaficionado y comerciales.', consulta: 'Nombre o indicativo' },
      { name: 'NamUs', url: 'https://namus.nij.ojp.gov/', categoria: 'Desaparecidos y fallecidos', description: 'Personas desaparecidas y restos sin identificar.', consulta: 'Nombre, estado y características' },
    ],
  },
  UY: {
    pais: 'Uruguay',
    fuentes: [
      { name: 'Corte Electoral', url: 'https://www.gub.uy/corte-electoral/', categoria: 'Identidad y electoral', description: 'Consulta de credencial y lugar de votación.', consulta: 'Serie y número de credencial' },
      { name: 'BCU – Central de Riesgos', url: 'https://www.gub.uy/tramites/consultas-central-riesgos-crediticios', categoria: 'Antecedentes y sanciones', description: 'Endeudamiento de personas y empresas en el sistema financiero.', consulta: 'Documento; requiere crear una cuenta gratuita' },
      { name: 'Poder Judicial – Consulta de expedientes', url: 'https://expedientes.poderjudicial.gub.uy/', categoria: 'Procesos judiciales', description: 'Expedientes y movimientos en sede judicial.', consulta: 'IUE (número de expediente)' },
      { name: 'IMPO – Diario Oficial', url: 'https://www.impo.com.uy/', categoria: 'Publicaciones oficiales', description: 'Normas, avisos y publicaciones de sociedades.', consulta: 'Texto libre' },
    ],
  },
  VE: {
    pais: 'Venezuela',
    fuentes: [
      { name: 'CNE – Consulta de datos', url: 'http://www.cne.gob.ve/web/registro_electoral/ce.php', categoria: 'Identidad y electoral', description: 'Nombre completo, estado, municipio y centro de votación.', consulta: 'Nacionalidad y número de cédula' },
      { name: 'Tribunal Supremo de Justicia', url: 'http://www.tsj.gob.ve/', categoria: 'Procesos judiciales', description: 'Decisiones y consulta de expedientes.', consulta: 'Texto libre o expediente' },
      { name: 'SENIAT – Consulta de RIF', url: 'http://contribuyente.seniat.gob.ve/BuscaRif/BuscaRif.jsp', categoria: 'Empresas y tributario', description: 'Nombre o razón social asociado a un RIF.', consulta: 'RIF o cédula' },
      { name: 'IVSS – Cuenta individual', url: 'http://www.ivss.gob.ve:28083/CuentaIndividualIntranet/', categoria: 'Seguridad social', description: 'Afiliación al seguro social, empresa y fecha de ingreso.', consulta: 'Nacionalidad, cédula y fecha de nacimiento' },
    ],
  },
};

/** Fuentes de alcance internacional, útiles para cualquier país. */
export const fuentesAbiertasInternacionales: FuenteAbierta[] = [
  { name: 'INTERPOL – Notificaciones rojas', url: 'https://www.interpol.int/es/Como-trabajamos/Notificaciones/Notificaciones-rojas/Ver-las-notificaciones-rojas', categoria: 'Antecedentes y sanciones', description: 'Personas buscadas con circular roja.', consulta: 'Nombre, nacionalidad, sexo y edad' },
  { name: 'INTERPOL – Notificaciones amarillas', url: 'https://www.interpol.int/es/Como-trabajamos/Notificaciones/Notificaciones-amarillas/Ver-las-notificaciones-amarillas', categoria: 'Desaparecidos y fallecidos', description: 'Personas desaparecidas, en especial menores.', consulta: 'Nombre, nacionalidad, sexo y edad' },
  { name: 'Lista consolidada de sanciones del Consejo de Seguridad de la ONU', url: 'https://main.un.org/securitycouncil/es/content/un-sc-consolidated-list', categoria: 'Antecedentes y sanciones', description: 'Personas y entidades sancionadas por la ONU.', consulta: 'Nombre' },
  { name: 'OpenSanctions', url: 'https://www.opensanctions.org/', categoria: 'Antecedentes y sanciones', description: 'Sanciones, personas expuestas políticamente (PEP) y listas de vigilancia de decenas de países.', consulta: 'Nombre o empresa' },
  { name: 'Banco Mundial – Firmas inhabilitadas', url: 'https://www.worldbank.org/en/projects-operations/procurement/debarred-firms', categoria: 'Antecedentes y sanciones', description: 'Personas y empresas inhabilitadas para contratar con el Banco Mundial.', consulta: 'Nombre o país' },
  { name: 'OpenCorporates', url: 'https://opencorporates.com/', categoria: 'Empresas y tributario', description: 'Base abierta de empresas de más de 140 jurisdicciones.', consulta: 'Razón social o nombre del directivo' },
  { name: 'ICIJ Offshore Leaks', url: 'https://offshoreleaks.icij.org/', categoria: 'Empresas y tributario', description: 'Sociedades offshore de Panama Papers, Pandora Papers y otras filtraciones.', consulta: 'Nombre, empresa o dirección' },
  { name: 'Wayback Machine', url: 'https://web.archive.org/', categoria: 'Publicaciones oficiales', description: 'Versiones archivadas de sitios web y perfiles eliminados.', consulta: 'URL' },
];

export function getFuentesAbiertas(isoAlpha2Code: string): FuentesAbiertasPais | undefined {
  return fuentesAbiertas[isoAlpha2Code.toUpperCase()];
}
