/**
 * Utility to export HTML content or elements to Microsoft Word format (.doc / .docx)
 * SPDX-License-Identifier: Apache-2.0
 */

export function exportHtmlToWord(elementOrHtml: HTMLElement | string, filename: string = 'dokumen.doc', documentTitle?: string) {
  let innerBodyHtml = '';

  if (typeof elementOrHtml === 'string') {
    innerBodyHtml = elementOrHtml;
  } else if (elementOrHtml) {
    // Clone node so we can manipulate/remove print-only or button elements
    const clone = elementOrHtml.cloneNode(true) as HTMLElement;
    
    // Unhide clone element if hidden or print:block
    clone.classList.remove('hidden');
    clone.classList.remove('print:hidden');
    if (clone.style) {
      clone.style.display = 'block';
    }

    // Unhide all hidden or print-only elements inside clone
    const hiddenDescendants = clone.querySelectorAll('.hidden, [class*="hidden"], [class*="print:block"], [class*="print:flex"], [class*="print:table-cell"]');
    hiddenDescendants.forEach(el => {
      el.classList.remove('hidden');
      el.classList.remove('print:hidden');
      const cls = typeof el.className === 'string' ? el.className : '';
      if (cls.includes('print:flex')) {
        (el as HTMLElement).style.display = 'flex';
      } else if (cls.includes('print:table-cell')) {
        (el as HTMLElement).style.display = 'table-cell';
      } else {
        (el as HTMLElement).style.display = 'block';
      }
    });

    // Remove buttons, inputs, modals, watermarks, logos, and explicitly non-exportable elements
    const elementsToRemove = clone.querySelectorAll('button, input[type="file"], select, .no-export, .watermark-overlay, [class*="Watermark"], [alt*="Watermark"], [alt*="watermark"], img[alt*="Logo"], img[alt*="logo"]');
    elementsToRemove.forEach(el => el.remove());

    innerBodyHtml = clone.innerHTML || clone.outerHTML;
  }

  const completeHtml = `
    <html xmlns:o='urn:schemas-microsoft-com:office:office' 
          xmlns:w='urn:schemas-microsoft-com:office:word' 
          xmlns='http://www.w3.org/TR/REC-html40'>
    <head>
      <meta charset='utf-8'>
      <title>${documentTitle || 'Dokumen POUHE'}</title>
      <style>
        @page {
          size: 8.5in 11in;
          margin: 0.8in 0.8in 0.8in 0.8in;
        }
        body {
          font-family: 'Calibri', 'Arial', sans-serif;
          font-size: 11pt;
          color: #111827;
          background-color: #ffffff;
          line-height: 1.4;
        }
        table {
          border-collapse: collapse;
          width: 100%;
          margin-top: 10pt;
          margin-bottom: 12pt;
        }
        th, td {
          border: 1px solid #4b5563;
          padding: 6pt 8pt;
          text-align: left;
          vertical-align: top;
          font-size: 10pt;
        }
        th {
          background-color: #f3f4f6;
          font-weight: bold;
          text-transform: uppercase;
          font-size: 9pt;
        }
        h1, h2, h3, h4 {
          font-family: 'Calibri', 'Arial', sans-serif;
          color: #111827;
          margin-top: 12pt;
          margin-bottom: 6pt;
          font-weight: bold;
        }
        h3 { font-size: 14pt; }
        .text-center { text-align: center; }
        .text-right { text-align: right; }
        .font-bold { font-weight: bold; }
        .uppercase { text-transform: uppercase; }
        .underline { text-decoration: underline; }
        .bg-gray-100 { background-color: #f3f4f6; }
        .w-full { width: 100%; }
        .flex { display: flex; }
        .justify-between { justify-content: space-between; }
        .items-end { align-items: flex-end; }
        .mt-8 { margin-top: 24pt; }
        .pt-4 { padding-top: 12pt; }
        .mb-12 { margin-bottom: 36pt; }
      </style>
    </head>
    <body>
      ${innerBodyHtml}
    </body>
    </html>
  `;

  const blob = new Blob(['\ufeff', completeHtml], {
    type: 'application/msword;charset=utf-8'
  });

  const url = URL.createObjectURL(blob);
  const downloadAnchor = document.createElement('a');
  downloadAnchor.href = url;
  const cleanFilename = filename.toLowerCase().endsWith('.doc') || filename.toLowerCase().endsWith('.docx') 
    ? filename 
    : `${filename}.doc`;
  downloadAnchor.download = cleanFilename;
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  document.body.removeChild(downloadAnchor);
  URL.revokeObjectURL(url);
}
