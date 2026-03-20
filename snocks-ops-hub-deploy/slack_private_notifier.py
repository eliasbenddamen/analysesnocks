"""
SNOCKS Brand Nerve Center — Private Slack Notifier
====================================================
Envía alertas de anomalías a un canal privado de Slack solo tuyo.
Nadie más en SNOCKS Group puede ver estos mensajes.

SETUP (5 minutos):
------------------
1. En Slack: crea un canal privado, p.ej. "#nerve-center-privado"
2. Ve a https://api.slack.com/apps → Create New App → From Scratch
3. Nombre: "Brand Nerve Center" · Workspace: SNOCKS
4. En "Incoming Webhooks" → Activate → Add New Webhook → elige tu canal privado
5. Copia el Webhook URL (empieza con https://hooks.slack.com/services/...)
6. Pon ese URL en SLACK_WEBHOOK_URL abajo (o en .env)

EJECUCIÓN:
----------
  python slack_private_notifier.py

AUTOMATIZACIÓN (diaria 06:30):
-------------------------------
  # En Mac/Linux, añadir a crontab:
  crontab -e
  30 6 * * * cd /ruta/al/proyecto && python slack_private_notifier.py >> logs/notifier.log 2>&1
"""

import os
import json
import datetime
import urllib.request
import urllib.error

# ─────────────────────────────────────────────────────────────────────────────
# CONFIG — pon tu Webhook URL aquí o en la variable de entorno SLACK_WEBHOOK_URL
# ─────────────────────────────────────────────────────────────────────────────
SLACK_WEBHOOK_URL = os.environ.get(
    "SLACK_WEBHOOK_URL",
    "https://hooks.slack.com/services/TU_WEBHOOK_AQUI"   # ← reemplaza esto
)

# Datos de ejemplo — en producción, esto viene del anomaly_detection.py
SAMPLE_ALERTS = [
    {
        "level": "kritisch",
        "brand": "OCEANSAPART",
        "marketplace": "DE",
        "metric": "TACOS",
        "value": "18,0%",
        "avg_7d": "9,8%",
        "delta": "+8,2pp",
        "sigma": 2.8,
    },
    {
        "level": "auffällig",
        "brand": "SNOCKS",
        "marketplace": "DE",
        "metric": "CR",
        "value": "5,1%",
        "avg_7d": "8,4%",
        "delta": "−3,3pp",
        "sigma": 2.1,
    },
]

# ─────────────────────────────────────────────────────────────────────────────
# FORMATTERS
# ─────────────────────────────────────────────────────────────────────────────
LEVEL_EMOJI = {
    "kritisch":  "🔴",
    "auffällig": "🟡",
    "info":      "🔵",
}

LEVEL_LABEL = {
    "kritisch":  "*KRITISCH*",
    "auffällig": "*AUFFÄLLIG*",
    "info":      "INFO",
}

def format_alert_text(alert: dict) -> str:
    emoji = LEVEL_EMOJI.get(alert["level"], "⚪")
    label = LEVEL_LABEL.get(alert["level"], alert["level"].upper())
    return (
        f"{emoji} {label} — {alert['brand']} — {alert['marketplace']} "
        f"— {alert['metric']}: {alert['value']} "
        f"(Ø7T: {alert['avg_7d']}, Δ: {alert['delta']}, σ={alert['sigma']:.1f})"
    )

