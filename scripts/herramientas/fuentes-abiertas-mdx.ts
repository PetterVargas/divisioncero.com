/**
 * Genera la publicación «Búsqueda en fuentes abiertas» de CyberAcademy a partir
 * de lib/fuentes-abiertas.ts (la misma fuente que usa CyberMap).
 *
 * Uso: pnpm fuentes-abiertas:generate
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  categoriasFuentesAbiertas,
  type FuenteAbierta,
  fuentesAbiertas,
  fuentesAbiertasInternacionales,
} from '../../lib/fuentes-abiertas';

const OUT = join(
  process.cwd(),
  'content/cyberacademy/adr/investigaciones-tecnologicas/modulo-3-rastreo-informatico/busqueda-en-fuentes-abiertas.mdx',
);

const cell = (text: string) => text.replace(/\|/g, '\\|').replace(/\s+/g, ' ').trim();

function tabla(fuentes: FuenteAbierta[]): string {
  const filas: string[] = [];
  for (const categoria of categoriasFuentesAbiertas) {
    for (const f of fuentes.filter((x) => x.categoria === categoria)) {
      filas.push(
        `| [${cell(f.name)}](${f.url}) | ${categoria} | ${cell(f.description)} | ${cell(f.consulta)} |`,
      );
    }
  }
  return [
    '| Fuente | Categoría | Información | Datos de consulta |',
    '| --- | --- | --- | --- |',
    ...filas,
  ].join('\n');
}

const paises = Object.entries(fuentesAbiertas)
  .map(([iso, data]) => ({ iso, ...data }))
  .sort((a, b) => a.pais.localeCompare(b.pais, 'es'));

const latam = paises.filter((p) => p.iso !== 'US' && p.iso !== 'ES');
const otros = paises.filter((p) => p.iso === 'US' || p.iso === 'ES');

const seccionPais = (p: { pais: string; fuentes: FuenteAbierta[] }) =>
  `### ${p.pais}\n\n${tabla(p.fuentes)}\n`;

const mdx = `---
title: Búsqueda en Fuentes Abiertas
description: Registros públicos para buscar información de personas, empresas y bienes en Latinoamérica, Estados Unidos y España
---

{/* Archivo generado por scripts/herramientas/fuentes-abiertas-mdx.ts a partir de lib/fuentes-abiertas.ts. No editar a mano. */}

## Descripción

La búsqueda en fuentes abiertas (OSINT, *Open Source Intelligence*) consiste en recolectar y cruzar información
disponible públicamente para identificar, ubicar o perfilar a una persona, empresa o bien. En una investigación
tecnológica suele ser el paso que sigue al rastreo técnico: una dirección IP, un número de celular, un correo o un
alias se convierten en un nombre, un documento de identidad, una empresa o un vehículo gracias a los registros que
las propias entidades del Estado publican.

Cada país expone registros distintos. Por lo general se encuentran:

- **Identidad y electoral**: vigencia del documento, nombre asociado y puesto de votación.
- **Antecedentes y sanciones**: antecedentes penales, disciplinarios, fiscales y listas restrictivas.
- **Procesos judiciales**: expedientes en los que la persona es parte.
- **Empresas y tributario**: registros mercantiles, socios, representantes legales e identificación tributaria.
- **Vehículos y bienes**: placas, propietarios, multas e inmuebles.
- **Seguridad social**: afiliaciones a salud, pensiones y empleador.
- **Telecomunicaciones**: estado del IMEI y operador de una línea.
- **Desaparecidos y fallecidos**: registros de personas desaparecidas y cadáveres sin identificar.
- **Publicaciones oficiales**: diarios oficiales con nombramientos, edictos y constitución de sociedades.

## Buenas prácticas

- **Legalidad y finalidad**: consulta solo lo necesario para el caso y respeta la normativa de protección de datos del
  país. Que un dato sea público no autoriza cualquier uso.
- **Evidencia**: registra fecha, hora, URL y captura de pantalla (o PDF) de cada resultado; muchos portales emiten
  certificados con código de verificación que conviene descargar.
- **Corroboración**: una sola fuente no basta. Cruza el resultado con al menos otra fuente independiente.
- **Disponibilidad**: los portales cambian de dirección con frecuencia y varios exigen captcha o bloquean conexiones
  desde fuera del país. Si un enlace falla, búscalo desde el sitio principal de la entidad.
- **Huella del investigador**: consulta desde un equipo y una red destinados a la investigación, nunca desde tus
  cuentas personales.

<Callout title="CyberMap">
  Estas fuentes también están en [CyberMap](/herramientas/cybermap): abre un país y entra en la pestaña
  **Fuentes abiertas** para ir directo a cada consulta.
</Callout>

## Latinoamérica

${latam.map(seccionPais).join('\n')}
## Estados Unidos y España

${otros.map(seccionPais).join('\n')}
## Fuentes internacionales

Útiles para cualquier país, en especial para listas restrictivas y estructuras societarias en el exterior.

${tabla(fuentesAbiertasInternacionales)}
`;

writeFileSync(OUT, mdx);
console.log(`Generado ${OUT}`);
