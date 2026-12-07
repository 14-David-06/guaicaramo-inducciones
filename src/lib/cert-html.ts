/**
 * Server-side certificate HTML generator.
 * Produces the same visual as Certificate.tsx so the admin
 * receives the exact same certificate design by email.
 */

import { getBrand, DEFAULT_COLORS, type Empresa } from "./brands";

export interface CertHtmlData {
  nombre: string;
  cedula: string;
  moduloNum: string;
  moduloTitle: string;
  moduloSlug: string;
  topics: string[];
  codigo: string;
  issuedAt: string;
  firmaPng: string;    // data URL — employee signature
  hrFirmaPng?: string; // data URL — HR signature (server-side only, never sent to browser)
  empresa?: Empresa;   // marca a aplicar; por defecto "guaicaramo" (sin cambios)
  logoDataUri?: string; // data URI del logo de la empresa (incrustado en runtime para el PDF)
  /**
   * Certificado de lectura de una política en lugar de un módulo. Los campos
   * modulo* y topics se ignoran. Si no llega firmaPng, en su lugar se muestra
   * la aceptación electrónica con su fecha y hora.
   */
  politica?: {
    titulo: string;
    codigo: string;
    version: string;
    /** Temáticas de la actualización: los títulos de los cambios de la versión. */
    temas?: string[];
  };
}

/** "de la Política …" / "del Código …": la contracción sigue el género del título. */
const TITULOS_MASCULINOS = ["código", "plan", "reglamento", "manual", "programa", "protocolo", "procedimiento"];
function deArticulo(titulo: string) {
  const primera = titulo.trim().split(/\s+/)[0]?.toLowerCase() ?? "";
  return TITULOS_MASCULINOS.includes(primera) ? "del" : "de la";
}

function escapeHtml(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatFechaHoraBogota(iso: string) {
  return new Date(iso).toLocaleString("es-CO", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "America/Bogota",
  });
}

const MONTHS = [
  "enero","febrero","marzo","abril","mayo","junio",
  "julio","agosto","septiembre","octubre","noviembre","diciembre",
];

const NUM_LETRAS = [
  "","uno","dos","tres","cuatro","cinco","seis","siete","ocho","nueve",
  "diez","once","doce","trece","catorce","quince","dieciséis","diecisiete",
  "dieciocho","diecinueve","veinte","veintiuno","veintidós","veintitrés",
  "veinticuatro","veinticinco","veintiséis","veintisiete","veintiocho",
  "veintinueve","treinta","treinta y uno",
];