def build_slack_message(alerts: list) -> dict:
    today = datetime.datetime.now().strftime("%d.%m.%Y %H:%M")
    kritisch = [a for a in alerts if a["level"] == "kritisch"]
    auffaellig = [a for a in alerts if a["level"] == "auffällig"]

    # Summary header
    header_emoji = "🔴" if kritisch else "🟡" if auffaellig else "✅"
    header_text = (
        f"{header_emoji} *Brand Nerve Center — Morgen-Report {today}*\n"
        f"_{len(kritisch)} kritisch · {len(auffaellig)} auffällig · {len(alerts)} gesamt_"
    )

    blocks = [
        {
            "type": "section",
            "text": {"type": "mrkdwn", "text": header_text}
        },
        {"type": "divider"},
    ]

    # Kritische Alerts
    if kritisch:
        blocks.append({
            "type": "section",
            "text": {
                "type": "mrkdwn",
                "text": "*Sofort handeln:*\n" + "\n".join(
                    f"• {format_alert_text(a)}" for a in kritisch
                )
            }
        })

    # Auffällige Alerts
    if auffaellig:
        blocks.append({
            "type": "section",
            "text": {
                "type": "mrkdwn",
                "text": "*Beobachten:*\n" + "\n".join(
                    f"• {format_alert_text(a)}" for a in auffaellig
                )
            }
        })

    # No alerts
    if not alerts:
        blocks.append({
            "type": "section",
            "text": {
                "type": "mrkdwn",
                "text": "✅ *Alles im grünen Bereich.* Keine Anomalien heute."
            }
        })

    blocks.append({
        "type": "context",
        "elements": [{
            "type": "mrkdwn",
            "text": f"Brand Nerve Center · Nur für dich · Automatisch generiert · {today}"
        }]
    })

    return {
        "blocks": blocks,
        "text": f"Brand Nerve Center Report — {len(kritisch)} kritische Alerts",
    }


# ─────────────────────────────────────────────────────────────────────────────
# SENDER
# ─────────────────────────────────────────────────────────────────────────────
def send_to_slack(message: dict, webhook_url: str) -> bool:
    """Envía el mensaje a Slack via Incoming Webhook. Retorna True si OK."""
    if "TU_WEBHOOK_AQUI" in webhook_url:
        print("⚠️  SLACK_WEBHOOK_URL no configurado. Mensaje que se enviaría:")
        print(json.dumps(message, ensure_ascii=False, indent=2))
        return False

    data = json.dumps(message).encode("utf-8")
    req = urllib.request.Request(
        webhook_url,
        data=data,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=10) as resp:
            if resp.status == 200:
                print(f"✅ Slack notification sent successfully.")
                return True
            else:
                print(f"❌ Slack returned status {resp.status}")
                return False
    except urllib.error.URLError as e:
        print(f"❌ Failed to send to Slack: {e}")
        return False


# ─────────────────────────────────────────────────────────────────────────────
# INTEGRATION WITH anomaly_detection.py
# ─────────────────────────────────────────────────────────────────────────────
def run_full_pipeline(csv_paths: list = None):
    """
    Ejecuta el pipeline completo:
      1. Parsea los CSVs de Sellerboard (si se pasan)
      2. Detecta anomalías
      3. Envía el resumen a Slack
    """
    if csv_paths:
        # Importa los módulos del proyecto
        import sys
        sys.path.insert(0, os.path.dirname(__file__))
        try:
            from ingestion.sellerboard_parser import auto_detect_and_parse
            from analysis.anomaly_detection import AnomalyDetector

            all_alerts = []
            for path in csv_paths:
                daily_data = auto_detect_and_parse(path)
                detector = AnomalyDetector(daily_data)
                alerts = detector.detect()
                all_alerts.extend(alerts)

            message = build_slack_message(all_alerts)
        except ImportError:
            print("⚠️  Módulos del proyecto no encontrados — usando datos de ejemplo")
            message = build_slack_message(SAMPLE_ALERTS)
    else:
        # Modo demo: usa datos de ejemplo
        print("ℹ️  Modo demo — usando alertas de ejemplo")
        message = build_slack_message(SAMPLE_ALERTS)

    return send_to_slack(message, SLACK_WEBHOOK_URL)


# ─────────────────────────────────────────────────────────────────────────────
# MAIN
# ─────────────────────────────────────────────────────────────────────────────
if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser(description="SNOCKS Brand Nerve Center — Slack Notifier")
    parser.add_argument("--csvs", nargs="*", help="Rutas a CSVs de Sellerboard")
    parser.add_argument("--test", action="store_true", help="Modo test: imprime sin enviar")
    args = parser.parse_args()

    if args.test:
        msg = build_slack_message(SAMPLE_ALERTS)
        print("\n📋 Mensaje que se enviaría a Slack:")
        print("─" * 60)
        for block in msg["blocks"]:
            if block["type"] == "section":
                print(block["text"]["text"])
            elif block["type"] == "divider":
                print("─" * 40)
        print("─" * 60)
    else:
        success = run_full_pipeline(args.csvs)
        exit(0 if success else 1)
