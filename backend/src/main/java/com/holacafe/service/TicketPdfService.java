package com.holacafe.service;

import com.holacafe.dto.EnviarWhatsAppRequest;
import com.lowagie.text.Chunk;
import com.lowagie.text.Document;
import com.lowagie.text.DocumentException;
import com.lowagie.text.Element;
import com.lowagie.text.Font;
import com.lowagie.text.FontFactory;
import com.lowagie.text.Image;
import com.lowagie.text.Paragraph;
import com.lowagie.text.Phrase;
import com.lowagie.text.Rectangle;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.util.List;

@Service
@Slf4j
public class TicketPdfService {

    private static final Color COLOR_CAFE_OSCURO = new Color(30, 17, 10);
    private static final Color COLOR_CAFE_MARCA = new Color(123, 63, 0);
    private static final Color COLOR_GRIS_TEXTO = new Color(110, 90, 78);
    private static final Color COLOR_CREMA_FONDO = new Color(250, 248, 245);
    private static final Color COLOR_BORDE = new Color(229, 220, 211);
    private static final Color COLOR_BORDE_SUAVE = new Color(242, 236, 230);
    private static final Color COLOR_TOTAL_BG = new Color(255, 247, 237);
    private static final Color COLOR_ROJO = new Color(211, 47, 47);

