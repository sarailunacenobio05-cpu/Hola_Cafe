package com.holacafe.service;

import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ClassPathResource;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Component;

@Component
@Slf4j
@RequiredArgsConstructor
public class PasswordRecoveryEmailService {

    private final JavaMailSender mailSender;

    @Value("${mail.from:noreply@holacafe.com}")
    private String mailFrom;

    public boolean enviarCodigoRecuperacion(String destinatario, String nombreUsuario, String codigo) {
        try {
            MimeMessage mimeMessage = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mimeMessage, true, "UTF-8");
            helper.setFrom(mailFrom);
            helper.setTo(destinatario);
            helper.setSubject("¡Hola, Café! - Código de recuperación de contraseña");
            helper.setText(construirHtmlRecuperacion(nombreUsuario, codigo), true);

            ClassPathResource imagenRecurso = new ClassPathResource("static/ManitaCorreos.jpg");
            if (imagenRecurso.exists()) {
                helper.addInline("manitaCorreos", imagenRecurso, "image/jpeg");
            }
            mailSender.send(mimeMessage);
            return true;
        } catch (Exception ex) {
            log.warn("SMTP no disponible al enviar recuperación a {}: {}", destinatario, ex.getMessage());
            return false;
        }
    }

    private String construirHtmlRecuperacion(String nombreUsuario, String codigo) {
        String nombreSeguro = escaparHtml(nombreUsuario);
        return """
                <!DOCTYPE html>
                <html lang="es">
                <head>
                  <meta charset="UTF-8" />
                  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
                </head>
                <body style="margin:0;padding:24px 12px;background-color:#F5EFEB;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1E110A;">
                  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                    <tr>
                      <td align="center">
                        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:440px;background-color:#FFFFFF;border-radius:18px;overflow:hidden;border:1px solid #E7DDD3;box-shadow:0 8px 24px rgba(30,17,10,0.08);">
                          <tr>
                            <td align="center" style="background-color:#7B3F00;padding:26px 24px 22px;">
                              <div style="font-size:26px;font-weight:900;letter-spacing:1px;color:#FFFFFF;line-height:1.15;">¡HOLA, CAFÉ!</div>
                              <div style="margin-top:6px;font-size:11px;font-weight:700;letter-spacing:1.6px;color:#FCD34D;text-transform:uppercase;">CAFÉ CENTRAL · SEGURIDAD</div>
                            </td>
                          </tr>
                          <tr>
                            <td style="padding:26px 28px 22px;background-color:#FFFFFF;">
                              <div style="text-align:center;margin-bottom:14px;">
                                <img src="cid:manitaCorreos" alt="¡Hola, Café!" width="120" height="120" style="display:block;margin:0 auto;border:0;outline:none;text-decoration:none;border-radius:14px;" />
                              </div>
                              <h1 style="margin:0 0 18px;font-size:21px;font-weight:800;text-align:center;color:#1E110A;">Recupera tu contraseña</h1>
                              <p style="margin:0 0 10px;font-size:15px;line-height:1.5;color:#4B3E36;">
                                Hola, <strong style="color:#1E110A;">__NOMBRE__</strong>:
                              </p>
                              <p style="margin:0 0 22px;font-size:14.5px;line-height:1.5;color:#4B3E36;">
                                Usa este código para recuperar tu cuenta.
                              </p>
                              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#FFF4E5;border:1px solid #F6D3A6;border-radius:14px;">
                                <tr>
                                  <td align="center" style="padding:22px 16px;">
                                    <div style="font-size:34px;font-weight:900;letter-spacing:8px;color:#7B3F00;font-family:'Courier New',Courier,monospace;line-height:1.1;">__CODIGO__</div>
                                    <div style="margin-top:10px;font-size:12.5px;font-weight:600;color:#B45309;">Válido por 15 minutos</div>
                                  </td>
                                </tr>
                              </table>
                              <p style="margin:22px 0 0;font-size:12.5px;line-height:1.55;text-align:center;color:#786B63;">
                                Si no solicitaste este código, ignora el correo. No lo compartas.
                              </p>
                            </td>
                          </tr>
                          <tr>
                            <td align="center" style="background-color:#FAF8F5;border-top:1px solid #F0E7DE;padding:15px 24px;">
                              <span style="font-size:11.5px;color:#8C7D73;">¡Hola, Café! · Seguridad de tu cuenta</span>
                            </td>
                          </tr>
                        </table>
                      </td>
                    </tr>
                  </table>
                </body>
                </html>
                """
                .replace("__NOMBRE__", nombreSeguro)
                .replace("__CODIGO__", codigo);
    }

    private String escaparHtml(String texto) {
        if (texto == null) return "";
        return texto
                .replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;")
                .replace("'", "&#39;");
    }
}