function formatCedula(digits: string) {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

function formatFechaLarga(iso: string) {
  const d = new Date(iso);
  const day = d.getDate();
  const letra = NUM_LETRAS[day] ?? String(day);
  return `${letra.charAt(0).toUpperCase()}${letra.slice(1)} (${day}) de ${MONTHS[d.getMonth()]} de ${d.getFullYear()}`;
}

export function generateCertHtml(data: CertHtmlData): Buffer {
  const nombre     = data.nombre.trim() || "Colaborador Guaicaramo";
  const topicsLine = data.topics.join(", ");
  const fechaLarga = formatFechaLarga(data.issuedAt);
  // Marca (empresa). Guaicaramo usa los valores por defecto → salida idéntica.
  const brand = getBrand(data.empresa ?? "guaicaramo");
  const pol = data.politica;
  const certTitle  = pol
    ? "Certificado · Lectura de política"
    : data.moduloSlug === "introduccion"
    ? `Certificado · ${brand.procesoTitulo}`
    : `Certificado · Módulo ${data.moduloNum} · ${data.moduloTitle}`;
  const c     = brand.colors ?? DEFAULT_COLORS;
  const logoSrc = data.logoDataUri ?? brand.logoDataUri;
  const logoH   = brand.logoHeight ?? 92;
  // Bloque de empresa: logo si existe; si no, el texto tipográfico original.
  const empresaBlock = logoSrc
    ? `<img src="${logoSrc}" alt="${brand.nombre}" class="cert-logo" style="height:${logoH}px">`
    : `<div class="cert-empresa">${brand.nombre}</div>`;

  // Build chevron HTML (16 items each side)
  const chevItems  = Array.from({ length: 16 }).map(() => `<span class="chev-item"></span>`).join("");
  const chevItemsL = Array.from({ length: 16 }).map(() => `<span class="chev-item-l"></span>`).join("");

  const html = `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Certificado – ${nombre} – ${pol ? `${escapeHtml(pol.codigo)} v${escapeHtml(pol.version)}` : `Módulo ${data.moduloNum}`}</title>
<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,700;1,500&family=Inter:wght@400;600;700;800&display=swap" rel="stylesheet">
<style>
*{margin:0;padding:0;box-sizing:border-box;}
body{background:#f0f2f0;display:flex;justify-content:center;padding:32px 16px;font-family:'Inter',sans-serif;}
.cert-wrap{width:980px;max-width:100%;}
.certificate{width:100%;padding:14px;background:${c.primary};position:relative;}
.cert-inner{background:#fff;position:relative;overflow:hidden;}
.chevron-band,.chevron-band-bottom{background:${c.primary};height:46px;position:relative;overflow:hidden;display:flex;align-items:center;padding:0 32px;}
.chevron-band{justify-content:flex-end;}
.chevrons{position:absolute;right:0;top:0;bottom:0;display:flex;align-items:center;padding-right:8px;}
.chevrons-bottom{position:absolute;left:0;top:0;bottom:0;display:flex;align-items:center;padding-left:8px;}
.chev-item{width:0;height:0;border-top:23px solid transparent;border-bottom:23px solid transparent;border-left:18px solid rgba(255,255,255,0.22);margin-left:3px;}
.chev-item-l{width:0;height:0;border-top:23px solid transparent;border-bottom:23px solid transparent;border-right:18px solid rgba(255,255,255,0.22);margin-right:3px;}
.orange-line{height:5px;background:linear-gradient(to right,${c.accent},${c.accentAlt},${c.accent});}
.cert-content{padding:28px 72px 16px;position:relative;}
.watermark{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:260px;height:260px;border-radius:50%;border:1px solid rgba(${c.watermarkRgb},0.07);box-shadow:0 0 0 30px rgba(${c.watermarkRgb},0.03),0 0 0 60px rgba(${c.watermarkRgb},0.02);pointer-events:none;display:flex;align-items:center;justify-content:center;}
.watermark-text{font-family:'Playfair Display',serif;font-size:96px;font-weight:700;color:rgba(${c.watermarkRgb},0.05);line-height:1;user-select:none;}
.cert-logo{display:block;max-width:340px;max-height:110px;object-fit:contain;margin:0 auto 18px;}
.cert-empresa{font-family:'Playfair Display',serif;font-size:58px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:${c.primaryDark};text-align:center;margin-bottom:18px;line-height:1.05;}
.cert-title{font-family:'Playfair Display',serif;font-size:38px;font-weight:700;color:${c.primaryDark};text-align:center;letter-spacing:0.01em;line-height:1.05;margin-bottom:24px;}
.constar{font-size:14px;color:#888;text-align:center;margin-bottom:14px;letter-spacing:0.05em;}
.cert-name{font-family:'Playfair Display',serif;font-size:46px;font-style:italic;font-weight:500;color:${c.primaryDark};text-align:center;line-height:1.1;margin-bottom:12px;}
.cert-cedula{font-size:14px;color:#444;font-weight:600;text-align:center;margin-bottom:20px;letter-spacing:0.06em;}
.cert-body-text{font-size:15.5px;color:#555;line-height:1.7;text-align:center;margin:0 auto 10px;max-width:780px;}
.cert-body-text strong{color:${c.primaryDark};}
.h-rule{display:flex;align-items:center;gap:10px;margin-bottom:16px;}
.h-rule span{flex:1;height:1px;background:#e8e8e8;}
.h-rule i{width:7px;height:7px;border-radius:50%;background:${c.accent};flex-shrink:0;display:block;}
.sig-row{display:flex;justify-content:space-between;width:100%;gap:20px;margin-bottom:18px;}
.sig-block{display:flex;flex-direction:column;align-items:center;flex:1;gap:4px;}
.sig-space{height:90px;}
.sig-img{max-height:90px;max-width:240px;object-fit:contain;}
.sig-line{width:80%;max-width:170px;height:1px;background:#999;}
.sig-name{font-size:11.5px;font-weight:700;color:${c.primaryDark};text-align:center;}
.sig-role{font-size:9.5px;color:#bbb;text-transform:uppercase;letter-spacing:0.08em;text-align:center;}
.sig-accept{display:flex;flex-direction:column;justify-content:flex-end;align-items:center;padding-bottom:8px;font-size:11px;font-weight:700;color:${c.primary};text-transform:uppercase;letter-spacing:0.08em;text-align:center;line-height:1.6;}
.sig-accept span{font-size:11px;font-weight:400;color:#666;text-transform:none;letter-spacing:0;}
.bottom-info{display:flex;align-items:center;justify-content:space-between;font-size:10px;color:#bbb;letter-spacing:0.06em;border-top:1px solid #eee;padding-top:10px;margin-top:4px;gap:12px;flex-wrap:wrap;}
.date-val{color:${c.primary};font-weight:700;font-size:11px;}
@media print{
  html,body{height:202mm!important;margin:0!important;padding:0!important;display:block!important;}
  .cert-wrap{height:100%!important;max-width:100%!important;display:flex!important;flex-direction:column!important;}
  .certificate{flex:1!important;display:flex!important;flex-direction:column!important;padding:6px!important;}
  .cert-inner{flex:1!important;display:flex!important;flex-direction:column!important;overflow:hidden!important;}
  .cert-content{flex:1!important;display:flex!important;flex-direction:column!important;padding:22px 40px 20px!important;}
  .h-rule{margin-top:auto!important;margin-bottom:12px!important;}
  .cert-empresa{font-size:48px!important;margin-bottom:14px!important;}
  .cert-title{font-size:32px!important;margin-bottom:18px!important;}
  .constar{font-size:13px!important;margin-bottom:10px!important;}
  .cert-name{font-size:42px!important;margin-bottom:4px!important;}
  .cert-cedula{font-size:16px!important;margin-bottom:14px!important;}
  .cert-body-text{font-size:12.5px!important;line-height:1.7!important;margin-bottom:0!important;}
  .sig-row{margin-bottom:12px!important;}
  .sig-space{height:85px!important;}
  .sig-img{max-height:85px!important;}
  .bottom-info{padding-top:8px!important;}
  .chevron-band,.chevron-band-bottom{height:40px!important;flex-shrink:0!important;}
  .chev-item,.chev-item-l{border-top-width:20px!important;border-bottom-width:20px!important;}
  .orange-line{flex-shrink:0!important;}
  .watermark{width:230px!important;height:230px!important;}
  .watermark-text{font-size:86px!important;}
  .chevron-band,.chevron-band-bottom,.orange-line,.certificate,.cert-empresa,.cert-title,.cert-name,.cert-body-text strong,.date-val,.sig-name,.h-rule i{-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important;}
  @page{size:A4 landscape;margin:4mm;}
}
</style>
</head>
<body>
<div class="cert-wrap">
  <div class="certificate">
    <div class="cert-inner">
      <div class="chevron-band">
        <div class="chevrons">${chevItems}</div>
      </div>
      <div class="orange-line"></div>
      <div class="cert-content">
        <div class="watermark" aria-hidden="true">
          <div class="watermark-text">${brand.watermarkLetter}</div>
        </div>
        ${empresaBlock}
        <div class="constar">Se hace constar que</div>
        <div class="cert-title">${certTitle}</div>
        <div class="cert-name">${nombre}</div>
        <div class="cert-cedula">C.C. <span>${formatCedula(data.cedula)}</span></div>
        ${pol
          ? `<p class="cert-body-text">
          Completó con éxito la actualización ${deArticulo(pol.titulo)}
          <strong>${escapeHtml(pol.titulo)}</strong>
          (${escapeHtml(pol.codigo)}, versión ${escapeHtml(pol.version)})${pol.temas?.length
            ? `, en la cual se vieron las siguientes temáticas: ${pol.temas.map(escapeHtml).join(", ")}`
            : ""}.
        </p>`
          : `<p class="cert-body-text">
          Completó con éxito el módulo
          <strong>${data.moduloNum} · ${data.moduloTitle}</strong>
          del proceso de ${brand.procesoCuerpo} ${brand.procesoLabel}, en
          los siguientes temas: ${topicsLine}.
        </p>`}
        <div class="h-rule"><span></span><i></i><span></span></div>
        <div class="sig-row">
          <div class="sig-block">
            ${data.hrFirmaPng
              ? `<img src="${data.hrFirmaPng}" alt="Firma Gestión Humana" class="sig-img">`
              : `<div class="sig-space"></div>`}
            <div class="sig-line"></div>
            <div class="sig-name">Gestión Humana</div>
            <div class="sig-role">${brand.nombre}</div>
          </div>
          <div class="sig-block">
            ${data.firmaPng
              ? `<img src="${data.firmaPng}" alt="Firma del participante" class="sig-img">`
              : pol
                ? `<div class="sig-space sig-accept">Aceptación electrónica<br><span>${formatFechaHoraBogota(data.issuedAt)}</span></div>`
                : `<div class="sig-space"></div>`}
            <div class="sig-line"></div>
            <div class="sig-name">${nombre}</div>
            <div class="sig-role">Participante</div>
          </div>
        </div>
        <div class="bottom-info">
          <span>${brand.nombre} &nbsp;·&nbsp; Gestión Humana &nbsp;·&nbsp; Código <strong>${data.codigo}</strong></span>
          <span>Fecha de emisión: <span class="date-val">${fechaLarga}</span></span>
        </div>
      </div>
      <div class="orange-line"></div>
      <div class="chevron-band-bottom">
        <div class="chevrons-bottom">${chevItemsL}</div>
      </div>
    </div>
  </div>
</div>
</body>
</html>`;

  return Buffer.from(html, "utf-8");
}