    private static final Font FONT_TITULO = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 16, COLOR_CAFE_OSCURO);
    private static final Font FONT_SUBTITULO = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 9, COLOR_CAFE_MARCA);
    private static final Font FONT_CHICO = FontFactory.getFont(FontFactory.HELVETICA, 8, COLOR_GRIS_TEXTO);
    private static final Font FONT_LABEL = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 8.5f, COLOR_GRIS_TEXTO);
    private static final Font FONT_VALOR = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 8.5f, COLOR_CAFE_OSCURO);
    private static final Font FONT_ITEM = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 9, COLOR_CAFE_OSCURO);
    private static final Font FONT_ITEM_DETALLE = FontFactory.getFont(FontFactory.HELVETICA, 7.5f, COLOR_GRIS_TEXTO);
    private static final Font FONT_TOTAL_LABEL = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 11, COLOR_CAFE_OSCURO);
    private static final Font FONT_TOTAL_MONTO = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 13, COLOR_CAFE_MARCA);
    private static final Font FONT_DESCUENTO = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 8.5f, COLOR_ROJO);

    public byte[] generarTicketPdf(EnviarWhatsAppRequest req) {
        List<EnviarWhatsAppRequest.ItemTicket> items = req.getItems();
        int cantItems = (items != null) ? items.size() : 0;
        float pageHeight = Math.max(520f, 460f + (cantItems * 28f));
        Rectangle pageSize = new Rectangle(320f, pageHeight);

        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Document doc = new Document(pageSize, 22f, 22f, 22f, 22f);
            PdfWriter.getInstance(doc, out);
            doc.open();

            agregarEncabezado(doc, req);
            agregarMetadatos(doc, req);
            agregarTablaItems(doc, req, items);
            agregarTotales(doc, req);
            agregarTotalDestacado(doc, req);
            agregarPieDePagina(doc);

            doc.close();
            return out.toByteArray();
        } catch (Exception ex) {
            throw new IllegalStateException("No se pudo generar el ticket en PDF: " + ex.getMessage(), ex);
        }
    }

    private void agregarEncabezado(Document doc, EnviarWhatsAppRequest req) throws DocumentException {
        try {
            ClassPathResource logoRes = new ClassPathResource("static/logo.png");
            if (logoRes.exists()) {
                Image logo = Image.getInstance(logoRes.getInputStream().readAllBytes());
                logo.scaleToFit(74f, 74f);
                logo.setAlignment(Element.ALIGN_CENTER);
                logo.setSpacingAfter(4f);
                doc.add(logo);
            }
        } catch (Exception ex) {
            log.warn("No se pudo cargar static/logo.png en el PDF del ticket: {}", ex.getMessage());
        }

        Paragraph pBrand = new Paragraph("¡Hola, Café!", FONT_TITULO);
        pBrand.setAlignment(Element.ALIGN_CENTER);
        doc.add(pBrand);

        Paragraph pDir = new Paragraph("Calle Reforma #15, Barrio San Lucas, Cuilápam de Guerrero.", FONT_CHICO);
        pDir.setAlignment(Element.ALIGN_CENTER);
        pDir.setSpacingBefore(2f);
        doc.add(pDir);

        Paragraph pSub = new Paragraph("Comprobante de Consumo", FONT_SUBTITULO);
        pSub.setAlignment(Element.ALIGN_CENTER);
        pSub.setSpacingBefore(2f);
        pSub.setSpacingAfter(4f);
        doc.add(pSub);

        String mesaRaw = valorSeguro(req.getMesa(), "");
        if (!mesaRaw.isEmpty()) {
            String mesaNum = mesaRaw.replaceFirst("(?i)^mesa\\s*", "").replaceFirst("(?i)^m(?=\\d)", "");
            Paragraph pMesa = new Paragraph("MESA " + mesaNum, FONT_TOTAL_LABEL);
            pMesa.setAlignment(Element.ALIGN_CENTER);
            pMesa.setSpacingAfter(8f);
            doc.add(pMesa);
        } else {
            pSub.setSpacingAfter(10f);
        }
    }

    private void agregarMetadatos(Document doc, EnviarWhatsAppRequest req) throws DocumentException {
        PdfPTable metaTable = new PdfPTable(2);
        metaTable.setWidthPercentage(100);
        metaTable.setWidths(new float[]{42f, 58f});
        metaTable.setSpacingAfter(10f);

        agregarFilaClaveValor(metaTable, "Folio:", valorSeguro(req.getFolio(), "#0000"), FONT_LABEL, FONT_VALOR, 2f);
        agregarFilaClaveValor(metaTable, "Mesa:", valorSeguro(req.getMesa(), "Mesa"), FONT_LABEL, FONT_VALOR, 2f);
        agregarFilaClaveValor(metaTable, "Mesero:", valorSeguro(req.getMesero(), "Personal"), FONT_LABEL, FONT_VALOR, 2f);
        agregarFilaClaveValor(metaTable, "Pagado con:", valorSeguro(req.getMetodoPago(), "Caja"), FONT_LABEL, FONT_VALOR, 2f);
        agregarFilaClaveValor(metaTable, "Fecha:", valorSeguro(req.getFecha(), "Hoy"), FONT_LABEL, FONT_VALOR, 2f);

        PdfPTable metaWrapper = new PdfPTable(1);
        metaWrapper.setWidthPercentage(100);
        metaWrapper.setSpacingAfter(10f);
        PdfPCell wrapCell = new PdfPCell(metaTable);
        wrapCell.setBackgroundColor(COLOR_CREMA_FONDO);
        wrapCell.setBorderColor(COLOR_BORDE);
        wrapCell.setBorderWidth(0.8f);
        wrapCell.setPadding(8f);
        metaWrapper.addCell(wrapCell);
        doc.add(metaWrapper);
    }

    private void agregarTablaItems(
            Document doc,
            EnviarWhatsAppRequest req,
            List<EnviarWhatsAppRequest.ItemTicket> items
    ) throws DocumentException {
        PdfPTable itemsTable = new PdfPTable(2);
        itemsTable.setWidthPercentage(100);
        itemsTable.setWidths(new float[]{70f, 30f});
        itemsTable.setSpacingAfter(10f);

        PdfPCell thDesc = new PdfPCell(new Phrase("CANT. · PRODUCTO", FONT_LABEL));
        thDesc.setBorder(Rectangle.BOTTOM);
        thDesc.setBorderColor(COLOR_BORDE);
        thDesc.setPaddingBottom(5f);
        itemsTable.addCell(thDesc);

        PdfPCell thAmt = new PdfPCell(new Phrase("IMPORTE", FONT_LABEL));
        thAmt.setHorizontalAlignment(Element.ALIGN_RIGHT);
        thAmt.setBorder(Rectangle.BOTTOM);
        thAmt.setBorderColor(COLOR_BORDE);
        thAmt.setPaddingBottom(5f);
        itemsTable.addCell(thAmt);

        if (items != null && !items.isEmpty()) {
            for (int i = 0; i < items.size(); i++) {
                agregarFilaItem(itemsTable, items.get(i), i % 2 == 1);
            }
        } else {
            PdfPCell cResumen = new PdfPCell(new Phrase(valorSeguro(req.getResumen(), "Consumo en cafetería"), FONT_ITEM));
            cResumen.setColspan(2);
            cResumen.setBorder(Rectangle.NO_BORDER);
            cResumen.setPadding(6f);
            itemsTable.addCell(cResumen);
        }
        doc.add(itemsTable);
    }

    private void agregarFilaItem(PdfPTable itemsTable, EnviarWhatsAppRequest.ItemTicket item, boolean sombreada) {
        Color rowBg = sombreada ? COLOR_CREMA_FONDO : Color.WHITE;

        Paragraph pItem = new Paragraph();
        pItem.add(new Chunk((item.getCantidad() != null ? item.getCantidad() : 1) + "× ", FONT_SUBTITULO));
        pItem.add(new Chunk(valorSeguro(item.getNombre(), "Producto"), FONT_ITEM));
        if (item.getDetalle() != null && !item.getDetalle().isBlank()) {
            pItem.add(Chunk.NEWLINE);
            pItem.add(new Chunk(item.getDetalle(), FONT_ITEM_DETALLE));
        }

        PdfPCell cDesc = new PdfPCell(pItem);
        cDesc.setBackgroundColor(rowBg);
        cDesc.setBorder(Rectangle.BOTTOM);
        cDesc.setBorderColor(COLOR_BORDE_SUAVE);
        cDesc.setPaddingTop(5f);
        cDesc.setPaddingBottom(5f);
        cDesc.setPaddingLeft(3f);
        itemsTable.addCell(cDesc);

        PdfPCell cAmt = new PdfPCell(new Phrase(valorSeguro(item.getImporte(), "$0.00"), FONT_VALOR));
        cAmt.setHorizontalAlignment(Element.ALIGN_RIGHT);
        cAmt.setVerticalAlignment(Element.ALIGN_MIDDLE);
        cAmt.setBackgroundColor(rowBg);
        cAmt.setBorder(Rectangle.BOTTOM);
        cAmt.setBorderColor(COLOR_BORDE_SUAVE);
        cAmt.setPaddingTop(5f);
        cAmt.setPaddingBottom(5f);
        cAmt.setPaddingRight(3f);
        itemsTable.addCell(cAmt);
    }

    private void agregarTotales(Document doc, EnviarWhatsAppRequest req) throws DocumentException {
        PdfPTable totTable = new PdfPTable(2);
        totTable.setWidthPercentage(100);
        totTable.setWidths(new float[]{60f, 40f});
        totTable.setSpacingAfter(8f);

        agregarFilaClaveValor(totTable, "Subtotal", valorSeguro(req.getSubtotal(), "$0.00"), FONT_CHICO, FONT_VALOR, 2.5f);
        if (req.getDescuentoPct() != null && req.getDescuentoPct() > 0 && req.getDescuento() != null) {
            agregarFilaClaveValor(
                    totTable,
                    "Descuento (" + req.getDescuentoPct() + "%)",
                    "-" + req.getDescuento(),
                    FONT_CHICO,
                    FONT_DESCUENTO,
                    2.5f
            );
        }
        if (req.getPropina() != null && !req.getPropina().isBlank() && !"$0.00".equals(req.getPropina())) {
            agregarFilaClaveValor(totTable, "Propina", req.getPropina(), FONT_CHICO, FONT_VALOR, 2.5f);
        }
        doc.add(totTable);
    }

    private void agregarTotalDestacado(Document doc, EnviarWhatsAppRequest req) throws DocumentException {
        PdfPTable grandTotal = new PdfPTable(2);
        grandTotal.setWidthPercentage(100);
        grandTotal.setWidths(new float[]{48f, 52f});
        grandTotal.setSpacingAfter(12f);

        PdfPCell cTotLbl = new PdfPCell(new Phrase("TOTAL PAGADO", FONT_TOTAL_LABEL));
        cTotLbl.setBackgroundColor(COLOR_TOTAL_BG);
        cTotLbl.setBorderColor(COLOR_CAFE_MARCA);
        cTotLbl.setBorderWidth(1f);
        cTotLbl.setBorder(Rectangle.TOP | Rectangle.BOTTOM | Rectangle.LEFT);
        cTotLbl.setPadding(8f);
        cTotLbl.setVerticalAlignment(Element.ALIGN_MIDDLE);
        grandTotal.addCell(cTotLbl);

        PdfPCell cTotVal = new PdfPCell(new Phrase(valorSeguro(req.getTotal(), "$0.00 MXN"), FONT_TOTAL_MONTO));
        cTotVal.setHorizontalAlignment(Element.ALIGN_RIGHT);
        cTotVal.setBackgroundColor(COLOR_TOTAL_BG);
        cTotVal.setBorderColor(COLOR_CAFE_MARCA);
        cTotVal.setBorderWidth(1f);
        cTotVal.setBorder(Rectangle.TOP | Rectangle.BOTTOM | Rectangle.RIGHT);
        cTotVal.setPadding(8f);
        cTotVal.setVerticalAlignment(Element.ALIGN_MIDDLE);
        grandTotal.addCell(cTotVal);
        doc.add(grandTotal);
    }

    private void agregarPieDePagina(Document doc) throws DocumentException {
        Paragraph pGracias = new Paragraph("¡Gracias por tu visita!", FONT_SUBTITULO);
        pGracias.setAlignment(Element.ALIGN_CENTER);
        pGracias.setSpacingAfter(2f);
        doc.add(pGracias);

        Paragraph pAviso = new Paragraph("Este ticket no es un comprobante fiscal.", FONT_CHICO);
        pAviso.setAlignment(Element.ALIGN_CENTER);
        doc.add(pAviso);
    }

    private void agregarFilaClaveValor(
            PdfPTable table,
            String label,
            String value,
            Font fLabel,
            Font fVal,
            float paddingVertical
    ) {
        PdfPCell c1 = new PdfPCell(new Phrase(label, fLabel));
        c1.setBorder(Rectangle.NO_BORDER);
        c1.setPaddingTop(paddingVertical);
        c1.setPaddingBottom(paddingVertical);
        table.addCell(c1);

        PdfPCell c2 = new PdfPCell(new Phrase(value, fVal));
        c2.setHorizontalAlignment(Element.ALIGN_RIGHT);
        c2.setBorder(Rectangle.NO_BORDER);
        c2.setPaddingTop(paddingVertical);
        c2.setPaddingBottom(paddingVertical);
        table.addCell(c2);
    }

    private String valorSeguro(String value, String fallback) {
        return (value != null && !value.isBlank()) ? value.trim() : fallback;
    }
}
