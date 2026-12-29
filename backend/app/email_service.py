import os
import smtplib
from pathlib import Path
from email.message import EmailMessage

from dotenv import load_dotenv


BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")


SMTP_HOST = os.getenv("SMTP_HOST")
SMTP_PORT = int(os.getenv("SMTP_PORT", "587"))
SMTP_USER = os.getenv("SMTP_USER")
SMTP_PASSWORD = os.getenv("SMTP_PASSWORD")
SMTP_FROM = os.getenv("SMTP_FROM")
FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:5173")


def enviar_email_convite_usuario(destinatario: str, nome: str, token: str):
    if not SMTP_HOST or not SMTP_USER or not SMTP_PASSWORD or not SMTP_FROM:
        raise ValueError("Configurações de SMTP não encontradas no .env")

    link_ativacao = f"{FRONTEND_URL}/registro?token={token}"

    assunto = "Convite de acesso ao Sistema de Controle de Acesso"

    texto_simples = f"""
Olá, {nome}.

Você foi cadastrado para acessar o Sistema de Controle de Acesso.

Para concluir seu primeiro acesso, defina sua senha pelo link abaixo:

{link_ativacao}

Este link é temporário e deve ser utilizado somente por você.

Caso você não reconheça este convite, ignore este e-mail.

Centro Paula Souza
Sistema de Controle de Acesso
"""

    html = f"""
<!DOCTYPE html>
<html lang="pt-BR">
  <body style="margin:0; padding:0; background:#f4f5f7; font-family:Arial, Helvetica, sans-serif;">
    <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f5f7; padding:32px 16px;">
      <tr>
        <td align="center">
          <table width="100%" cellpadding="0" cellspacing="0" style="max-width:620px; background:#ffffff; border-radius:14px; overflow:hidden; border:1px solid #e1e5ea;">

            <tr>
              <td style="background:#a8201d; padding:26px 32px;">
                <h1 style="margin:0; color:#ffffff; font-size:22px; font-weight:700;">
                  Sistema de Controle de Acesso
                </h1>
                <p style="margin:6px 0 0; color:#f6dede; font-size:13px;">
                  Convite para primeiro acesso
                </p>
              </td>
            </tr>

            <tr>
              <td style="padding:34px 32px 12px;">
                <p style="margin:0 0 18px; color:#111827; font-size:16px; line-height:1.6;">
                  Olá, <strong>{nome}</strong>.
                </p>

                <p style="margin:0 0 18px; color:#374151; font-size:15px; line-height:1.6;">
                  Você foi cadastrado para acessar o <strong>Sistema de Controle de Acesso</strong>.
                  Para concluir seu primeiro acesso, defina sua senha clicando no botão abaixo.
                </p>

                <div style="background:#fff7f7; border:1px solid #f0c7c7; border-radius:10px; padding:14px 16px; margin:22px 0;">
                  <p style="margin:0; color:#7f1d1d; font-size:13px; line-height:1.5;">
                    Este convite é pessoal e temporário. Não compartilhe este link com outras pessoas.
                  </p>
                </div>

                <table cellpadding="0" cellspacing="0" style="margin:28px 0;">
                  <tr>
                    <td style="background:#a8201d; border-radius:8px;">
                      <a href="{link_ativacao}"
                         style="display:inline-block; padding:13px 22px; color:#ffffff; text-decoration:none; font-size:14px; font-weight:700;">
                        Definir minha senha
                      </a>
                    </td>
                  </tr>
                </table>

                <p style="margin:0 0 12px; color:#6b7280; font-size:13px; line-height:1.5;">
                  Se o botão não funcionar, copie e cole este link no navegador:
                </p>

                <p style="margin:0; word-break:break-all; color:#374151; font-size:12px; line-height:1.5;">
                  {link_ativacao}
                </p>
              </td>
            </tr>

            <tr>
              <td style="padding:24px 32px 32px;">
                <hr style="border:none; border-top:1px solid #e5e7eb; margin:0 0 18px;">

                <p style="margin:0; color:#6b7280; font-size:12px; line-height:1.5;">
                  Caso você não reconheça este convite, ignore este e-mail ou procure a administração da unidade.
                </p>

                <p style="margin:18px 0 0; color:#111827; font-size:13px; font-weight:700;">
                  Centro Paula Souza
                </p>
              </td>
            </tr>

          </table>

          <p style="margin:18px 0 0; color:#9ca3af; font-size:11px;">
            Esta é uma mensagem automática. Não responda este e-mail.
          </p>
        </td>
      </tr>
    </table>
  </body>
</html>
"""

    mensagem = EmailMessage()
    mensagem["Subject"] = assunto
    mensagem["From"] = SMTP_FROM
    mensagem["To"] = destinatario

    mensagem.set_content(texto_simples)
    mensagem.add_alternative(html, subtype="html")

    with smtplib.SMTP(SMTP_HOST, SMTP_PORT) as servidor:
        servidor.starttls()
        servidor.login(SMTP_USER, SMTP_PASSWORD)
        servidor.send_message(mensagem)